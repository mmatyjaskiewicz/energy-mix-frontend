FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine

COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/energy-mix-frontend/browser /usr/share/nginx/html

ENV NGINX_ENVSUBST_FILTER=^API_UPSTREAM$

EXPOSE 80
