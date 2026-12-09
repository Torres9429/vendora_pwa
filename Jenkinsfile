// Jenkinsfile de Vendora
// Pendiente: pipeline declarativo disparado por webhook de GitHub
//   - Ramas: main -> develop -> test -> prod
//   - test: compilar y probar cliente y servicio
//   - prod: construir imagenes, publicarlas y desplegar con docker compose en EC2
// Las credenciales y variables de entorno se toman de Jenkins Credentials.

// El mismo Jenkinsfile sirve para los dos jobs: el job que termina en "-test" despliega test,
// cualquier otro despliega prod. Asi el archivo no cambia entre ramas y no hay conflictos al mergear.
def ENTORNO = env.JOB_NAME.endsWith('-test') ? 'test' : 'prod'

pipeline {
    agent any

    environment {
        // Proyecto, contenedores e imagenes separados por entorno para que test y prod no se pisen
        COMPOSE_PROJECT_NAME = "vendora-${ENTORNO}"
        COMPOSE_FILE = 'docker-compose.yml'
        ENV_SUFIJO = "-${ENTORNO}"
        // Puertos del host: test termina en 2 y prod en 5
        ENV_PUERTO_BACK = "${ENTORNO == 'test' ? '8082' : '8085'}"
        ENV_PUERTO_FRONT = "${ENTORNO == 'test' ? '5172' : '5175'}"
        // Credencial por entorno: vendora-env-test o vendora-env-prod
        ENV_FILE = credentials("vendora-env-${ENTORNO}")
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
