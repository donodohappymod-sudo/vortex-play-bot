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

## Estrutura

```
index.js               # bot WhatsApp (Baileys) + endpoint /health
src/config.js          # preços, links, Pix (dados públicos do negócio)
src/replies.js         # lógica de respostas (testável, sem rede)
src/health.js          # GET /health, GET /, GET /qr e GET/POST /pair (Render Web Service free)
src/pairing.js         # normalização do telefone + código de pareamento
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
CHECKLIST.md           # checklist item a item (PASS/FAIL) — 2026-12-05
test-log.txt           # saída completa do npm test — 2026-12-05
render.yaml / Dockerfile
```
