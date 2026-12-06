#!/usr/bin/env bash
# Vortex Play TV — backup da sessão do WhatsApp + .env.
# Rode antes de qualquer mudança arriscada. Guarda em /opt/vortex-bot-backups/.
set -euo pipefail
SRC="$(dirname "$0")"
DEST="${BACKUP_DIR:-/opt/vortex-bot-backups}"
mkdir -p "$DEST"
FILE="$DEST/vortex-bot-backup-$(date +%Y%m%d-%H%M%S).tar.gz"
tar -czf "$FILE" -C "$SRC" data/auth_info .env
echo "Backup salvo em: $FILE"
echo "Para restaurar: tar -xzf $FILE -C $SRC"
