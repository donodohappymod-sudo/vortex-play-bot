# Vortex Play TV — Bot de WhatsApp + Telegram + Painel Seven TV

Bot gratuito, sem plataforma paga (sem BotBot). WhatsApp via Baileys
(WhatsApp Web, login por QR), Telegram via API oficial, painel Seven TV
via link de teste do ChatBot + API de Revenda em dry-run.

**Aviso importante:** bibliotecas não oficiais de WhatsApp Web (Baileys)
podem levar à restrição do número pelo WhatsApp. O caminho oficial e
mais seguro a longo prazo é a WhatsApp Cloud API. Este bot é a opção
gratuita que o Miguel pediu; use o número 61 99878-7982 ciente do risco.

## Preços (venda) e Pix

- 1 mês R$ 35 | 3 meses R$ 90 | 6 meses R$ 180 | 12 meses R$ 360
- Teste grátis 6h: https://seventvpainel.top/api/chatbot/QELode5Dgr/VpKDaJWRAa
- Pix Nubank, chave aleatória: `23601c3f-01ba-4c26-a398-3248df712d4b`
- Canal WhatsApp: https://whatsapp.com/channel/0029Vb9aS05JkK78UAv9I93g
- Instagram: @vortexplayertv

## WhatsApp — como conectar

```bash
npm install
npm start
```

**Opção 1 — código de pareamento (recomendada, sem escanear nada):**
1. Abra `https://vortex-play-bot.onrender.com/pair` (depois do deploy com esta versão).
2. O telefone já vem preenchido: `61 99878-7982`. Clique em **Gerar código**.
3. O código aparece GRANDE na tela.
4. No celular do número 61 99878-7982: WhatsApp > Aparelhos conectados > Vincular um aparelho > Vincular com número de telefone > digite o código.
5. Pronto: o bot passa a responder. O QR em `/qr` continua como alternativa.

**Opção 2 — QR:**
1. O bot gera `qr.png` na pasta do projeto e mostra o QR no terminal.
   (Na VM de build, o WebSocket do WhatsApp é bloqueado e o QR ao vivo
   não chegou — ver REPORT.md. No Render / PC do Miguel deve gerar normalmente.)
2. No celular do número 61 99878-7982: WhatsApp > Aparelhos conectados > Conectar um aparelho > escaneie o QR.
3. Quando conectar, o `qr.png` é apagado e a sessão fica em `auth_info/` (nunca commite essa pasta).

Fluxos (pt-BR, como se fosse o Miguel): `oi` / `teste` → pergunta o
aparelho e manda o link do teste 6h; `preço` → tabela; `pix` →
instruções Pix + comprovante; `renovar` → preços + Pix; resto → pede
para explicar e diz que uma pessoa responde em breve. O bot nunca
inventa usuário/senha de teste nem manda filme/série inteira.

Teste sem conectar o WhatsApp:

```bash
npm test
```

## Los Bot — painel admin próprio (`/admin`)

Painel completo do bot, só para o administrador (não é painel de
cliente). Design próprio, responsivo, marca "Los Bot" + Vortex Play TV.

**Login:** abra `/admin/login` (ex.: `http://IP-DO-VPS:3000/admin/login`).
Usuário e senha SÓ de variáveis de ambiente — nunca hardcode, nunca no
código, nunca no chat:

```bash
ADMIN_USER=seu-usuario
ADMIN_PASSWORD=sua-senha-forte
```

Sem elas, o painel mostra o aviso e ninguém entra. Sessão por cookie
httpOnly (12h), logout em "Sair". Todas as rotas `/admin/*` exigem login.

**O que tem no painel:**
- **Dashboard** — status do serviço, WhatsApp conectado ou não, uptime,
  versão, preços atuais, contadores de simulações, botões para `/pair`
  e `/qr`, atalhos para o painel Seven TV, Instagram e canal.
- **Testar respostas** — simula exatamente o que o bot responderia
  (saudação, teste, preço, Pix, renovação ou mensagem livre), sem
  enviar nada a ninguém.
