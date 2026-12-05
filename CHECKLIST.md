# CHECKLIST — Vortex Play TV Bot — 2026-12-05

Verificação feita nesta data, no projeto `~/workspace/vortex-bot/`.
`npm test` = 5 suites. Nenhum cliente/teste real criado, nenhuma mensagem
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

- [ ] `npm start` nesta VM: Baileys fecha com código 408 (timeout), 5 tentativas,
      sem evento de QR — WebSocket do WhatsApp bloqueado aqui.
      **Não é falha do código**: o mesmo fluxo deve gerar o QR no Render/PC.
- [ ] QR do WhatsApp NÃO gerado — depende do Miguel escanear após o deploy
      (WhatsApp 61 99878-7982 > Aparelhos conectados)

## 7. Push para o GitHub — PRONTO, NÃO EXECUTADO (falta token)

- [x] Remote `origin` adicionado, branch `main`, working tree com as mudanças
- [ ] Push NÃO feito: GitHub não aceita senha para git e não há token salvo.
      Falta um Personal Access Token (classic) com permissão de conteúdo.
      Comando pronto: `git push -u origin main` (com o token, ver REPORT.md).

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

## Resumo

- Testes automatizados: **64/64 PASS** (13 WhatsApp + 9 Telegram + 5 painel + 7 saúde + 30 pareamento)
- 100% do que pode ser testado sem rede externa, token ou QR: **PASS**
- Pendências (todas do Miguel): token GitHub para push, QR do WhatsApp,
  token/canal do Telegram, API de Revenda do painel.
