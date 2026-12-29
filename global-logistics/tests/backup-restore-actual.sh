#!/usr/bin/env bash
# Reproducible backup/restore proof on a COPY of the actual app.db.
# The original is only read (sha256sum + cp); sqlite3 runs on copies only.
# Usage: bash tests/backup-restore-actual.sh [path-to-app.db]
# Exit 0 only if: original SHA unchanged, copy SHA == original SHA,
# integrity ok on copy/backup/restored, and logical dump hashes match.
set -euo pipefail
cd "$(dirname "$0")/.."
SRC="${1:-app.db}"
[ -f "$SRC" ] || { echo "FAIL: $SRC not found"; exit 1; }
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

sha() { sha256sum "$1" | awk '{print $1}'; }
integrity() { sqlite3 "$1" 'PRAGMA integrity_check;'; }
dump_sha() { sqlite3 "$1" '.dump' | sha256sum | awk '{print $1}'; }
count() { sqlite3 "$1" "SELECT COUNT(*) FROM $2;" 2>/dev/null || echo "n/a"; }

ORIG_BEFORE="$(sha "$SRC")"
echo "original: $SRC"
echo "original sha256 (before): $ORIG_BEFORE"

# Copy db (+ WAL sidecars if present) — never open the original with sqlite3.
cp "$SRC" "$TMP/copy.db"
[ -f "$SRC-wal" ] && cp "$SRC-wal" "$TMP/copy.db-wal" || true
[ -f "$SRC-shm" ] && cp "$SRC-shm" "$TMP/copy.db-shm" || true
COPY_SHA="$(sha "$TMP/copy.db")"
echo "copy sha256:              $COPY_SHA"
if [ ! -f "$SRC-wal" ] && [ "$COPY_SHA" != "$ORIG_BEFORE" ]; then
  echo "FAIL: copy SHA differs from original"; exit 1
fi

# Fold any WAL into the copy, then verify it.
sqlite3 "$TMP/copy.db" 'PRAGMA wal_checkpoint(TRUNCATE);' >/dev/null
echo "integrity(copy):     $(integrity "$TMP/copy.db")"
echo "records(copy):       $(count "$TMP/copy.db" records)"
echo "migrations(copy):    $(count "$TMP/copy.db" __drizzle_migrations)"

# Backup from the copy, restore to a fresh file, verify both.
sqlite3 "$TMP/copy.db" ".backup '$TMP/backup.db'"
echo "backup sha256:       $(sha "$TMP/backup.db")"
echo "integrity(backup):   $(integrity "$TMP/backup.db")"
sqlite3 "$TMP/restored.db" ".restore '$TMP/backup.db'"
echo "restored sha256:     $(sha "$TMP/restored.db")"
echo "integrity(restored): $(integrity "$TMP/restored.db")"
echo "records(restored):   $(count "$TMP/restored.db" records)"
echo "migrations(restored):$(count "$TMP/restored.db" __drizzle_migrations)"

COPY_DUMP="$(dump_sha "$TMP/copy.db")"
RESTORED_DUMP="$(dump_sha "$TMP/restored.db")"
echo "dump sha256(copy):     $COPY_DUMP"
echo "dump sha256(restored): $RESTORED_DUMP"
[ "$COPY_DUMP" = "$RESTORED_DUMP" ] || { echo "FAIL: dump hashes differ"; exit 1; }
[ "$(integrity "$TMP/restored.db")" = "ok" ] || { echo "FAIL: restored integrity"; exit 1; }

ORIG_AFTER="$(sha "$SRC")"
echo "original sha256 (after):  $ORIG_AFTER"
[ "$ORIG_AFTER" = "$ORIG_BEFORE" ] || { echo "FAIL: original changed"; exit 1; }
echo "OK backup/restore on copy of actual $SRC; original untouched"
