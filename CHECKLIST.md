# CHECKLIST — Vortex Play TV Bot — 2026-12-05

Verificação feita nesta data, no projeto `~/workspace/vortex-bot/`.
`npm test` = 8 suites. Nenhum cliente/teste real criado, nenhuma mensagem
enviada a clientes reais, nada pago, nenhum token/senha no código.

## 1. Organização do projeto — PASS

- [x] `git ls-files`: só arquivos do projeto; `node_modules/` e `auth_info/` fora do git
- [x] `.gitignore`: `node_modules/`, `auth_info/`, `qr.png`, `.env`, `.env.*`, `*.log`, `.DS_Store`
- [x] `auth_info/` vazia, sem `qr.png` no projeto (nenhum QR válido gerado aqui)
- [x] Sem senhas/tokens no código: busca por senha/token/chave não achou valor real
      (só placeholders `...` e referências a `process.env.*`)
- [x] Branch renomeada `master` → `main`; remote `origin` =
      `https://github.com/donodohappymod-sudo/vortex-play-bot.git`
- [x] README e REPORT atualizados com Render, saúde, push e pendências

## 2. WhatsApp — lógica de respostas (`npm test` → test/dry-run.js) — 13/13 PASS

- [x] `oi` → contém "Vortex Play TV"
- [x] `Olá, bom dia` → contém "teste grátis"
- [x] `teste iptv` → contém link do teste 6h
- [x] `TESTE` → contém "TV Box"
- [x] `preço` → contém "R$ 35"
- [x] `quanto custa o plano?` → contém "R$ 90"
- [x] `pix` → contém chave aleatória Nubank `23601c3f-01ba-4c26-a398-3248df712d4b`
- [x] `quero pagar` → contém "comprovante"
- [x] `renovar` → contém "R$ 35"
- [x] `renovação` → contém "Pix"
- [x] `canal` → contém link do canal do WhatsApp
- [x] `qualquer outra coisa` → fallback, contém "teste grátis"
- [x] Nenhuma resposta inventa usuário/senha de teste

Tabela conferida em todas as respostas: 1m R$ 35, 3m R$ 90, 6m R$ 180, 12m R$ 360.

## 3. Telegram (`npm test` → test/telegram-dry-run.js) — 9/9 PASS

- [x] `/start` → "Vortex Play TV"
- [x] `/teste` → link do teste 6h
- [x] `/preco` → "R$ 360"
- [x] `/pix` → chave aleatória Nubank
- [x] `oi` (telegram) → "teste grátis"
- [x] Post launch → "Vortex Play TV"
- [x] Post teste → "6 horas"
- [x] Post preco → "R$ 180"
- [x] Post pix → "Nubank"
- [x] `node telegram/bot.js --dry-run` e `node telegram/post.js <launch|teste|preco|pix> --dry-run`
      exibem os textos corretos e confirmam "Nada foi enviado"
- [ ] Bot/canal Telegram NÃO criados — depende do Miguel (token BotFather + canal)

## 4. Painel Seven TV (`npm test` → test/panel-dry-run.js) — 5/5 PASS

- [x] Teste dry-run não cria nada (`status: dry-run`)
- [x] Teste usa o link do ChatBot
- [x] Teste 6h, custo 0 créditos
- [x] Cliente 3 meses custa R$ 50 no painel (custo interno, não é preço de venda)
- [x] Fallback manual inclui telefone e aparelho
- [ ] API de Revenda NÃO ativada — depende do Miguel (endpoints/chave no painel)

## 5. Endpoint de saúde / Render (`npm test` → test/health-dry-run.js) — 7/7 PASS

- [x] `GET /health` → 200, `status: ok`, `service: vortex-bot`
- [x] `GET /health` inclui status do WhatsApp (`not-connected` antes de conectar)
- [x] `GET /health` inclui `uptimeSeconds`
- [x] `GET /` → 200, texto "Vortex Play TV — bot rodando"
- [x] Rota desconhecida → 404
- [x] Startup real (`PORT=18099 node index.js`): `/health` responde
      `{"status":"ok","service":"vortex-bot","whatsapp":"not-connected"}` enquanto
      o Baileys tenta conectar — saúde independente do WhatsApp
- [x] `render.yaml`: Web Service, `plan: free`, `branch: main`, `healthCheckPath: /health`
- [x] `Dockerfile`: `EXPOSE 10000`, `CMD ["node", "index.js"]`

