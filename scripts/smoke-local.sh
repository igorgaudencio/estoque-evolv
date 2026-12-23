#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [ ! -f .local-admin-credentials ]; then
  echo 'Credenciais locais não encontradas. Execute scripts/bootstrap-local.sh primeiro.' >&2
  exit 1
fi
set -a
. ./.local-admin-credentials
set +a
base='http://localhost:8080'
cookies=$(mktemp)
trap 'unlink "$cookies" 2>/dev/null || true' EXIT
curl -fsS "$base/" -o /dev/null
curl -fsS "$base/api/health" -o /dev/null
python3 -c 'import json,os; print(json.dumps({"email":os.environ["ADMIN_EMAIL"],"password":os.environ["ADMIN_PASSWORD"]}))' |
  curl -fsS -c "$cookies" -b "$cookies" -H 'Content-Type: application/json' -H 'Origin: http://localhost:8080' -X POST --data-binary @- "$base/api/auth/login" -o /dev/null
curl -fsS -b "$cookies" "$base/api/auth/me" -o /dev/null
curl -fsS -b "$cookies" "$base/api/dashboard?period=month" -o /dev/null
curl -fsS -b "$cookies" -H 'Origin: http://localhost:8080' -X POST "$base/api/auth/logout" -o /dev/null
printf 'Frontend, API, login, sessão, dashboard e logout: OK\n'
