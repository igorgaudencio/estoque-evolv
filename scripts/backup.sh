#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
mkdir -p backups
file="backups/estoque-$(date -u +%Y%m%dT%H%M%S%NZ).dump"
temporary=$(mktemp backups/.backup-XXXXXX)
trap 'if [ -f "$temporary" ]; then unlink "$temporary"; fi' EXIT
docker compose exec -T db pg_dump -U estoque -d estoque -Fc > "$temporary"
mv "$temporary" "$file"
echo "$file"
