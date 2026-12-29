# Stage 1: Build Angular Owner Portal
FROM node:22-alpine AS builder
WORKDIR /app

ARG BUILD_CONFIG=development

COPY package*.json ./
RUN npm ci

COPY . .
RUN npx ng build --configuration=${BUILD_CONFIG}

# Stage 2: Serve with Nginx
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist/owner/browser /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
