FROM node:24-alpine AS build
WORKDIR /app
ENV HUSKY=0
RUN npm install --global pnpm@10.25.0
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# Vite embeds this public endpoint in the browser bundle.
ARG PUBLIC_NEON_ENDPOINT
ARG PUBLIC_WEB_ORIGIN
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN export VITE_NEON_AUTH_URL="$PUBLIC_NEON_ENDPOINT" \
    && pnpm lint && pnpm typecheck && pnpm test --maxWorkers=2 && pnpm build

FROM cgr.dev/chainguard/nginx:latest@sha256:0116459d97c4e1556bd987c32075802d49d4b64b90e4f4f0acf9c438fe20953f
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
