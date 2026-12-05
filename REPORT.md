# REPORT — Vortex Play TV Bot

Data: 2026-12-05 (revisão de organização e testes 100%)
Projeto: `~/workspace/vortex-bot/`
Repositório: https://github.com/donodohappymod-sudo/vortex-play-bot
Branch local: `main` | Remote: `origin` (adicionado, ver "Push" abaixo)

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

## Testes — 64/64 PASS (ver CHECKLIST.md e test-log.txt)

`npm test` — exit 0, em 2026-12-05:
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
- Pareamento (`test/pair-dry-run.js`, novo): 30/30 — normalização em
  9 formatos, 6 telefones inválidos rejeitados com erro em pt-BR,
  `requestPairingCode` com socket mock, erros do Baileys traduzidos
  ("Connection Closed" / timeout → pt-BR), `GET /pair` (formulário
  pré-preenchido), `GET /pair?phone=` em HTML e JSON, `POST /pair`
  válido (código grande) e inválido (erro + formulário), e `POST /pair`
  sem socket pronto (erro claro).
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

## Push para o GitHub — pronto, NÃO executado

- Estado: repo local com as mudanças desta revisão na branch `main`,
  remote `origin` já configurado. Commit 6219904 (anterior) + mudanças
  desta revisão aguardando commit.
- **Não foi feito push porque o GitHub não aceita senha para git e não
  há token salvo.** Falta um Personal Access Token do Miguel:
  GitHub > Settings > Developer settings > Personal access tokens >
  Tokens (classic) > Generate new token, com permissão `repo`
  (conteúdo do repositório), validade curta (ex.: 7 dias), e o token
  deve ser guardado no cofre seguro — nunca no chat nem no código.
- Com o token, o push é um único comando (a partir da pasta do projeto):
  ```
  git add -A && git commit -m "Organiza bot, adiciona /health e checklist 100%" && git push -u origin main
  ```
  O Git vai pedir usuário (`donodohappymod-sudo`) e senha (= o token).
  Depois disso o Render pode ser criado a partir do repositório.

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