- **Telegram** — status (token configurado ou não, sem exibir o token),
  comandos `/start`, `/teste`, `/preco`, `/pix` testáveis, envio de
  mensagem para canal, chat privado ou grupo (destino por @usuario ou
  ID), e post no canal (lançamento, teste 6h, preços, Pix). Sem token,
  tudo é simulação (dry-run) — nada é enviado.
- **Preços** — edita os 4 preços de venda e as horas do teste grátis
  (validados: inteiros de R$ 1 a R$ 10.000, teste de 1 a 24h). Salvos
  em `data/settings.json` (não vai para o git; no VPS, volume
  `./data:/app/data` no `docker-compose.yml`).
- **Mensagens** — edita os textos do bot (saudação, teste, preço, Pix,
  renovação, resposta padrão), com placeholders `{pixKey}` `{testLink}`
  `{price1}` `{price3}` `{price6}` `{price12}` `{testHours}` etc.
  Campo vazio = texto padrão. Dá para voltar tudo ao padrão.
- **Logs** — eventos recentes desde que o bot subiu (login, simulações,
  mudanças de preço/mensagem, envios do Telegram).
- **Integrações** — status do WhatsApp, Cloud API, Telegram e Seven TV,
  com links (nada aqui cria cliente ou teste de verdade).

**No VPS/Render:** copie `.env.example` para `.env` e preencha
`ADMIN_USER`/`ADMIN_PASSWORD` (e `TELEGRAM_BOT_TOKEN` /
`TELEGRAM_CHANNEL_ID` quando o Miguel fornecer). Depois reinicie o bot.

**O que falta do Miguel:** escolher o usuário e a senha de admin (ele
vai definir — nenhuma senha real foi criada por ele) e, para o
Telegram, `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHANNEL_ID` (BotFather +
canal, depois, como variável de ambiente no VPS).

## Telegram — ferramentas prontas (bot/canal ainda NÃO criados)

Miguel não deu token nem link de canal ainda, então nada foi criado.

### Criar o bot no BotFather
1. No Telegram, fale com **@BotFather** → `/newbot` → nome `Vortex Play TV` → username, ex. `@vortexplaytv_bot`.
2. Copie o token que o BotFather devolver. **Nunca cole token no chat nem no código.**
3. Crie o canal (ex. Vortex Play TV), depois adicione o bot como administrador do canal.
4. Para descobrir o ID do canal: poste algo no canal, encaminhe para **@getmyid_bot** ou use `https://api.telegram.org/bot<TOKEN>/getUpdates` e anote o `chat.id` (geralmente `-100...`).

### Configurar e rodar
```bash
export TELEGRAM_BOT_TOKEN="seu-token-aqui"
export TELEGRAM_CHANNEL_ID="@vortexplayertv"   # ou -100xxxxxxxxxx
npm run start:telegram
```

Comandos: `/start`, `/teste`, `/preco`, `/pix` — mesmos textos do WhatsApp.

Postar no canal (dry-run primeiro):
```bash
node telegram/post.js launch --dry-run
node telegram/post.js teste --dry-run
node telegram/post.js preco --dry-run
node telegram/post.js pix --dry-run
# para enviar de verdade:
node telegram/post.js launch
```

## Painel Seven TV — integração

Ver `panel/README.md`. Hoje funciona o link de teste do ChatBot.
A API de Revenda está em dry-run: sem endpoint/chave confirmados,
`panel/client.js` só mostra o payload que seria enviado e não cria nada.
Próximo passo: no painel, Integrações > API de Revenda, anotar URL,
autenticação e endpoints, e configurar as variáveis `SEVENTV_API_*`.

## Deploy gratuito (Render — Web Service, plano free)

O GitHub guarda o código, mas não roda bot 24h. Para rodar:

**Tipo de serviço (verificado nos docs do Render):** tem que ser
**Web Service** (`type: web`, `plan: free`). O plano free **não existe**
para Background Worker, Private Service nem Cron Job. E todo Web Service
precisa escutar uma porta em `0.0.0.0:$PORT` — por isso o bot sobe um
endpoint mínimo `GET /health` (`src/health.js`, `healthCheckPath: /health`
no `render.yaml`). Sem ele o deploy falha ("no open ports detected").

