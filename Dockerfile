FROM node:24-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_GOONG_MAP_KEY
ARG VITE_GOONG_API_KEY

# Gọi API và WebSocket cùng địa chỉ với frontend.
ENV VITE_BACKEND_URL="/api"
ENV VITE_WS_URL=""
ENV VITE_GOONG_MAP_KEY=${VITE_GOONG_MAP_KEY}
ENV VITE_GOONG_API_KEY=${VITE_GOONG_API_KEY}

RUN npm run build

# Image chỉ chứa bản build để chuyển lên EC2.
FROM alpine:3.22

COPY --from=build /app/dist /site