## 6. Conexão ao vivo do WhatsApp — NÃO TESTÁVEL AQUI (limitação do ambiente)

- [ ] `npm start` nesta VM: Baileys fecha com código 408 (timeout),
      WebSocket do WhatsApp bloqueado aqui.
      **Não é falha do código**: o mesmo fluxo deve gerar o QR no Render/PC.
- [x] CORRIGIDO nesta revisão: antes o bot parava após 5 tentativas;
      agora reconecta ilimitado (backoff 5s→60s), verificado ao vivo:
      408 → "Reconectando em 5s (tentativa 1, sem limite)" → 408 →
      "Reconectando em 10s (tentativa 2, sem limite)"
- [ ] QR do WhatsApp NÃO gerado — depende do Miguel escanear após o deploy
      (WhatsApp 61 99878-7982 > Aparelhos conectados)

## 7. Push para o GitHub — código no ar; esta revisão só local

- [x] Código enviado ao GitHub (commits e92c63e, 738d643, 1464a8b) e
      deploy live no Render em https://vortex-play-bot.onrender.com
- [ ] Push DESTA revisão NÃO feito (tarefa pediu para não fazer push):
      reconexão + Cloud API + fly.toml estão commitados só localmente.
      Comando pronto: `git push origin main` (com o token).

## 9. Reconexão ilimitada (`npm test` → test/reconnect-dry-run.js) — 16/16 PASS

- [x] Backoff: 5s, 10s, 20s, 40s, 60s (teto); 10ª e 100ª tentativas = 60s
- [x] 401 = loggedOut; 408/515/sem código não são loggedOut
- [x] Reconecta após 408, 515 e sem código; não reconecta com a mesma
      sessão após 401 (a sessão é apagada e recomeça do zero)
- [x] Boot real: 408 → retry 5s → 408 → retry 10s (não para mais)

## 10. Cloud API oficial (`npm test` → test/cloudapi-dry-run.js) — 25/25 PASS

- [x] Verificação do webhook: token certo devolve challenge; errado → null; sem token → null
- [x] Extrai 2 mensagens de texto; corpo vazio e só-statuses extraem 0
- [x] Payload Graph API v21.0 com Bearer; sem token = dry-run sem fetch
- [x] Erro 401 da Meta vira erro claro ("Invalid OAuth")
- [x] `handleWebhook` responde teste (link 6h) e preço (R$ 35) com a mesma lógica do bot
- [x] Rotas `/webhook/whatsapp`: GET challenge 200, token errado 403, POST EVENT_RECEIVED e processa as mensagens; sem Cloud API configurada, POST responde 200 sem processar
- [ ] Cloud API NÃO ativada — depende do Miguel (conta Meta Business + número registrado + token permanente)

## 11. Outra hospedagem — comparada com docs oficiais (2026-12-05)

- [x] Fly.io: sem plano grátis para contas novas; trial US$ 1/7 dias; ~US$ 2,19/mês (256MB) ou ~US$ 3,69 (512MB) em iad + volume US$ 0,15/GB; `fly.toml` pronto (sempre ligado, volume `vortex_auth`, `AUTH_DIR=/data/auth_info`)
- [x] Railway: grátis US$ 1/mês e dorme 5–10 min; Hobby US$ 5/mês sempre ligado — não escolhida (mais cara que Fly e o grátis também dorme)
- [x] Cloud API (Meta): grátis 1.000 respostas/mês, sem QR/pareamento/sessão — RECOMENDADA; `src/cloudapi.js` + `/webhook/whatsapp` prontos
- [x] `render.yaml` mantido intacto — Render continua como reserva / host do webhook
- [ ] Migração NÃO executada — depende da decisão do Miguel (Cloud API grátis ou Fly.io ~US$ 3,84/mês com cartão)

## 12. Painel admin "Los Bot" (`npm test` → test/admin-dry-run.js) — 44/44 PASS

