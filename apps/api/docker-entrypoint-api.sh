#!/bin/sh
set -e

# ─── Attendre PostgreSQL ──────────────────────────────────────────────────────
echo "Waiting for PostgreSQL..."
PG_TIMEOUT=120
PG_ELAPSED=0
PG_DELAY=1

until bun -e "
  const { Pool } = await import('pg');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query('SELECT 1');
  await pool.end();
  console.log('ok');
" 2>/dev/null | grep -q ok; do
  if [ $PG_ELAPSED -ge $PG_TIMEOUT ]; then
    echo "ERROR: PostgreSQL not available after ${PG_TIMEOUT}s"
    exit 1
  fi
  echo "  PostgreSQL not ready, waiting ${PG_DELAY}s... (${PG_ELAPSED}s elapsed)"
  sleep $PG_DELAY
  PG_ELAPSED=$((PG_ELAPSED + PG_DELAY))
  # Backoff exponentiel (max 10s)
  PG_DELAY=$(( PG_DELAY * 2 > 10 ? 10 : PG_DELAY * 2 ))
done
echo "PostgreSQL ready."

# ─── Attendre Redis ───────────────────────────────────────────────────────────
echo "Waiting for Redis..."
REDIS_TIMEOUT=30
REDIS_ELAPSED=0

# Extraire host:port de REDIS_URL (format redis://host:port)
REDIS_HOST=$(echo $REDIS_URL | sed 's|redis://||' | cut -d: -f1)
REDIS_PORT=$(echo $REDIS_URL | sed 's|redis://||' | cut -d: -f2)
REDIS_PORT=${REDIS_PORT:-6379}

until nc -z "$REDIS_HOST" "$REDIS_PORT" 2>/dev/null; do
  if [ $REDIS_ELAPSED -ge $REDIS_TIMEOUT ]; then
    echo "ERROR: Redis not available after ${REDIS_TIMEOUT}s"
    exit 1
  fi
  echo "  Redis not ready, waiting 2s... (${REDIS_ELAPSED}s elapsed)"
  sleep 2
  REDIS_ELAPSED=$((REDIS_ELAPSED + 2))
done
echo "Redis ready."

# ─── Migrations Drizzle ───────────────────────────────────────────────────────
echo "Running DB migrations..."
cd /app/apps/api && bun run db:migrate
echo "Migrations done."

# ─── Démarrer l'application ───────────────────────────────────────────────────
echo "Starting NestJS API..."
exec bun run /app/apps/api/src/main.ts
