# REPORT — Vortex Play TV Bot

Data: 2026-12-05 (revisão de organização e testes 100%)
Projeto: `~/workspace/vortex-bot/`
Repositório: https://github.com/donodohappymod-sudo/vortex-play-bot
Branch local: `main` | Remote: `origin`
Deploy live: https://vortex-play-bot.onrender.com (Render free, commit 1464a8b)

## Revisão 2026-12-05 (noite) — Render free falhou, outra opção testada

**O que aconteceu:** o Miguel tentou parear o WhatsApp em
`/pair` e não conectou; o bot não respondia. `/health` continuava
`{"status":"ok","whatsapp":"not-connected"}`.

**Causa raiz encontrada no código (não só no Render):** o `index.js`
antigo só tentava reconectar 5 vezes e depois parava para sempre —
o bot ficava morto até o próximo deploy, e o `/pair` passava a falhar
("socket desconectado") porque não havia socket vivo para gerar o
código. O Render free agravou: dorme após 15 min sem tráfego, perde
a sessão `auth_info/` (sem disco) e os logs não acompanham em tempo
real.

**Correções (nesta revisão, testadas — ver "Testes"):**
- `src/reconnect.js` (novo): backoff exponencial 5s→60s e decisão de
  reconectar; `index.js` agora reconecta **ilimitado** (antes: 5x).
  Se a sessão foi invalidada no celular (401/loggedOut), apaga
  `auth_info/` e recomeça do zero para parear de novo.
- `/pair` agora **recria o socket antes de gerar o código**
  (`ensureSocket()` em `index.js`): gerar código nunca mais depende
  de um socket morto.
- `AUTH_DIR` (env): a sessão pode viver num volume persistente
  (Fly.io: `/data/auth_info`).
- Boot real verificado nesta VM: `node index.js` → 408 → "Reconectando
  em 5s (tentativa 1, sem limite)" → 408 → "Reconectando em 10s
  (tentativa 2, sem limite)" — o bot não para mais.

**Comparação de hospedagem (docs oficiais, verificado 2026-12-05):**

| Opção | Custo | Dorme? | Sessão persiste? | Cartão? | Pareamento? |
|---|---|---|---|---|---|
| **Cloud API (Meta, oficial) — RECOMENDADA** | Grátis: 1.000 respostas/mês; depois por mensagem entregue | Não se aplica (não há sessão; webhook acorda o host) | Não há sessão para perder | Não (só acima de 1.000/mês) | Não — número registrado na Meta |
| Fly.io (Baileys) | ~US$ 2,19/mês (256MB) ou ~US$ 3,69 (512MB) em iad + volume US$ 0,15/GB | Não (`min_machines_running=1`, auto-stop off) | Sim, volume `vortex_auth` | Sim, após trial US$ 1/7 dias | Sim, /pair ou /qr |
| Railway | Grátis: US$ 1/mês de crédito, dorme 5–10 min; Hobby US$ 5/mês sempre ligado | Sim, no grátis | Só com volume (Hobby) | Não no trial | Sim, /pair ou /qr |
| Render free (atual) | Grátis | Sim, 15 min sem tráfego | Não | Não | Sim, /pair ou /qr |

- **Fly.io não tem mais plano grátis** para contas novas (desde
  out/2024): só trial de US$ 1 / 7 dias. O mais barato sempre ligado
  é ~US$ 2,19/mês (256MB, iad) — com 512MB + volume 1GB, ~US$ 3,84/mês.
- **Railway grátis também dorme** (5–10 min sem tráfego) e o crédito
  de US$ 1/mês não sustenta um bot 24h — por isso não foi escolhida.
  Hobby (US$ 5/mês) ficaria sempre ligado, mas custa mais que o Fly.
- **Cloud API é a única realmente grátis e sem pareamento:** a Meta
  hospeda a conexão; o bot só precisa de um webhook HTTP (o Render
  free serve: o webhook acorda o serviço; a primeira resposta pode
  demorar ~50s quando ele estava dormindo). Não há risco de restrição
  do número por biblioteca não oficial, nem sessão para perder.
  Limites: 1.000 mensagens de serviço/mês grátis (desde 01/10/2026),
  janela de atendimento de 24h, limite inicial de 250 usuários
  únicos/24h. Precisa: conta Meta Business, número registrado e token
  permanente — setup mais trabalhoso que o Baileys.

