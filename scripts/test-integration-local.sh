#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
compose=(docker compose -f docker-compose.yml -f docker-compose.local.yml)
if ! docker info >/dev/null 2>&1; then
  echo 'Sem acesso ao Docker para executar integração no PostgreSQL.' >&2
  exit 1
fi
if [ -f .local-admin-credentials ]; then
  set -a
  . ./.local-admin-credentials
  set +a
fi
"${compose[@]}" exec -T -e ALLOW_INTEGRATION_TESTS=true -e ADMIN_EMAIL -e ADMIN_PASSWORD api npm run test:integration
