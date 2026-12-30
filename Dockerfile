# syntax=docker/dockerfile:1
# check=skip=SecretsUsedInArgOrEnv
# The rule above is skipped because the Supabase anon key is public: it ships inside the site.

FROM node:24-slim AS build
WORKDIR /app
ENV EXPO_NO_TELEMETRY=1
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
# Built into the site. Leave both empty for demo mode.
ARG EXPO_PUBLIC_SUPABASE_URL=
ARG EXPO_PUBLIC_SUPABASE_ANON_KEY=
RUN npm run build:web

# Serves the static files as a normal user, on port 8080.
FROM nginxinc/nginx-unprivileged:1.30-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --start-interval=1s \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
