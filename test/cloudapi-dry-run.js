// Dry-run da WhatsApp Cloud API oficial (Meta): verificação do webhook,
// extração de mensagens, envio (com fetch mock — nenhuma chamada real
// à Meta) e as rotas /webhook/whatsapp do servidor de saúde.
// Nada envia mensagem de verdade.
const {
  verifyWebhook,
  extractIncomingMessages,
  buildReplyPayload,
  sendReply,
  handleWebhook,
} = require('../src/cloudapi');
const { startHealthServer } = require('../src/health');

const SAMPLE_BODY = {
  object: 'whatsapp_business_account',
  entry: [{
    id: '123',
    changes: [{
      value: {
        messaging_product: 'whatsapp',
        messages: [
          { from: '5561998787982', id: 'wamid.1', timestamp: '1700000000', type: 'text', text: { body: 'oi, quero um teste' } },
          { from: '5561998787983', id: 'wamid.2', timestamp: '1700000001', type: 'text', text: { body: 'preço' } },
        ],
        statuses: [{ id: 'wamid.0', status: 'delivered' }],
      },
      field: 'messages',
    }],
  }],
};

(async () => {
  let failed = 0;
  const check = (name, cond) => {
    console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
    if (!cond) failed++;
  };

  // 1. Verificação do webhook (GET da Meta).
  check(
    'verifyWebhook aceita token certo e devolve challenge',
    verifyWebhook({ 'hub.mode': 'subscribe', 'hub.verify_token': 'segredo', 'hub.challenge': '12345' }, 'segredo') === '12345'
  );
  check(
    'verifyWebhook recusa token errado',
    verifyWebhook({ 'hub.mode': 'subscribe', 'hub.verify_token': 'errado', 'hub.challenge': '12345' }, 'segredo') === null
  );
  check(
    'verifyWebhook recusa sem verify_token configurado',
    verifyWebhook({ 'hub.mode': 'subscribe', 'hub.verify_token': 'segredo', 'hub.challenge': '12345' }, '') === null
  );

  // 2. Extração de mensagens (statuses são ignorados).
  const incoming = extractIncomingMessages(SAMPLE_BODY);
  check('extrai 2 mensagens de texto', incoming.length === 2);
  check('primeira mensagem é o teste', incoming[0].from === '5561998787982' && incoming[0].text === 'oi, quero um teste');
  check('segunda mensagem é preço', incoming[1].text === 'preço');
  check('corpo vazio não extrai nada', extractIncomingMessages({}).length === 0);
  check('só statuses não extrai nada', extractIncomingMessages({ entry: [{ changes: [{ value: { statuses: [{ id: 'x' }] } }] }] }).length === 0);

  // 3. Payload de resposta (mesma lógica de respostas do Baileys).
  const payload = buildReplyPayload('5561998787982', 'Olá!');
  check('payload usa messaging_product whatsapp', payload.messaging_product === 'whatsapp');
  check('payload tem to e texto', payload.to === '5561998787982' && payload.text.body === 'Olá!');

  // 4. sendReply sem token = dry-run, não chama a rede.
  let fetchCalled = false;
  const dry = await sendReply({
    token: '', phoneNumberId: '', to: '5561998787982', text: 'oi',
    fetchFn: async () => { fetchCalled = true; return {}; },
  });
  check('sem token: dry-run, sem fetch', dry.dryRun === true && fetchCalled === false);

  // 5. sendReply com token (fetch mock) chama a Graph API certa.
  let calledUrl = '';
  let calledHeaders = {};
  let calledBody = '';
  const sent = await sendReply({
    token: 'TOKEN_FAKE', phoneNumberId: '12345', to: '5561998787982', text: 'oi',
    fetchFn: async (url, opts) => {
      calledUrl = url; calledHeaders = opts.headers; calledBody = opts.body;
      return { ok: true, json: async () => ({ messages: [{ id: 'wamid.9' }] }) };
    },
  });
  check('com token: chama graph.facebook.com v21.0', calledUrl === 'https://graph.facebook.com/v21.0/12345/messages');
  check('com token: usa Bearer', calledHeaders.Authorization === 'Bearer TOKEN_FAKE');
  check('com token: envia o texto', JSON.parse(calledBody).text.body === 'oi');
  check('com token: devolve messageId', sent.messageId === 'wamid.9' && sent.dryRun === false);

  const refused = await sendReply({
    token: 'TOKEN_FAKE', phoneNumberId: '12345', to: '5561998787982', text: 'oi',
    fetchFn: async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'Invalid OAuth' } }) }),
  }).catch((err) => ({ error: err.message }));
  check('resposta 401 da Meta vira erro claro', typeof refused.error === 'string' && refused.error.includes('Invalid OAuth'));

  // 6. handleWebhook: responde com a mesma lógica do bot (teste/preço).
  const sentMessages = [];
  const results = await handleWebhook(SAMPLE_BODY, {
    send: async (to, text) => { sentMessages.push({ to, text }); },
  });
  check('handleWebhook processa 2 mensagens', results.length === 2 && results.every((r) => r.replied));
  check('resposta do teste tem link do teste 6h', sentMessages[0].text.includes('6 horas'));
  check('resposta do preço tem R$ 35', sentMessages[1].text.includes('R$ 35'));

  // 7. Rotas /webhook/whatsapp no servidor de saúde.
  const server = startHealthServer({
    port: 0,
    getStatus: () => ({ whatsapp: 'cloud-api' }),
    verifyToken: 'segredo',
    onCloudWebhook: async (body) => handleWebhook(body, {
      send: async (to, text) => { sentMessages.push({ to, text }); },
    }),
  });
  const port = await new Promise((resolve) => server.on('listening', () => resolve(server.address().port)));
  const base = `http://127.0.0.1:${port}`;

  const verifyRes = await fetch(`${base}/webhook/whatsapp?hub.mode=subscribe&hub.verify_token=segredo&hub.challenge=abc123`);
  check('GET webhook com token certo devolve challenge', verifyRes.status === 200 && (await verifyRes.text()) === 'abc123');
  const verifyBadRes = await fetch(`${base}/webhook/whatsapp?hub.mode=subscribe&hub.verify_token=errado&hub.challenge=abc123`);
  check('GET webhook com token errado devolve 403', verifyBadRes.status === 403);

  const before = sentMessages.length;
  const postRes = await fetch(`${base}/webhook/whatsapp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(SAMPLE_BODY),
  });
  check('POST webhook responde EVENT_RECEIVED', postRes.status === 200 && (await postRes.text()) === 'EVENT_RECEIVED');
  check('POST webhook processou as 2 mensagens', sentMessages.length === before + 2);
  await new Promise((resolve) => server.close(resolve));

  // 8. Sem onCloudWebhook configurado, o POST só confirma recebimento.
  const server2 = startHealthServer({ port: 0, verifyToken: 'segredo' });
  const port2 = await new Promise((resolve) => server2.on('listening', () => resolve(server2.address().port)));
  const post2Res = await fetch(`http://127.0.0.1:${port2}/webhook/whatsapp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(SAMPLE_BODY),
  });
  check('POST webhook sem Cloud API configurada responde 200', post2Res.status === 200);
  await new Promise((resolve) => server2.close(resolve));

  console.log(failed === 0 ? '\nOK: cloudapi dry-run passou.' : `\nFALHOU: ${failed} caso(s).`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((err) => { console.error('FAIL  cloudapi dry-run:', err.message); process.exit(1); });
