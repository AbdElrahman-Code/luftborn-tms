# Production image for the Luftborn TMS Angular app: build with Node, serve with unprivileged nginx.
#
#   docker build -t luftborn-tms .
#   docker run --rm -p 8080:80 luftborn-tms          # then open http://localhost:8080
#
# The app talks to an in-memory mock API, so the container needs no backend and no configuration.

# ---- Stage 1: build the static site ------------------------------------------------------------
FROM node:22-alpine AS build

WORKDIR /app

# `prepare` runs Husky, which is for developer machines (and has no .git directory to hook into here).
ENV HUSKY=0 \
    NG_CLI_ANALYTICS=false

# Install dependencies first so this layer is reused until the lockfile changes.
COPY package.json package-lock.json ./
RUN npm ci

# .dockerignore keeps node_modules, .git, docs and the assignment brief out of the build context,
# apart from the two seed JSON files that src/app/core/mock-api/seed-data.ts imports.
COPY . .
RUN npx ng build

# ---- Stage 2: serve it -------------------------------------------------------------------------
# NGINX's own unprivileged image: it runs as uid 101, writes only under /tmp and logs to stdout.
# nginx listens on :80 (see nginx/default.conf). A non-root process may bind that port on Docker
# Engine 20.10+ (net.ipv4.ip_unprivileged_port_start=0 inside containers); docker-compose.yml also
# sets that sysctl explicitly, so other runtimes only need `--sysctl net.ipv4.ip_unprivileged_port_start=0`.
FROM nginx/nginx-unprivileged:1.30-alpine-slim AS runtime

LABEL org.opencontainers.image.title="luftborn-tms" \
      org.opencontainers.image.description="Luftborn task management system (Angular, served by nginx)" \
      org.opencontainers.image.source="https://github.com/AbdElrahman-Code/luftborn-tms"

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/luftborn-tms/browser /usr/share/nginx/html

# Numeric on purpose: orchestrators can only verify `runAsNonRoot` against a UID, not a user name.
USER 101:101

EXPOSE 80

# /healthz is answered by nginx itself (see nginx/default.conf). 127.0.0.1 avoids an IPv6 `localhost`.
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -qO /dev/null http://127.0.0.1:80/healthz || exit 1
