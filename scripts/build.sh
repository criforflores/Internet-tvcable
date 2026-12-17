#!/usr/bin/env bash
# Build de la app. En Vercel (solo producción) también aplica migraciones y la semilla,
# así no hace falta correrlas a mano contra la base. La semilla no duplica datos.
set -euo pipefail

npx prisma generate

if [ "${VERCEL_ENV:-}" = "production" ]; then
  npx prisma migrate deploy
  npx prisma db seed
fi

npx next build
