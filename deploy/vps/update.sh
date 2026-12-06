#!/usr/bin/env bash
# Vortex Play TV — atualiza o bot no VPS (git pull + rebuild, sem apagar a sessão).
# A sessão do WhatsApp fica em deploy/vps/data/auth_info e NÃO é apagada.
set -euo pipefail
cd "$(dirname "$0")/../.."
git pull --ff-only
cd deploy/vps
docker compose up -d --build
docker compose ps
curl -fsS http://127.0.0.1:10000/health || true
echo "Bot atualizado. Se o WhatsApp pedir pareamento de novo, use /pair."
