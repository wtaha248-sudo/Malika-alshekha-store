#!/bin/sh
# Daily backup: add to crontab on Oracle VM. Keeps 14 days.
set -e
mkdir -p backups
docker compose exec -T db pg_dump -U store store | gzip > "backups/store-$(date +%F).sql.gz"
find backups -name 'store-*.sql.gz' -mtime +14 -delete