**O que foi preparado nesta revisão:**
- `src/cloudapi.js` (novo) + rotas `GET/POST /webhook/whatsapp` em
  `src/health.js`: verificação do webhook, extração de mensagens e
  envio pela Graph API, usando a MESMA lógica de respostas
  (`src/replies.js`). Sem token configurado, é dry-run (não envia).
  Envs: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`,
  `WHATSAPP_VERIFY_TOKEN`; `WHATSAPP_DISABLE_BAILEYS=1` desliga o
  Baileys quando a Cloud API estiver confirmada.
- `fly.toml` (novo): app `vortex-play-bot`, região `iad`, sempre
  ligado, volume `vortex_auth` 1GB em `/data`, `AUTH_DIR=/data/auth_info`,
  512MB. O `render.yaml` foi mantido intacto (Render continua como
  reserva / host do webhook).
- Testes novos: `test/reconnect-dry-run.js` (16 casos) e
  `test/cloudapi-dry-run.js` (25 casos, fetch mock, sem rede real).

**O que precisa do Miguel para migrar (nada foi criado/pago):**
- Cloud API (recomendado, grátis): conta Meta Business + registrar o
  número 61 99878-7982 + token permanente; depois só as 3 envs no
  Render e o webhook cadastrado na Meta. Passo a passo no README.md.
- Fly.io (se preferir manter o Baileys): conta Fly.io + cartão após
  o trial; `flyctl launch --no-deploy`, criar o volume e `flyctl deploy`.
- Nenhuma das duas migrações foi executada — falta a decisão dele.

## O que foi construído

- **WhatsApp (Baileys, QR login)** — `index.js`, `src/replies.js`, `src/config.js`.
  Fluxos em pt-BR: saudação/teste 6h com link, preços, Pix, renovação,
  fallback. Nunca inventa usuário/senha nem envia filme/série.
- **Telegram (API oficial, sem dependência extra)** — `telegram/bot.js`
  (comandos `/start`, `/teste`, `/preco`, `/pix`), `telegram/messages.js`
  e `telegram/post.js` para postar no canal (lançamento, teste, preços, Pix).
- **Painel Seven TV** — `panel/client.js` + `panel/README.md`.
  Funciona hoje: link de teste do ChatBot.
  API de Revenda: dry-run apenas, sem endpoint/chave.
- **Saúde HTTP (novo, 2026-12-05)** — `src/health.js`: `GET /health`
  (JSON com `status`, `service`, `uptimeSeconds` e status do WhatsApp)
  e `GET /`. Sobe antes do Baileys e é independente dele. Sem ele o
  deploy no Render free falharia — ver "Deploy" abaixo.
- **Pareamento por código (novo, 2026-12-05)** — `src/pairing.js` +
  rotas `GET/POST /pair` em `src/health.js`. O Miguel abre
  `/pair`, o telefone já vem preenchido (61 99878-7982), clica em
  "Gerar código" e digita o código no WhatsApp (Aparelhos conectados >
  Vincular um aparelho > Vincular com número de telefone). `GET
  /pair?phone=...` devolve JSON `{phone, code}` quando o cliente pede
  `Accept: application/json`. O QR em `/qr` continua como alternativa.
  Normalização aceita com/sem DDI 55, com/sem o 9, com espaços,
  parênteses e traço. Erros do Baileys (ex.: "Connection Closed") são
  traduzidos para pt-BR.

## Organização feita em 2026-12-05

- Branch `master` renomeada para `main` (padrão do GitHub/Render).
- Remote `origin` adicionado:
  `https://github.com/donodohappymod-sudo/vortex-play-bot.git` (só o
  remote — nenhum push feito, ver "Push").