1. Suba o código ao GitHub (ver REPORT.md — falta o token do Miguel).
2. No Render (render.com), New > Blueprint > conecte o repositório
   `donodohappymod-sudo/vortex-play-bot`, branch `main`.
   O `render.yaml` + `Dockerfile` já estão prontos (plano free).
   **Não mexa nos projetos antigos do workspace "My Workspace".**
3. Configure as variáveis de ambiente no Render (Telegram / Seven TV, se usar).
4. Depois do deploy, abra a URL do serviço em `/health` para confirmar
   que está no ar, e veja o log: o bot gera o `qr.png` (ou mostra o QR
   no log) para escanear com o WhatsApp 61 99878-7982.

**Limites do plano free:** o serviço dorme após 15 min sem tráfego de
entrada e pode precisar re-escanear o QR após redeploy, porque a sessão
em `auth_info/` não persiste sem disco no free. Plano pago / VPS resolve.
O bot em si não dorme por falta de uso do WhatsApp: enquanto o serviço
estiver acordado, o Baileys fica conectado; se dormir, desconecta.

> ⚠️ **O Render free FALHOU na prática (2026-12-05, à noite):** o Miguel
> tentou parear e não conectou. Causas: (1) o bot antigo só tentava
> reconectar 5 vezes e depois parava para sempre — corrigido em
> `src/reconnect.js` + `index.js` (reconexão ilimitada com backoff
> 5s→60s, e o `/pair` recria o socket antes de gerar o código);
> (2) o free dorme e perde a sessão, então mesmo pareando, a conexão
> cai. Ver "Outra opção de hospedagem" abaixo e REPORT.md.

## Servidor próprio (VPS) — DECISÃO DO MIGUEL (2026-12-05, noite)

O Miguel pediu servidor próprio, e reforçou: **tem que ser BOM e entregar
resultado, não só o mais barato**. Comparação completa em
`deploy/vps/VPS-COMPARACAO.md` (preços de dez/2026, critério qualidade:
uptime, São Paulo, suporte, SSD, backup, reputação).

**Vencedor: Hostinger KVM 1 — R$ 29,99/mês no contrato de 24 meses
(R$ 719,76 adiantado, parcelável em até 12x no cartão), renovação
R$ 59,99/mês.** 1 vCPU, 4 GB RAM, 50 GB NVMe, datacenter em São Paulo,
pagamento em reais com **Pix/boleto/cartão** (sem IOF), suporte 24/7 em
português, backup semanal incluído, SLA 99,9%.
2º: Vultr São Paulo High Performance 1 GB, US$ 9/mês (~R$ 49), 99,99%,
mas só cartão e suporte em inglês. 3º: DigitalOcean US$ 6/mês, 99,99%,
mas sem região em São Paulo. Reserva grátis: Oracle Always Free (US$ 0),
com risco de recolhimento por ociosidade e falta de capacidade.
Descartados: Hetzner (sem SP + KYC trava conta do Brasil) e Contabo
(sem SP + suporte lento 24–48h).

**Deploy no VPS:** tudo pronto em `deploy/vps/` — `docker-compose.yml`
(volume persistente em `./data/auth_info`), `install.sh` (Ubuntu 24.04:
Docker, git, firewall, clone, sobe o bot), `update.sh`, `backup.sh`,
`.env.example` e `Caddyfile.example`. Passo a passo em
`deploy/vps/README.md`. Depois de parear no VPS, desligue o Render.

## Outra opção de hospedagem — Cloud API oficial (recomendada, grátis) ou Fly.io

Comparado em 2026-12-05 com docs oficiais (ver REPORT.md):

| Opção | Custo | Dorme? | Sessão persiste? | Precisa de cartão? | Pareamento? |
|---|---|---|---|---|---|
| **Cloud API (Meta, oficial) — RECOMENDADA** | Grátis: 1.000 respostas/mês; depois, por mensagem | Não se aplica — não há sessão; o webhook acorda o host | Não há sessão para perder | Não (só se passar de 1.000/mês) | Não — número registrado na Meta |
| Fly.io (Baileys) | ~US$ 2,19/mês (256MB) ou ~US$ 3,69 (512MB) + volume US$ 0,15/GB | Não (`min_machines_running=1`, auto-stop off) | Sim, volume `vortex_auth` | Sim, após trial de US$ 1/7 dias | Sim, /pair ou /qr |
| Railway | Grátis: US$ 1/mês de crédito, dorme 5–10 min; Hobby US$ 5/mês sempre ligado | Sim, no grátis | Só com volume (Hobby) | Não no trial | Sim, /pair ou /qr |
| Render free (atual) | Grátis | Sim, 15 min sem tráfego | Não | Não | Sim, /pair ou /qr |

