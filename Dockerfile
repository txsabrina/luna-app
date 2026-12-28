FROM node:22.23.2-bookworm-slim AS frontend
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
COPY backend/src/main/resources/content/ /build/backend/src/main/resources/content/
RUN npm run build

FROM eclipse-temurin:25.0.4_7-jdk-jammy AS backend
WORKDIR /build
RUN apt-get update && apt-get install -y --no-install-recommends unzip && rm -rf /var/lib/apt/lists/*
COPY backend/ ./
COPY --from=frontend /build/frontend/dist/ ./src/main/resources/META-INF/resources/
RUN sed -i 's/\r$//' mvnw && bash ./mvnw -B -DskipTests package

FROM eclipse-temurin:25.0.4_7-jre-jammy
WORKDIR /app
COPY --from=backend /build/target/quarkus-app/ ./
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=55", "-XX:ActiveProcessorCount=2", "-jar", "quarkus-run.jar"]
