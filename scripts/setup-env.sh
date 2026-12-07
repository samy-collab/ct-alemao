#!/usr/bin/env bash
# Gera os arquivos de ambiente com segredos aleatórios fortes.
# invariant: never overwrites an existing env file, so re-running cannot rotate
# the DB password out from under an already-initialised Postgres volume.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
rand() { openssl rand -hex "$1"; }

if [[ -f "$ROOT/.env" ]]; then
  echo "• .env da raiz já existe — mantido."
  DB_PASSWORD="$(grep '^DB_PASSWORD=' "$ROOT/.env" | cut -d= -f2-)"
else
  DB_PASSWORD="$(rand 24)"
  umask 077
  printf 'DB_NAME=ct_alemao\nDB_USER=ct_alemao\nDB_PASSWORD=%s\nDB_PORT=5433\n' "$DB_PASSWORD" > "$ROOT/.env"
  echo "✓ .env da raiz criado"
fi

if [[ -f "$ROOT/backend/.env" ]]; then
  echo "• backend/.env já existe — mantido."
else
  umask 077
  {
    echo "NODE_ENV=development"
    echo "PORT=4000"
    echo "CORS_ORIGIN=http://localhost:5173"
    echo "DATABASE_URL=postgres://ct_alemao:${DB_PASSWORD}@127.0.0.1:5433/ct_alemao"
    echo "JWT_ACCESS_SECRET=$(rand 48)"
    echo "JWT_REFRESH_SECRET=$(rand 48)"
    echo "ACCESS_TOKEN_TTL_MIN=15"
    echo "REFRESH_TOKEN_TTL_DAYS=7"
    echo "UPLOAD_DIR=uploads"
    echo "MAX_UPLOAD_MB=5"
  } > "$ROOT/backend/.env"
  echo "✓ backend/.env criado"
fi
