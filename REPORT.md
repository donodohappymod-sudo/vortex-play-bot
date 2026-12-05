# REPORT — Vortex Play TV Bot

Data: 2026-12-05
Projeto: `~/workspace/vortex-bot/`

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
- **Deploy gratuito** — `render.yaml` + `Dockerfile` (Render, plano free).
  Repositório git local pronto para push; **nada foi enviado ao GitHub**
  (sem conta/credenciais).

## Verificação feita aqui

- `npm test` — dry-run WhatsApp (12 casos), Telegram e painel. Tudo passou.
  Ver log em `test-log.txt`.
- Geração de QR em imagem: verificada com `src/qr.js` — gera PNG 512×512.
- **Início ao vivo do WhatsApp NÃO completou nesta VM:** `npm start`
  com Baileys 6.7.24 e depois 7.0.2 tentou conectar e fechou com
  código 408 (timeout), 5 tentativas, sem o evento de QR chegar.
  Teste direto de WebSocket para `wss://web.whatsapp.com/ws/chat`
  falhou com erro TLS (`wrong version number`), embora HTTPS para
  `web.whatsapp.com` responda 200 — ou seja, a rede desta VM não
  deixa o Baileys abrir o WebSocket do WhatsApp. Isso é limitação
  do ambiente de build, não do código: no Render / no computador do
  Miguel, onde o WebSocket funciona, o bot deve emitir o QR
  normalmente e salvar `qr.png`. **Nenhum QR válido foi gerado aqui
  e nenhum foi deixado no projeto** (um QR de teste foi gerado e apagado).

## Como o Miguel conecta o WhatsApp

1. No computador/servidor onde o bot vai rodar: `npm install && npm start`.
2. Abrir o arquivo `qr.png` gerado na pasta do projeto.
3. No celular do número 61 99878-7982: WhatsApp > Aparelhos conectados >
   Conectar um aparelho > escanear o QR.
4. Pronto: o bot passa a responder. A sessão fica em `auth_info/`
   (gitignored — não compartilhar nem commitar).

## O que NÃO está conectado ainda

- WhatsApp: nenhum QR escaneado, nenhuma mensagem enviada a clientes reais.
- Telegram: nenhum bot criado no BotFather, nenhum token, nenhum canal.
- Painel Seven TV: nenhuma chave de API de Revenda, nenhum cliente/teste criado.
- GitHub: repositório local pronto, nada enviado.

## Próximo passo exato para o Miguel

1. Escolher onde rodar (recomendado: Render free, ver README).
2. Rodar o bot e escanear o QR com o WhatsApp 61 99878-7982.
3. (Depois, se quiser) Criar o bot no Telegram via BotFather e
   configurar `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHANNEL_ID`.
4. (Depois) No painel Seven TV, Integrações > API de Revenda, anotar
   URL/autenticação/endpoints e configurar `SEVENTV_API_*`.

## Riscos avisados

- Baileys é biblioteca não oficial de WhatsApp Web: há risco de o
  número ser restrito pelo WhatsApp. A Cloud API oficial é o caminho
  mais seguro a longo prazo.
- Plano free do Render pode dormir e exigir novo QR após redeploy.
