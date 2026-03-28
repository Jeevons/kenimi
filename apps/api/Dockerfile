# ─── Stage 1: deps ───────────────────────────────────────────────────────────
FROM oven/bun:1.3.3-alpine AS deps
WORKDIR /app

COPY package.json bun.lock ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/shared/package.json ./packages/shared/

RUN bun install --frozen-lockfile --production

# ─── Stage 2: runner ─────────────────────────────────────────────────────────
FROM oven/bun:1.3.3-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN apk add --no-cache netcat-openbsd

RUN addgroup --system --gid 1001 bunjs
RUN adduser --system --uid 1001 bunapp

# Copier les dépendances
COPY --from=deps /app/node_modules ./node_modules

# Copier les sources (Bun TS direct)
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api
COPY package.json ./

# Entrypoint
COPY apps/api/docker-entrypoint-api.sh /docker-entrypoint-api.sh
RUN chmod +x /docker-entrypoint-api.sh

USER bunapp

EXPOSE 3001
ENTRYPOINT ["/docker-entrypoint-api.sh"]
