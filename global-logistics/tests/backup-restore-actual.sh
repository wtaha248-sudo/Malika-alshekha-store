#!/usr/bin/env bash
# Reproducible backup/restore proof on the actual app.db.
#
# Consistent snapshot: the snapshot is taken with SQLite's Online Backup
# API (`.backup`) through an explicitly READ-ONLY connection to the
# original: BOTH the CLI flag `sqlite3 -readonly` AND the URI
# `mode=ro`. Every read in this script (integrity/dump/counts/journal
# mode, and the .backup sources) likewise uses `sqlite3 -readonly`;
# the only writable database handle is the throwaway restored.db in
# the temp dir, which is the .restore target and never the original.
# The backup API produces a transactionally consistent copy
# even if the database is in WAL mode or being read concurrently; if
# the source is modified mid-backup it restarts the copy so the result
# is still one consistent point in time. A plain `cp` of the .db file
# (plus -wal/-shm sidecars) is NOT used: copying those files one by
# one is not atomic and can capture a torn state. The original is
# never written by this script; its SHA-256 before/after must match
# (so run it while the app is not actively writing, otherwise an
# external write will — correctly — fail the SHA check).
#
# Usage: bash tests/backup-restore-actual.sh [path-to-app.db]
# Exit 0 only if ALL of these hold, otherwise exit 1 with a FAIL line:
#   - original SHA-256, size, mtime AND -wal size/SHA unchanged
#     before/after (any external write during the run fails the proof)
#   - PRAGMA integrity_check = "ok" on snapshot, backup AND restored
#   - records count identical on snapshot, backup AND restored
#   - __drizzle_migrations count identical on all three
#   - logical .dump SHA-256 identical on snapshot, backup AND restored
set -euo pipefail
cd "$(dirname "$0")/.."
SRC="${1:-app.db}"
[ -f "$SRC" ] || { echo "FAIL: $SRC not found"; exit 1; }
case "$SRC" in *'?'*|*'#'*) echo "FAIL: path with ? or # not supported: $SRC"; exit 1;; esac
SRC_ABS="$(cd "$(dirname "$SRC")" && pwd)/$(basename "$SRC")"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

fail() { echo "FAIL: $1"; exit 1; }
sha() { sha256sum "$1" | awk '{print $1}'; }
integrity() { sqlite3 -readonly "$1" 'PRAGMA integrity_check;'; }
dump_sha() { sqlite3 -readonly "$1" '.dump' | sha256sum | awk '{print $1}'; }
count() { sqlite3 -readonly "$1" "SELECT COUNT(*) FROM $2;" 2>/dev/null || echo "n/a"; }

assert_integrity() { # label file
  local got; got="$(integrity "$2")"
  echo "integrity($1): $got"
  [ "$got" = "ok" ] || fail "integrity_check($1) is '$got', expected 'ok'"
}
assert_count() { # table snapshot backup restored
  local table="$1" s="$2" b="$3" r="$4"
  echo "$table: snapshot=$s backup=$b restored=$r"
  [ "$s" != "n/a" ] || fail "$table count unavailable on snapshot (missing table?)"
  [ "$s" = "$b" ] || fail "$table count differs: snapshot=$s backup=$b"
  [ "$s" = "$r" ] || fail "$table count differs: snapshot=$s restored=$r"
}

# State of the original + WAL sidecar, captured before and after.
# The -wal file holds committed-but-not-checkpointed data, so its
# size+SHA are part of the no-external-write proof. The -shm file is
# only a volatile shared-memory index (no committed data); even a
# read-only connection may touch its mtime, so it is reported for
# transparency but not failed on.
sidecar_state() { # file -> "absent" or "size sha256"
  if [ -f "$1" ]; then echo "$(stat -c %s "$1") $(sha "$1")"; else echo "absent"; fi
}
orig_state() { echo "$(stat -c '%s %Y' "$SRC") $(sha "$SRC") wal:[$(sidecar_state "$SRC-wal")]"; }

