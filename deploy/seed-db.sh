#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${ROOT_DIR}/backend/.env"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing backend/.env file at ${ENV_FILE}" >&2
  exit 1
fi

if ! command -v mysql >/dev/null 2>&1; then
  echo "MySQL client is required. Install it first (example: sudo apt install -y mysql-client)." >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is required on the server." >&2
  exit 1
fi

read_env() {
  local key="$1"
  local value
  value="$(grep -E "^${key}=" "$ENV_FILE" | tail -n 1 | cut -d '=' -f2- || true)"
  echo "${value%$'\r'}"
}

DB_HOST="$(read_env DB_HOST)"
DB_PORT="$(read_env DB_PORT)"
DB_NAME="$(read_env DB_NAME)"
DB_USER="$(read_env DB_USER)"

DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-3306}"

if [[ -z "$DB_NAME" || -z "$DB_USER" ]]; then
  echo "DB_NAME and DB_USER must be set in backend/.env" >&2
  exit 1
fi

echo "Preparing MySQL database '${DB_NAME}' on ${DB_HOST}:${DB_PORT} as user '${DB_USER}'."
read -r -s -p "Enter MySQL password for ${DB_USER}: " DB_PASSWORD
echo

mysql --protocol=TCP \
  -h "$DB_HOST" \
  -P "$DB_PORT" \
  -u "$DB_USER" \
  -p"$DB_PASSWORD" \
  -e "CREATE DATABASE IF NOT EXISTS \\`${DB_NAME}\\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

echo "Database ensured. Running schema sync + migrations..."
cd "$ROOT_DIR"
DB_PASSWORD="$DB_PASSWORD" node backend/scripts/seed-db.js

echo "Database seed/bootstrap complete."
