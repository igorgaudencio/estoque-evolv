#!/usr/bin/env bash
set -euo pipefail
export COMPOSE_BAKE=false
cd "$(dirname "$0")/.."
compose=(docker compose -f docker-compose.yml -f docker-compose.local.yml)
if ! docker info >/dev/null 2>&1; then
  echo 'Sem acesso ao daemon Docker. Execute este script em um terminal com Docker disponível.' >&2
  exit 1
fi
if [ ! -f .env ]; then
  umask 077
  python3 - <<'PY'
from pathlib import Path
import secrets
Path('.env').write_text('POSTGRES_PASSWORD='+secrets.token_urlsafe(32)+'\nFRONTEND_ORIGIN=http://localhost:8080\n')
PY
fi
chmod 600 .env
"${compose[@]}" up -d db
for attempt in $(seq 1 30); do
  if "${compose[@]}" exec -T db pg_isready -U estoque -d estoque >/dev/null 2>&1; then break; fi
  if [ "$attempt" = 30 ]; then "${compose[@]}" logs --tail=40 db >&2; exit 1; fi
  sleep 2
done
# POSTGRES_PASSWORD is only applied by the image when the data volume is initialized.
# Keep an existing database role aligned with the current local .env without deleting data.
python3 - <<'PYSQL' | "${compose[@]}" exec -T db psql -v ON_ERROR_STOP=1 -U estoque -d estoque >/dev/null
from pathlib import Path
lines = Path('.env').read_text().splitlines()
values = [line.split('=', 1)[1] for line in lines if line.startswith('POSTGRES_PASSWORD=')]
if len(values) != 1 or not values[0]:
    raise SystemExit('POSTGRES_PASSWORD ausente no .env')
password = values[0].strip('"').replace("'", "''")
print("ALTER ROLE estoque WITH PASSWORD '" + password + "';")
PYSQL
"${compose[@]}" up -d --build
"${compose[@]}" exec -T gateway nginx -s reload
if [ ! -f .local-admin-credentials ]; then
  umask 077
  python3 - <<'PY'
from pathlib import Path
import secrets
Path('.local-admin-credentials').write_text('ADMIN_EMAIL=admin@local.test\nADMIN_PASSWORD='+secrets.token_urlsafe(24)+'\n')
PY
fi
set -a
. ./.local-admin-credentials
set +a
user_count=''
for attempt in $(seq 1 30); do
  if user_count=$("${compose[@]}" exec -T db psql -U estoque -d estoque -Atc 'SELECT count(*) FROM "User"' 2>/dev/null); then
    break
  fi
  sleep 2
done
if [ -z "$user_count" ]; then
  echo 'A migration ou a API não ficou pronta. Estado dos serviços:' >&2
  "${compose[@]}" ps -a >&2 || true
  "${compose[@]}" logs --tail=80 api db >&2 || true
  exit 1
fi
if [ "$user_count" = 0 ]; then
  "${compose[@]}" exec -T -e ADMIN_EMAIL -e ADMIN_PASSWORD api npm run db:seed
fi
printf 'Sistema: http://localhost:8080\nUsuário: %s\nCredenciais locais: .local-admin-credentials (permissão 600)\n' "$ADMIN_EMAIL"
