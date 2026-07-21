# ─── Stage 1: deps ───────────────────────────────────────────────────────────
FROM oven/bun:1.3.3-alpine AS deps
WORKDIR /app

# Copier TOUS les manifestes monorepo (lockfile exige tous les workspaces)
COPY package.json bun.lock ./
COPY apps/web/package.json ./apps/web/
COPY apps/api/package.json ./apps/api/
COPY packages/shared/package.json ./packages/shared/

RUN bun install --frozen-lockfile

# ─── Stage 2: builder ────────────────────────────────────────────────────────
FROM oven/bun:1.3.3-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/web/node_modules ./apps/web/node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules

# Copier le code source
COPY package.json ./
COPY apps/web ./apps/web
COPY packages/shared ./packages/shared
COPY turbo.json ./
COPY tsconfig.json ./

WORKDIR /app/apps/web

# Dummy secrets so Next.js can evaluate server modules during build
# (real values are injected at runtime via the runner stage)
ARG BETTER_AUTH_SECRET=build-placeholder
ENV BETTER_AUTH_SECRET=$BETTER_AUTH_SECRET

RUN bun run build

# ─── Stage 3: runner ─────────────────────────────────────────────────────────
FROM node:22-alpine AS runner

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Utilisateur non-root
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

WORKDIR /app
COPY --from=builder /app/apps/web/public ./apps/web/public
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/static ./apps/web/.next/static

WORKDIR /app/apps/web
USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
