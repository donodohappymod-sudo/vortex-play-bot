#!/usr/bin/env bash
# Vortex Play TV — instala o bot num VPS Ubuntu 24.04 do zero.
# Rode como root (ou com sudo) no servidor, uma única vez:
#   curl -fsSL https://raw.githubusercontent.com/donodohappymod-sudo/vortex-play-bot/main/deploy/vps/install.sh -o /tmp/install.sh
#   bash /tmp/install.sh
# Ou, já com o repo clonado: bash deploy/vps/install.sh
# Não contém nenhuma senha, token ou chave — tudo vai para o .env, criado vazio.
set -euo pipefail

REPO_URL="https://github.com/donodohappymod-sudo/vortex-play-bot.git"
INSTALL_DIR="${INSTALL_DIR:-/opt/vortex-bot}"
BOT_PORT="${BOT_PORT:-3000}"

echo "== Vortex Play TV — instalação do bot no VPS =="
echo "Pasta: $INSTALL_DIR | Porta pública: $BOT_PORT"

if [ "$(id -u)" -ne 0 ]; then
  echo "Rode como root ou com sudo." >&2
  exit 1
fi

echo "-- 1/6 Atualizando o sistema..."
apt-get update -y
apt-get upgrade -y
apt-get install -y ca-certificates curl git ufw

echo "-- 2/6 Instalando o Docker..."
if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
docker --version
docker compose version

echo "-- 3/6 Firewall: liberando SSH (22) e o bot ($BOT_PORT)..."
ufw allow 22/tcp
ufw allow "${BOT_PORT}/tcp"
ufw --force enable || true

echo "-- 4/6 Baixando o código do bot..."
if [ -d "$INSTALL_DIR/.git" ]; then
  git -C "$INSTALL_DIR" pull --ff-only
else
  git clone "$REPO_URL" "$INSTALL_DIR"
fi
cd "$INSTALL_DIR"

echo "-- 5/6 Criando .env (vazio — preencha só se for usar Telegram/Cloud API)..."
if [ ! -f deploy/vps/.env ]; then
  cp deploy/vps/.env.example deploy/vps/.env
fi
mkdir -p deploy/vps/data/auth_info

echo "-- 6/6 Subindo o bot..."
cd deploy/vps
docker compose up -d --build
sleep 5
docker compose ps
curl -fsS "http://127.0.0.1:10000/health" || true
echo
echo "== Pronto! =="
echo "Saúde:  http://$(curl -fsS ifconfig.me 2>/dev/null || echo SEU-IP):$BOT_PORT/health"
echo "Parear:  http://SEU-IP:$BOT_PORT/pair  (telefone 61 99878-7982 já vem preenchido)"
echo "QR:     http://SEU-IP:$BOT_PORT/qr"
echo "Logs ao vivo: docker compose -f $INSTALL_DIR/deploy/vps/docker-compose.yml logs -f"
echo "Atualizar: bash $INSTALL_DIR/deploy/vps/update.sh"
