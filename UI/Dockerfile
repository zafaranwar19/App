FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
ARG VITE_API_BASE_URL=/api/v1
ARG VITE_API_TIMEOUT_MS=60000
ARG VITE_JOB_POLL_INTERVAL_MS=2500
ARG VITE_JOB_MAX_POLL_RETRIES=5
ARG VITE_ENABLE_FORGOT_PASSWORD=false
ENV VITE_ENABLE_MOCK_API=false \
    VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_API_TIMEOUT_MS=$VITE_API_TIMEOUT_MS \
    VITE_JOB_POLL_INTERVAL_MS=$VITE_JOB_POLL_INTERVAL_MS \
    VITE_JOB_MAX_POLL_RETRIES=$VITE_JOB_MAX_POLL_RETRIES \
    VITE_ENABLE_FORGOT_PASSWORD=$VITE_ENABLE_FORGOT_PASSWORD

RUN npm run typecheck && npm run lint && npm run test && npm run build

FROM nginx:1.27-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080
USER nginx
