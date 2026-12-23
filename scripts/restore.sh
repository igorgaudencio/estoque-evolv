#!/usr/bin/env bash
set -euo pipefail
if [ "$#" -ne 1 ] || [ ! -f "$1" ]; then echo "Uso: scripts/restore.sh arquivo.dump" >&2; exit 1; fi
backup_path=$(realpath "$1")
cd "$(dirname "$0")/.."
docker compose exec -T db pg_restore -U estoque -d estoque --clean --if-exists --no-owner --single-transaction --exit-on-error < "$backup_path"
