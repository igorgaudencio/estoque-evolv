#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export COMPOSE_BAKE=false
compose=(docker compose -f docker-compose.yml -f docker-compose.local.yml)
if ! docker info >/dev/null 2>&1; then
  echo 'Sem acesso ao daemon Docker. Execute este script no terminal com Docker disponível.' >&2
  exit 1
fi
"${compose[@]}" up -d --build api web
"${compose[@]}" exec -T -e ALLOW_DEMO_SEED=true api npm run db:demo
# Reload Nginx so its upstream addresses follow recreated containers.
"${compose[@]}" restart gateway
