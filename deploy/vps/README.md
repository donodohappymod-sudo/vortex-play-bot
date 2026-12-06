# Vortex Play TV — bot no seu próprio VPS

Servidor próprio resolve o que quebrou no Render grátis: o VPS fica ligado
24h, não dorme, a sessão do WhatsApp fica guardada no disco
(`deploy/vps/data/auth_info/`) e os logs são em tempo real com
`docker compose logs -f`. Nada de QR em loop nem sessão perdida a cada restart.

## O que o bot precisa no VPS

- Ubuntu 24.04, 1 vCPU, 1 GB de RAM (recomendado: 4 GB, sobra para o
  Telegram e para o futuro), 20 GB de disco, Docker.
- Portas abertas: 22 (SSH) e 3000 (bot). Domínio é opcional — sem ele,
  o acesso é por `http://IP-DO-SERVIDOR:3000`.

## Passo a passo (depois de criar o VPS)

1. **Criar o VPS** — vencedor: Hostinger KVM 1 (ver `VPS-COMPARACAO.md`).
   Na criação, escolha: Ubuntu 24.04, localização **São Paulo**, e anote
   o IP, o usuário (`root`) e a senha (ou a chave SSH).
2. **Entrar no servidor por SSH** (no computador, terminal):
   ```bash
   ssh root@IP-DO-SERVIDOR
   ```
3. **Rodar o instalador** (uma vez só, como root):
   ```bash
   bash /tmp/install.sh
   ```
   Se preferir baixar do repo já clonado, rode `bash deploy/vps/install.sh`.
   O script instala Docker + git, libera o firewall, clona o repo em
   `/opt/vortex-bot`, cria o `.env` vazio e sobe o bot.
4. **Conferir a saúde**: abrir `http://IP-DO-SERVIDOR:3000/health`
   — tem que responder `{"status":"ok","whatsapp":"not-connected"}`.
5. **Parear o WhatsApp**: abrir `http://IP-DO-SERVIDOR:3000/pair`
   (o telefone 61 99878-7982 já vem preenchido), clicar em
   **Gerar código** e digitar o código no WhatsApp em
   Aparelhos conectados > Vincular um aparelho > Vincular com número
   de telefone. Alternativa: escanear o QR em `/qr`.
   Depois disso, `/health` mostra `"whatsapp":"connected"`.
6. **Testar com o próprio número primeiro**: mandar "oi" para o
   61 99878-7982 e ver se o bot responde com o teste grátis.
   Só depois disso o bot atende clientes de verdade.

## No dia a dia

```bash
cd /opt/vortex-bot/deploy/vps
docker compose logs -f            # logs em tempo real
docker compose ps                 # ver se o bot está no ar
docker compose restart            # reiniciar o bot (a sessão NÃO se perde)
bash ../vps/update.sh             # atualizar: git pull + rebuild
bash ../vps/backup.sh             # backup da sessão + .env
```

## Domínio (opcional)

Se tiver um domínio, aponte um registro A para o IP do VPS, instale
o Caddy e copie `Caddyfile.example` para `/etc/caddy/Caddyfile`
(trocando o domínio). Aí o bot fica em `https://bot.seudominio.com.br`.

## O que NÃO fazer

- Não apague `deploy/vps/data/auth_info/` — é a sessão do WhatsApp.
  Sem ela, é preciso parear de novo.
- Não commite o `.env` nem a pasta `data/` — já estão no `.gitignore`.
- Não rode o bot do Render e o do VPS ao mesmo tempo com o mesmo
  número: o WhatsApp só aceita uma sessão. Quando o VPS estiver
  conectado, desligue o serviço no Render.
