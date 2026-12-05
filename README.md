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

## Deploy gratuito (recomendado: Render)

O GitHub guarda o código, mas não roda bot 24h. Para rodar:
1. Crie um repositório no GitHub e suba este projeto (`git push`).
2. No Render (render.com), New > Web Service > conecte o repositório.
   O `render.yaml` + `Dockerfile` já estão prontos (plano free).
3. Configure as variáveis de ambiente no Render (Telegram / Seven TV, se usar).
4. Depois do deploy, rode o bot localmente uma vez para escanear o QR
   (ou use o log do Render), pois a sessão do WhatsApp fica em `auth_info/`.

**Limite do plano free:** o serviço pode dormir após inatividade e
pode precisar re-escanear o QR após redeploy. Plano pago / VPS resolve.

## Estrutura

```
index.js               # bot WhatsApp (Baileys)
src/config.js          # preços, links, Pix (dados públicos do negócio)
src/replies.js         # lógica de respostas (testável, sem rede)
telegram/bot.js        # bot Telegram (API oficial, polling)
telegram/messages.js   # textos dos posts do canal
telegram/post.js       # CLI para postar no canal
panel/client.js        # Seven TV: link de teste + API Revenda (dry-run)
panel/README.md        # o que falta descobrir na API de Revenda
test/dry-run.js        # teste WhatsApp
test/telegram-dry-run.js
test/panel-dry-run.js
render.yaml / Dockerfile
```