ORIG_BEFORE="$(sha "$SRC")"
STATE_BEFORE="$(orig_state)"
echo "original: $SRC"
echo "original sha256 (before): $ORIG_BEFORE"
echo "original state (before): size/mtime/sha/wal = $STATE_BEFORE"
echo "shm (before, volatile index only): $(sidecar_state "$SRC-shm")"
JOURNAL_MODE="$(sqlite3 -readonly "file:$SRC_ABS?mode=ro" 'PRAGMA journal_mode;')"
echo "journal_mode (readonly): $JOURNAL_MODE"
if [ "$JOURNAL_MODE" = "wal" ]; then
  echo "note: WAL mode — snapshot via Online Backup API over -readonly/mode=ro is still one consistent point in time; -wal size+SHA are checked before/after"
fi

# 1) Consistent snapshot of the original via Online Backup API, read-only.
sqlite3 -readonly "file:$SRC_ABS?mode=ro" ".backup '$TMP/snapshot.db'" \
  || fail "consistent snapshot (.backup, -readonly + mode=ro) failed"
echo "snapshot sha256: $(sha "$TMP/snapshot.db")"
assert_integrity snapshot "$TMP/snapshot.db"

# 2) Backup from the snapshot, restore to a fresh file.
sqlite3 -readonly "$TMP/snapshot.db" ".backup '$TMP/backup.db'" || fail ".backup from snapshot failed"
echo "backup sha256:   $(sha "$TMP/backup.db")"
assert_integrity backup "$TMP/backup.db"
# .restore target is a fresh temp file (the only writable handle in
# this script); the source backup.db is only read.
sqlite3 "$TMP/restored.db" ".restore '$TMP/backup.db'" || fail ".restore failed"
echo "restored sha256: $(sha "$TMP/restored.db")"
assert_integrity restored "$TMP/restored.db"

# 3) Row counts must match across snapshot/backup/restored.
assert_count records \
  "$(count "$TMP/snapshot.db" records)" \
  "$(count "$TMP/backup.db" records)" \
  "$(count "$TMP/restored.db" records)"
assert_count __drizzle_migrations \
  "$(count "$TMP/snapshot.db" __drizzle_migrations)" \
  "$(count "$TMP/backup.db" __drizzle_migrations)" \
  "$(count "$TMP/restored.db" __drizzle_migrations)"

# 4) Logical content must be identical, not just row counts.
SNAP_DUMP="$(dump_sha "$TMP/snapshot.db")"
BACKUP_DUMP="$(dump_sha "$TMP/backup.db")"
RESTORED_DUMP="$(dump_sha "$TMP/restored.db")"
echo "dump sha256(snapshot): $SNAP_DUMP"
echo "dump sha256(backup):   $BACKUP_DUMP"
echo "dump sha256(restored): $RESTORED_DUMP"
[ "$SNAP_DUMP" = "$BACKUP_DUMP" ] || fail "dump hashes differ: snapshot vs backup"
[ "$SNAP_DUMP" = "$RESTORED_DUMP" ] || fail "dump hashes differ: snapshot vs restored"

# 5) Original untouched.
ORIG_AFTER="$(sha "$SRC")"
STATE_AFTER="$(orig_state)"
echo "original sha256 (after):  $ORIG_AFTER"
echo "original state (after):  size/mtime/sha/wal = $STATE_AFTER"
echo "shm (after, volatile index only): $(sidecar_state "$SRC-shm")"
[ "$ORIG_AFTER" = "$ORIG_BEFORE" ] || fail "original changed during run (external write?)"
[ "$STATE_AFTER" = "$STATE_BEFORE" ] || fail "original/WAL state changed during run (external write?): before=[$STATE_BEFORE] after=[$STATE_AFTER]"
echo "OK consistent snapshot + backup/restore of actual $SRC; original untouched, no external write detected"