- [x] Login só com `ADMIN_USER`/`ADMIN_PASSWORD` de env (nunca hardcode, nunca no git); sem elas, login falha e a página avisa
- [x] Senha errada não entra (e conta a falha); senha certa entra, cria cookie httpOnly e redireciona para /admin
- [x] Todas as rotas /admin/* sem login redirecionam para /admin/login; logout volta a pedir login
- [x] Dashboard: WhatsApp conectado/não, uptime, versão, preços atuais, simulações, botões /pair e /qr, atalhos Seven TV/Instagram/canal
- [x] Testar respostas: preço mostra R$ 360, mensagem livre "quanto custa?" responde preço — sem enviar nada
- [x] Preços: salvar R$ 40/100/190/370 persiste em settings.json e o bot passa a responder R$ 40; R$ 0 rejeitado; restaurado para R$ 35/90/180/360
- [x] Mensagens: override com placeholder {pixKey} funciona; reset volta ao texto padrão (comprovante)
- [x] Logs e integrações abrem; integrações mostram Seven TV
- [x] Telegram no painel: status "Sem token" (token nunca exibido), comandos /start /teste /preco /pix visíveis e testáveis (/preco → R$ 360)
- [x] Enviar Telegram sem token é simulação (dry-run, mock chamado com o destino certo); destino inválido rejeitado; post no canal sem canal configurado avisa
- [x] `src/telegram-send.js`: @usuario e -100... válidos, destino inválido rejeitado, texto pronto de preço/teste, sem token não chama a rede
- [x] Posts do Telegram agora usam os preços/horas do painel (src/settings.js), não valores fixos
- [x] Teste ao vivo do servidor (WHATSAPP_DISABLE_BAILEYS=1): login 200, /admin sem login 302, dashboard e Telegram OK
- [ ] Usuário/senha de admin NÃO definidos — depende do Miguel escolher (nenhuma senha real criada)
- [ ] Telegram NÃO conectado — depende do Miguel (TELEGRAM_BOT_TOKEN + TELEGRAM_CHANNEL_ID via env no VPS)


## Resumo

- Testes automatizados: **148/148 PASS** (13 WhatsApp + 9 Telegram + 5 painel + 7 saúde + 30 pareamento + 16 reconexão + 25 Cloud API + 44 Los Bot/admin)
- 100% do que pode ser testado sem rede externa, token ou QR: **PASS**
- Pendências (todas do Miguel): decisão Cloud API (grátis) ou Fly.io (pago) / VPS Hostinger mensal; usuário e senha de admin do Los Bot; token/canal do Telegram; API de Revenda do painel.

## 8. Pareamento por código /pair (`npm test` → test/pair-dry-run.js) — 30/30 PASS

- [x] Normalização: "61 99878-7982", "(61) 99878-7982", "5561998787982",
      "+55 61 99878-7982", "55 61 99878-7982" → "5561998787982"
- [x] Normalização sem o 9: "6198787982" → "556198787982"; "556198787982" → mesmo
- [x] Normalização outro DDD: "11 99999-8888" → "5511999998888"; com 0: "061 99878-7982" → "5561998787982"
- [x] Inválidos rejeitados com erro em pt-BR: vazio, "123", "61 9987", longo demais, só letras, DDD "01" com DDI
- [x] `requestPairingCode` com socket mock devolve `{phone: "5561998787982", code: "ABCD-1234"}`
- [x] Sem socket: "O bot ainda está iniciando..."; sem método no socket: "não suporta código"
- [x] Erro "Connection Closed" do Baileys traduzido: "O WhatsApp não está conectado no momento..."
- [x] Timeout do Baileys traduzido: "Tempo esgotado ao falar com o WhatsApp..."
- [x] `GET /pair` mostra o formulário pré-preenchido com 61 99878-7982 e o botão "Gerar código"
- [x] `GET /pair?phone=...` com `Accept: application/json` devolve `{phone, code}` (200)
- [x] `GET /pair?phone=...` em HTML mostra o código e as instruções "Vincular com número de telefone"
- [x] `POST /pair` válido mostra o código grande (fonte 48px)
- [x] `POST /pair` inválido mostra erro em pt-BR e o formulário de novo
- [x] `GET /pair?phone=` inválido com JSON devolve erro 400
- [x] `POST /pair` sem socket pronto mostra erro claro e o formulário
- [x] Validação ao vivo (sem WhatsApp): `GET /pair` serve o formulário; `GET /health` ok; `POST /pair` com socket desconectado mostra o erro traduzido em pt-BR
- [ ] Código real ainda NÃO gerado — depende do Miguel abrir `/pair` no Render depois do deploy desta versão e digitar o código no WhatsApp 61 99878-7982