- `.gitignore` conferido e reforçado: `node_modules/`, `auth_info/`,
  `qr.png`, `.env`, `.env.*`, `*.log`, `.DS_Store`. `git ls-files`
  lista só arquivos do projeto; `auth_info/` está vazia e sem `qr.png`.
- Sem senhas/tokens no código: busca por senha/token/chave não achou
  valor real (só placeholders e `process.env.*`).
- `render.yaml` e `Dockerfile` ajustados para o Render free
  (`branch: main`, `healthCheckPath: /health`, `EXPOSE 10000`).
- `npm test` agora roda 4 suites, incluindo o novo `test/health-dry-run.js`.
- Novos arquivos: `src/health.js`, `test/health-dry-run.js`, `CHECKLIST.md`.
- Nada desnecessário para remover: `node_modules/` não está no git e
  `auth_info/` está vazia.

## Testes — 104/104 PASS (ver CHECKLIST.md e test-log.txt)

`npm test` — exit 0, em 2026-12-05 (7 suites):
- WhatsApp (`test/dry-run.js`): 13/13 — oi, teste 6h com link, preços
  (1m R$ 35, 3m R$ 90, 6m R$ 180, 12m R$ 360), Pix Nubank com a chave
  aleatória, renovação, canal, fallback, e a checagem de segurança
  "nenhuma resposta inventa usuário/senha".
- Telegram (`test/telegram-dry-run.js`): 9/9 — `/start`, `/teste`,
  `/preco`, `/pix`, `oi`, posts launch/teste/preço/pix.
- Painel (`test/panel-dry-run.js`): 5/5 — dry-run não cria nada, link
  do ChatBot, teste 6h custo 0 créditos, cliente 3 meses R$ 50 no
  painel, fallback manual com telefone e aparelho.
- Saúde (`test/health-dry-run.js`): 7/7 — `GET /health` 200 com
  `status: ok`, `GET /` 200, rota desconhecida 404.
- Pareamento (`test/pair-dry-run.js`): 30/30 — normalização em
  9 formatos, 6 telefones inválidos rejeitados com erro em pt-BR,
  `requestPairingCode` com socket mock, erros do Baileys traduzidos
  ("Connection Closed" / timeout → pt-BR), `GET /pair` (formulário
  pré-preenchido), `GET /pair?phone=` em HTML e JSON, `POST /pair`
  válido (código grande) e inválido (erro + formulário), e `POST /pair`
  sem socket pronto (erro claro).
- Reconexão (`test/reconnect-dry-run.js`, novo): 16/16 — backoff 5s,
  10s, 20s, 40s, 60s (teto) e ilimitado (100ª tentativa = 60s);
  401 = loggedOut, 408/515 não; reconecta após 408/515/sem código,
  não reconecta com a mesma sessão após 401.
- Cloud API (`test/cloudapi-dry-run.js`, novo): 25/25 — verificação
  do webhook (token certo/errado/sem token), extração de mensagens
  (statuses ignorados), payload Graph API v21.0 com Bearer, dry-run
  sem token (sem fetch), erro 401 da Meta traduzido, `handleWebhook`
  responde teste/preço com a mesma lógica do bot, rotas
  `GET/POST /webhook/whatsapp` (challenge, 403, EVENT_RECEIVED).
- Extras: `node telegram/bot.js --dry-run` e
  `node telegram/post.js <launch|teste|preco|pix> --dry-run` exibem os
  textos corretos e "Nada foi enviado". `node --check` em `index.js`,
  `src/health.js`, `test/health-dry-run.js`: OK.
- Startup real: `PORT=18099 node index.js` — `GET /health` respondeu
  `{"status":"ok","service":"vortex-bot","whatsapp":"not-connected"}`
  enquanto o Baileys tentava conectar. Saúde independente do WhatsApp.

## Deploy — Render (decisão verificada nos docs render.com)

- **Tipo exato: Web Service, plano free** (`type: web`, `plan: free`,
  `branch: main`, `healthCheckPath: /health`).
- **Background Worker NÃO é opção no free**: o plano free não existe
  para Background Worker, Private Service nem Cron Job — só Web Service
  e Static Site aceitam `plan: free`.
