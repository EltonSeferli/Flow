#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is required on the server." >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "npm is required on the server." >&2
  exit 1
fi

if ! command -v pm2 >/dev/null 2>&1; then
  echo "pm2 is required on the server. Install it first: npm i -g pm2" >&2
  exit 1
fi

cd "$ROOT_DIR/backend"
npm ci --omit=dev

cd "$ROOT_DIR/frontend"
npm ci
npm run build

cd "$ROOT_DIR"
pm2 startOrReload deploy/ecosystem.config.cjs --update-env
pm2 save

echo "Deployment completed successfully."
