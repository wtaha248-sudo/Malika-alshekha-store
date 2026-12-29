#!/usr/bin/env bash
# H-03 evidence, rerunnable: backup/restore + migration 0007 on a THROWAWAY
# copy. Never touches the live app.db. Run: bash tests/backup-restore.sh
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
DB="$TMP/copy.db"

apply() { # file db
  sed 's/--> statement-breakpoint/;/' "$1" | sqlite3 "$2"
}

# Build a pre-0007 database from the historical migrations.
for f in drizzle/0002_*.sql drizzle/0003_*.sql drizzle/0004_*.sql drizzle/0005_*.sql drizzle/0006_*.sql; do
  apply "$f" "$DB"
done
sqlite3 "$DB" <<'SQL'
INSERT INTO records (section, code, title, status, fields, archived, sort, company, branch, owner, created_at)
VALUES ('vehicles','V1','شاحنة نسخة','متاحة','{}',0,1,'شركة جلوبال للخدمات اللوجستية','فرع الرياض','admin',0);
INSERT INTO audit_log (time, username, action, entity, details, prev_hash, hash, created_at)
VALUES ('2026-12-29 10:00','admin','إنشاء','vehicles V1','نسخة اختبار','','genesis-hash',0);
SQL

# Backup, then migrate the copy to 0007.
sqlite3 "$DB" ".backup '$TMP/backup.db'"
apply drizzle/0007_files_audit_chain_pagination.sql "$DB"

echo "integrity(migrated copy): $(sqlite3 "$DB" 'PRAGMA integrity_check;')"
echo "files table: $(sqlite3 "$DB" "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='files';")"
echo "records after 0007: $(sqlite3 "$DB" 'SELECT COUNT(*) FROM records;')"

# Unique prev_hash must reject a forked audit insert.
if sqlite3 "$DB" "INSERT INTO audit_log (time,username,action,entity,details,prev_hash,hash,created_at) VALUES ('2026-12-29 10:01','x','إنشاء','fork','','','fork-hash',0);" 2>/dev/null; then
  echo "FAIL: forked audit insert was accepted"; exit 1
else
  echo "fork insert rejected by UNIQUE(prev_hash): yes"
fi

# Restore the backup to a fresh file and compare.
sqlite3 "$TMP/restored.db" ".restore '$TMP/backup.db'"
echo "integrity(restored): $(sqlite3 "$TMP/restored.db" 'PRAGMA integrity_check;')"
echo "records(restored): $(sqlite3 "$TMP/restored.db" 'SELECT COUNT(*) FROM records;')"
echo "audit(restored): $(sqlite3 "$TMP/restored.db" 'SELECT COUNT(*) FROM audit_log;')"
echo "OK backup/restore + 0007 on copy"
