# Dockerfile del servicio (Spring Boot 4 + Java)
# ETAPA 1: Build
# Imagen base para compilar
FROM maven:3.9-eclipse-temurin-21 AS build

#Genera un directorio de trabajo para guardar las compilaciones
WORKDIR /app

# Descargar dependencias
COPY pom.xml .

#Ejecutar el pom
RUN mvn dependency:go-offline -B

# Copiar lo que está en src al directorio de trabajo
COPY src ./src

RUN mvn clean package -DskipTests

# ETAPA 2: Runtime
# Imagen base
FROM eclipse-temurin:21-jre-jammy

WORKDIR /app

# Copiar el jar al directorio de trabajo
COPY --from=build /app/target/*.jar app.jar

EXPOSE 8085

# Ejecutar un jar -> java -jar app.jar
ENTRYPOINT ["java", "-jar", "app.jar"]