**Cloud API — como migrar (sem mexer no Baileys até decidir):**
1. No Meta Business, crie o app WhatsApp, registre o número 61 99878-7982 e gere o token permanente. Anote: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN` (um valor que você inventa).
2. No host (Render, que já está no ar), defina essas 3 variáveis de ambiente.
3. Na Meta, cadastre o webhook `https://vortex-play-bot.onrender.com/webhook/whatsapp` com o mesmo `WHATSAPP_VERIFY_TOKEN`.
4. Teste: mande "oi" para o número — a resposta vem da mesma lógica (`src/replies.js`).
5. Quando confirmar que funciona, desligue o Baileys definindo `WHATSAPP_DISABLE_BAILEYS=1` — aí não há mais QR, pareamento, sessão nem risco de restrição do número. O webhook já está pronto em `src/cloudapi.js` + `/webhook/whatsapp`.

**Fly.io — como migrar mantendo o Baileys (se preferir não mexer na Meta):**
1. Instale o `flyctl` e faça `flyctl auth login` (conta do Miguel).
2. `flyctl launch --no-deploy` (app `vortex-play-bot`, região `iad` — mais barata).
3. `flyctl volumes create vortex_auth --size 1 --region iad` (a sessão `auth_info/` vive aqui).
4. `flyctl deploy` — o `fly.toml` já está pronto (sempre ligado, volume, `AUTH_DIR=/data/auth_info`).
5. Veja os logs ao vivo com `flyctl logs` (o Render não mostra em tempo real direito) e pareie em `https://vortex-play-bot.fly.dev/pair`.

## Estrutura

```
index.js               # bot WhatsApp (Baileys) + Cloud API opcional + /health
src/config.js          # preços, links, Pix (dados públicos do negócio)
src/settings.js        # preços/mensagens editáveis no Los Bot (data/settings.json)
src/replies.js         # lógica de respostas (testável, sem rede)
src/health.js          # GET /health, GET /, GET /qr, GET/POST /pair e /webhook/whatsapp
src/admin.js           # painel admin "Los Bot" — login, dashboard, ferramentas
src/telegram-send.js   # envio do Telegram pelo painel (dry-run sem token)
src/logs.js            # registro de eventos em memória p/ /admin/logs
src/pairing.js         # normalização do telefone + código de pareamento
src/reconnect.js       # backoff ilimitado + decisão de reconectar (novo)
src/cloudapi.js        # WhatsApp Cloud API oficial — webhook + envio (novo)
src/qr.js              # gera qr.png a partir do QR do Baileys
telegram/bot.js        # bot Telegram (API oficial, polling)
telegram/messages.js   # textos dos posts do canal
telegram/post.js       # CLI para postar no canal
panel/client.js        # Seven TV: link de teste + API Revenda (dry-run)
panel/README.md        # o que falta descobrir na API de Revenda
test/dry-run.js        # teste WhatsApp (12 casos + segurança)
test/telegram-dry-run.js
test/panel-dry-run.js
test/health-dry-run.js # teste do endpoint /health (7 casos)
test/pair-dry-run.js   # teste do pareamento /pair (30 casos, mock do socket)
test/reconnect-dry-run.js # teste do backoff/reconexão (16 casos, novo)
test/cloudapi-dry-run.js  # teste da Cloud API/webhook (25 casos, mock, novo)
test/admin-dry-run.js     # teste do painel Los Bot (44 casos: login, rotas protegidas, preços, mensagens, Telegram com mock, novo)
CHECKLIST.md           # checklist item a item (PASS/FAIL) — 2026-12-05
test-log.txt           # saída completa do npm test — 2026-12-05
render.yaml / Dockerfile / fly.toml
```