- Todo Web Service precisa escutar uma porta em `0.0.0.0:$PORT`
  (padrão 10000, definido pelo Render) — o `GET /health` existe para
  isso. O bot Baileys sozinho não escutava nada e o deploy falharia
  com "no open ports detected".
- **Limite do free**: o serviço dorme após 15 min sem tráfego de
  entrada; enquanto dorme, o WhatsApp desconecta. A sessão em
  `auth_info/` não persiste entre deploys no free (sem disco), então
  pode exigir novo QR após redeploy. Plano pago / VPS resolve.
- Variáveis de ambiente (só no Render, nunca no código):
  - Obrigatória: nenhuma além do que o Render já define (`PORT`, `NODE_ENV=production`).
  - Telegram (opcional, quando Miguel criar o bot): `TELEGRAM_BOT_TOKEN`,
    `TELEGRAM_CHANNEL_ID`.
  - Seven TV (opcional, pendente de descoberta): `SEVENTV_API_URL`,
    `SEVENTV_API_KEY`, `SEVENTV_API_TEST_ENDPOINT`,
    `SEVENTV_API_CUSTOMER_ENDPOINT`, `SEVENTV_API_RENEW_ENDPOINT`.
- Como criar: Render Dashboard > New > Blueprint > conecte o
  repositório `donodohappymod-sudo/vortex-play-bot`, branch `main`.
  **Não mexer nos projetos antigos do workspace "My Workspace".**
- Depois do deploy: abrir `<url-do-serviço>/health` e ver o log do
  Render, onde o QR do WhatsApp aparece para escanear.

## Push para o GitHub — código no ar; esta revisão só local

- O código já foi enviado ao GitHub (commits `e92c63e`, `738d643`,
  `1464a8b`, branch `main`) e o Render fez deploy automático e está
  live em https://vortex-play-bot.onrender.com (`/health` ok,
  WhatsApp not-connected, `/pair` verificado no ar).
- **Esta revisão (reconexão + Cloud API + fly.toml) está commitada
  só no repositório local — push NÃO executado, conforme a tarefa.**
  Para subir: `git push origin main` (com o token do GitHub) e o
  Render redeploya sozinho (Auto-Deploy On Commit).

## O que NÃO está conectado ainda

- WhatsApp: nenhum QR escaneado, nenhuma mensagem enviada a clientes reais.
- Telegram: nenhum bot criado no BotFather, nenhum token, nenhum canal.
- Painel Seven TV: nenhuma chave de API de Revenda, nenhum cliente/teste criado.
- GitHub: repositório criado e vazio, código ainda não enviado (falta o token).

## Início ao vivo do WhatsApp — NÃO completou nesta VM (limitação do ambiente)

- `npm start` com Baileys 7.0.2 tentou conectar e fechou com código 408
  (timeout), 5 tentativas, sem o evento de QR chegar. Teste direto de
  WebSocket para `wss://web.whatsapp.com/ws/chat` falhou com erro TLS
  (`wrong version number`), embora HTTPS para `web.whatsapp.com`
  responda 200 — a rede desta VM não deixa o Baileys abrir o WebSocket
  do WhatsApp. Isso é limitação do ambiente de build, não do código:
  no Render / no computador do Miguel, onde o WebSocket funciona, o
  bot deve emitir o QR normalmente e salvar `qr.png`. **Nenhum QR
  válido foi gerado aqui e nenhum foi deixado no projeto.**

## Como o Miguel conecta o WhatsApp (depois do deploy)

**Opção 1 — código de pareamento (nova, sem escanear nada):**
1. Abra https://vortex-play-bot.onrender.com/pair
   (só funciona depois que esta versão for enviada ao GitHub e o
   Render redeployar — o commit local ainda NÃO foi enviado, ver
   "Push" abaixo).
2. O telefone 61 99878-7982 já vem preenchido. Clique em **Gerar código**.
3. O código aparece grande na tela.
4. No celular do número 61 99878-7982: WhatsApp > Aparelhos conectados >
   Vincular um aparelho > Vincular com número de telefone > digite o código.
5. Pronto: o bot passa a responder. A sessão fica em `auth_info/`
   (gitignored — não compartilhar nem commitar).

