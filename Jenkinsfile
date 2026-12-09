// Jenkinsfile de Vendora
// Pendiente: pipeline declarativo disparado por webhook de GitHub
//   - Ramas: main -> develop -> test -> prod
//   - test: compilar y probar cliente y servicio
//   - prod: construir imagenes, publicarlas y desplegar con docker compose en EC2
// Las credenciales y variables de entorno se toman de Jenkins Credentials.
pipeline {
    agent any

    environment {
        COMPOSE_PROJECT_NAME = 'vendora'
        COMPOSE_FILE = 'docker-compose.yml'
        ENV_FILE = credentials('vendora-env-prod')
    }

    stages {
        stage('Parar servicios') {
            steps {
                echo 'Deteniendo contenedores...'
                sh '''
                    docker compose -p ${COMPOSE_PROJECT_NAME} -f ${COMPOSE_FILE} --env-file ${ENV_FILE} down || true
                '''
            }
        }

        stage('Eliminar imagenes'){
            steps {
                echo 'Eliminando imagenes antiguas...'
                sh '''
                    IMAGES=$(docker compose -p ${COMPOSE_PROJECT_NAME} -f ${COMPOSE_FILE} --env-file ${ENV_FILE} config --images | sort -u) 

                    for IMAGE in $IMAGES; do
                        echo "Eliminando imagen: $IMAGE"
                        docker rmi "$IMAGE" || true
                    done
                '''
            }
        }

        stage('Construir imagenes') {
            steps {
                echo 'Generando nuevas imagenes...'
                sh '''
                    docker compose -p ${COMPOSE_PROJECT_NAME} -f ${COMPOSE_FILE} --env-file ${ENV_FILE} build --no-cache 
                '''
            }
        }

        stage('Levantar servicios') {
            steps {
                echo 'Generando contenedores...'
                sh '''
                    docker compose -p ${COMPOSE_PROJECT_NAME} -f ${COMPOSE_FILE} --env-file ${ENV_FILE} up -d --force-recreate
                '''
            }
        }
    }

    post {
        success {
            echo 'Construcción del proyecto finalizada'
        }

        failure {
            echo 'Ocurrió un error en la construcción del proyecto'
        }
    }
}
