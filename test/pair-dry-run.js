// Dry-run do pareamento por código (/pair): testa a normalização do
// telefone, o requestPairingCode com um socket MOCK (sem WhatsApp de
// verdade) e as rotas GET/POST /pair do servidor de saúde.
// Nada aqui conecta no WhatsApp nem envia mensagem.
const { normalizePhone, requestPairingCode } = require('../src/pairing');
const { startHealthServer } = require('../src/health');

(async () => {
  let failed = 0;
  const check = (name, cond) => {
    console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
    if (!cond) failed++;
  };
  const checkThrows = (name, fn, part) => {
    try {
      fn();
      check(name, false);
    } catch (err) {
      check(name, !part || String(err.message).includes(part));
    }
  };

  // 1. Normalização — vários formatos do mesmo número.
  check('normaliza "61 99878-7982"', normalizePhone('61 99878-7982') === '5561998787982');
  check('normaliza "(61) 99878-7982"', normalizePhone('(61) 99878-7982') === '5561998787982');
  check('normaliza "5561998787982"', normalizePhone('5561998787982') === '5561998787982');
  check('normaliza "+55 61 99878-7982"', normalizePhone('+55 61 99878-7982') === '5561998787982');
  check('normaliza "55 61 99878-7982"', normalizePhone('55 61 99878-7982') === '5561998787982');
  check('normaliza sem o 9: "6198787982"', normalizePhone('6198787982') === '556198787982');
  check('normaliza com DDI e sem o 9: "556198787982"', normalizePhone('556198787982') === '556198787982');
  check('normaliza outro DDD: "11 99999-8888"', normalizePhone('11 99999-8888') === '5511999998888');
  check('normaliza com 0 na frente: "061 99878-7982"', normalizePhone('061 99878-7982') === '5561998787982');

  // 2. Telefone inválido — erro claro em pt-BR.
  checkThrows('rejeita vazio', () => normalizePhone(''), 'Informe o número');
  checkThrows('rejeita "123"', () => normalizePhone('123'), 'Número inválido');
  checkThrows('rejeita curto "61 9987"', () => normalizePhone('61 9987'), 'Número inválido');
  checkThrows('rejeita longo demais', () => normalizePhone('551199999999999'), 'Número inválido');
  checkThrows('rejeita só letras', () => normalizePhone('abc'), 'Informe o número');
  checkThrows('rejeita DDD com 0: "5501998787982"', () => normalizePhone('5501998787982'), 'DDD inválido');

  // 3. requestPairingCode com socket mock.
  const mockSock = {
    requestPairingCode: async (phone) => {
      if (phone !== '5561998787982') throw new Error('telefone errado no mock');
      return 'ABCD-1234';
    },
  };
  const result = await requestPairingCode(mockSock, '61 99878-7982');
  check('requestPairingCode devolve phone normalizado', result.phone === '5561998787982');
  check('requestPairingCode devolve o código', result.code === 'ABCD-1234');

  let sockError = '';
  try { await requestPairingCode(null, '61 99878-7982'); } catch (err) { sockError = err.message; }
  check('sem socket: erro claro', sockError.includes('ainda está iniciando'));
  let methodError = '';
  try { await requestPairingCode({}, '61 99878-7982'); } catch (err) { methodError = err.message; }
  check('sem método no socket: erro claro', methodError.includes('não suporta código'));

  const closedSock = { requestPairingCode: async () => { throw new Error('Connection Closed'); } };
  let closedError = '';
  try { await requestPairingCode(closedSock, '61 99878-7982'); } catch (err) { closedError = err.message; }
  check('socket desconectado: erro traduzido em pt-BR', closedError.includes('não está conectado no momento'));

  const timeoutSock = { requestPairingCode: async () => { throw new Error('Timed Out'); } };
  let timeoutError = '';
  try { await requestPairingCode(timeoutSock, '61 99878-7982'); } catch (err) { timeoutError = err.message; }
  check('timeout do Baileys: erro traduzido em pt-BR', timeoutError.includes('Tempo esgotado'));

  // 4. Rotas /pair no servidor de saúde (mock do Baileys).
  const server = startHealthServer({
    port: 0,
    getStatus: () => ({ whatsapp: 'not-connected' }),
    requestPairingCode: async (phone) => requestPairingCode(mockSock, phone),
  });
  const port = await new Promise((resolve) => server.on('listening', () => resolve(server.address().port)));
  const base = `http://127.0.0.1:${port}`;

  const formRes = await fetch(`${base}/pair`);
  const formHtml = await formRes.text();
  check('GET /pair mostra o formulário', formRes.status === 200 && formHtml.includes('Gerar código'));
  check('GET /pair pré-preenche 61 99878-7982', formHtml.includes('61 99878-7982'));

  const jsonRes = await fetch(`${base}/pair?phone=61%2099878-7982`, { headers: { Accept: 'application/json' } });
  const json = await jsonRes.json();
  check('GET /pair?phone JSON devolve phone e code', jsonRes.status === 200 && json.phone === '5561998787982' && json.code === 'ABCD-1234');

  const htmlRes = await fetch(`${base}/pair?phone=61%2099878-7982`);
  const htmlText = await htmlRes.text();
  check('GET /pair?phone HTML mostra o código', htmlRes.status === 200 && htmlText.includes('ABCD-1234'));
  check('GET /pair?phone HTML mostra as instruções', htmlText.includes('Vincular com número de telefone'));

  const postRes = await fetch(`${base}/pair`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'phone=%2861%29+99878-7982',
  });
  const postHtml = await postRes.text();
  check('POST /pair válido mostra o código GRANDE', postRes.status === 200 && postHtml.includes('ABCD-1234') && postHtml.includes('font-size:48px'));

  const badPostRes = await fetch(`${base}/pair`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'phone=123',
  });
  const badPostHtml = await badPostRes.text();
  check('POST /pair inválido mostra erro em pt-BR e o formulário', badPostRes.status === 200 && badPostHtml.includes('Número inválido') && badPostHtml.includes('Gerar código'));

  const badJsonRes = await fetch(`${base}/pair?phone=123`, { headers: { Accept: 'application/json' } });
  const badJson = await badJsonRes.json();
  check('GET /pair?phone inválido JSON devolve erro', badJsonRes.status === 400 && typeof badJson.error === 'string' && badJson.error.includes('Número inválido'));

  await new Promise((resolve) => server.close(resolve));

  // 5. Servidor sem socket pronto: erro claro, sem travar.
  const server2 = startHealthServer({ port: 0, requestPairingCode: null });
  const port2 = await new Promise((resolve) => server2.on('listening', () => resolve(server2.address().port)));
  const notReadyRes = await fetch(`http://127.0.0.1:${port2}/pair`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'phone=61+99878-7982',
  });
  const notReadyHtml = await notReadyRes.text();
  check('POST /pair sem socket pronto mostra erro e formulário', notReadyRes.status === 200 && notReadyHtml.includes('ainda está iniciando') && notReadyHtml.includes('Gerar código'));
  await new Promise((resolve) => server2.close(resolve));

  console.log(failed === 0 ? '\nOK: pair dry-run passou.' : `\nFALHOU: ${failed} caso(s).`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((err) => { console.error('FAIL  pair dry-run:', err.message); process.exit(1); });
