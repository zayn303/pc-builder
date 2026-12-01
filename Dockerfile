# PC Builder 3D – Docker image
# Stage 1 builds the static site with Vite, stage 2 serves it with nginx.
# Author:  Andrii Kolomiiets
# Version: 3.4, 2026-12-01
#
#   docker build -t pc-builder-3d .
#   docker run --rm -p 8080:80 pc-builder-3d      -> http://localhost:8080

FROM node:24-alpine AS build
WORKDIR /app
RUN npm install -g pnpm@11.18.0
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY index.html ./
COPY css ./css
COPY js ./js
COPY public ./public
RUN pnpm build

FROM nginx:1.29-alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