**Opção 2 — QR (continua funcionando):**
1. Abrir o log do Render (ou o `qr.png` gerado onde o bot rodar).
2. No celular do número 61 99878-7982: WhatsApp > Aparelhos conectados >
   Conectar um aparelho > escanear o QR.
3. Pronto: o bot passa a responder. A sessão fica em `auth_info/`
   (gitignored — não compartilhar nem commitar).

## Próximo passo exato para o Miguel (nesta ordem)

1. Gerar o token do GitHub (classic, permissão `repo`) e passar pelo
   cofre seguro — ou autorizar o push pelo navegador.
2. Depois do push, criar o Blueprint no Render (Web Service free, branch `main`).
3. Conectar o WhatsApp pelo código em `/pair` (ou escanear o QR em `/qr`).
4. (Depois, se quiser) Criar o bot no Telegram via BotFather e
   configurar `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHANNEL_ID`.
5. (Depois) No painel Seven TV, Integrações > API de Revenda, anotar
   URL/autenticação/endpoints e configurar `SEVENTV_API_*`.

## Riscos avisados

- Baileys é biblioteca não oficial de WhatsApp Web: há risco de o
  número ser restrito pelo WhatsApp. A Cloud API oficial é o caminho
  mais seguro a longo prazo.
- Plano free do Render dorme após 15 min sem tráfego e pode exigir
  novo QR após redeploy.

## Painel admin "Los Bot" — 2026-12-05 (noite)

O Miguel pediu um painel próprio do bot, completo, com design perfeito,
tudo funcionando, chamado **Los Bot**, com login de usuário e senha só
de admin (não é painel de cliente) — e reforçou que tem que incluir o
Telegram também.

**O que foi construído (commit local, sem push):**
- `src/admin.js` — login admin (`GET/POST /admin/login`, usuário/senha
  SÓ de `ADMIN_USER`/`ADMIN_PASSWORD` via env, comparação em tempo
  constante, sessão por cookie httpOnly de 12h, logout, todas as rotas
  `/admin/*` protegidas), dashboard, testar respostas, preços,
  mensagens, logs, integrações e Telegram.
- `src/settings.js` — preços e mensagens editáveis, salvos em
  `data/settings.json` (gitignored, volume persistente no VPS),
  validados (preços R$ 1–10.000, teste 1–24h, mensagens até 2000
  caracteres, placeholders `{pixKey}` `{testLink}` `{price1}` etc.).
  `src/replies.js` e `telegram/messages.js` agora usam esses valores —
  mudar o preço no painel muda a resposta no WhatsApp e no Telegram.
- `src/telegram-send.js` — envio para canal, chat privado ou grupo
  (destino por @usuario ou ID, validado), textos prontos
  (teste/preço/Pix/lançamento), comandos `/start` `/teste` `/preco`
  `/pix` testáveis no painel, post no canal (lançamento, teste 6h,
  preços, Pix). Sem `TELEGRAM_BOT_TOKEN`: dry-run, nada é enviado.
  O token nunca é exibido no painel nem registrado em log.
- `src/logs.js` — eventos em memória (máx. 200) para `/admin/logs`.
- `.env.example` (raiz e VPS) com `ADMIN_USER`/`ADMIN_PASSWORD`;
  `deploy/vps/docker-compose.yml` com volume `./data:/app/data`
  para as configurações persistirem no VPS.
- **Testes: 148/148 PASS** (`npm test`, 8 suites; admin 44/44, com
  mock do Telegram — nada enviado de verdade). Teste ao vivo do
  servidor com `WHATSAPP_DISABLE_BAILEYS=1`: login 200, `/admin`
  sem login 302, login correto 302 + cookie, dashboard e Telegram OK.
- **Nada criado, nada pago, nenhuma mensagem enviada a cliente real.**

**O que falta do Miguel:** escolher o usuário e a senha de admin
(nenhuma senha real foi criada — ele vai definir) e, para o Telegram,
`TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHANNEL_ID` (BotFather + canal),
como variáveis de ambiente no VPS.
