# Dockerfile del cliente (React + Vite + TypeScript)
# =========================
# Etapa 1: Build
# =========================
FROM node:24.22.1-alpine AS build

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

# Subruta donde se publica el front y ruta del API en el Nginx compartido
ARG VITE_BASE=/
ARG VITE_API_URL=/api
ENV VITE_BASE=$VITE_BASE
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build


# =========================
# Etapa 2: Runtime
# =========================
FROM nginx:alpine AS runtime

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]