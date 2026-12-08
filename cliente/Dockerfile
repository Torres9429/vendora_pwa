# Dockerfile del cliente (React + Vite + TypeScript)
# =========================
# Etapa 1: Build
# =========================
FROM node:24.22.1-alpine AS build

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build


# =========================
# Etapa 2: Runtime
# =========================
FROM nginx:alpine AS runtime

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]