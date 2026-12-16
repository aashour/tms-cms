# tms-cms container image (SDD §11). Build once; the same digest is promoted DEV -> UAT -> PROD.
# Pinned base (version + digest, same as tms-web), non-root, read-only root FS friendly (uploads stage in
# /tmp: Helm mounts an emptyDir there). No secrets, build args or .env in the image: all config is runtime env.
ARG NODE_IMAGE=node:22.23.3-alpine3.24@sha256:0a7108bf6c7bf5de370ffb1a3ed6be93d405b43ff159f681a8d18c0e2bc2e402

# ---- build: full deps (TypeScript, Vite) -> dist/ (server JS + admin panel) ----
FROM ${NODE_IMAGE} AS build
WORKDIR /app
ENV NODE_ENV=production \
    STRAPI_TELEMETRY_DISABLED=true
COPY package.json package-lock.json ./
# Install scripts skipped: native binaries (sharp, swc, rollup, esbuild) come from platform optional packages.
RUN npm ci --include=dev --ignore-scripts --no-audit --no-fund
COPY . .
RUN npm run build

# ---- production dependencies only ----
FROM ${NODE_IMAGE} AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force

# ---- runtime ----
FROM ${NODE_IMAGE} AS runtime
# dumb-init: PID 1 that forwards SIGTERM so rolling updates shut down cleanly.
# shortcut: apk version unpinned (no alpine3.24 index available offline to read it); pin `dumb-init=<ver>` in the pipeline slice.
RUN apk add --no-cache dumb-init
WORKDIR /app
# XDG_CONFIG_HOME: the CLI writes ~/.config at start; on the read-only root FS that printed a non-JSON ENOENT (QA Q9).
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=1337 \
    STRAPI_TELEMETRY_DISABLED=true \
    XDG_CONFIG_HOME=/tmp
# App files stay root-owned and read-only. `strapi start` needs tsconfig.json to locate dist/.
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json tsconfig.json favicon.png ./
COPY public ./public
COPY database ./database
# Numeric uid:gid of the image's `node` user, so Kubernetes runAsNonRoot can verify it.
USER 1000:1000
EXPOSE 1337
HEALTHCHECK --interval=30s --timeout=3s --start-period=60s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:'+(process.env.PORT||1337)+'/_health',r=>process.exit(r.statusCode===204?0:1)).on('error',()=>process.exit(1))"
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "node_modules/@strapi/strapi/bin/strapi.js", "start"]
