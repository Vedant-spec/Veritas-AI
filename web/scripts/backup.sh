#!/usr/bin/env sh
# Nightly backup for a deployment that has PostgreSQL client tools. Restore with:
#   pg_restore --clean --if-exists -d "$DATABASE_URL" db-<stamp>.dump
# Media is encrypted with DATA_ENCRYPTION_KEY: back that key up separately, or the media is lost.
set -eu
: "${DATABASE_URL:?}" "${BACKUP_DIR:?}"
stamp=$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p "$BACKUP_DIR"
pg_dump --format=custom --no-owner --file="$BACKUP_DIR/db-$stamp.dump" "${DATABASE_URL%%\?*}"
[ -d "${STORAGE_DIR:-}" ] && tar -czf "$BACKUP_DIR/media-$stamp.tar.gz" -C "$STORAGE_DIR" .
find "$BACKUP_DIR" -type f -mtime +"${KEEP_DAYS:-14}" -delete
