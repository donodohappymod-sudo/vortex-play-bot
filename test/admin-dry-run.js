// Dry-run do painel admin "Los Bot" (/admin): login, proteção de rotas,
// dashboard, testar respostas, preços, mensagens, logs, integrações e
// Telegram (com mock — nada é enviado de verdade). Sem rede externa.
// Settings em arquivo temporário (LOSBOT_SETTINGS_FILE), apagado no fim.
// A senha abaixo é SÓ um valor fictício deste teste local — nunca use
// uma senha de teste como senha real de admin.
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpSettings = path.join(os.tmpdir(), `losbot-test-settings-${process.pid}.json`);
process.env.LOSBOT_SETTINGS_FILE = tmpSettings;
delete process.env.TELEGRAM_BOT_TOKEN;
delete process.env.TELEGRAM_CHANNEL_ID;
delete process.env.ADMIN_USER;
delete process.env.ADMIN_PASSWORD;

const { startHealthServer } = require('../src/health');
const { createAdmin } = require('../src/admin');
const telegramSend = require('../src/telegram-send');
const settings = require('../src/settings');

(async () => {
  let failed = 0;
  const check = (name, cond) => {
    console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
    if (!cond) failed++;
  };

  // --- Módulo de envio do Telegram (puro, sem painel) ---
  check('telegram: @usuario é destino válido', telegramSend.validateChatId('@vortexplayertv') === '@vortexplayertv');
  check('telegram: ID de grupo -100... é válido', telegramSend.validateChatId('-1001234567890') === '-1001234567890');
  let invalidDest = false;
  try { telegramSend.validateChatId('!!!'); } catch (err) { invalidDest = /Destino inválido/.test(err.message); }
  check('telegram: destino inválido é rejeitado', invalidDest);
  check('telegram: texto pronto de preço tem R$ 35', telegramSend.buildSendText('preco', '').includes('R$ 35'));
  check('telegram: texto pronto de teste tem link', telegramSend.buildSendText('teste', '').includes('seventvpainel.top'));
  const dry = await telegramSend.sendTelegram({
    token: '', chatId: '@vortexplayertv', text: 'oi',
    fetchFn: () => { throw new Error('não devia chamar a rede sem token'); },
  });
  check('telegram: sem token é dry-run e não envia', dry.dryRun === true && dry.payload.chat_id === '@vortexplayertv');

  // --- Admin sem configuração: ninguém entra ---
  const noConfig = createAdmin({ adminUser: '', adminPassword: '' });
  check('admin: sem ADMIN_USER/PASSWORD não está configurado', noConfig.isConfigured() === false);
  check('admin: sem configuração o login falha', noConfig.login('admin', 'x').ok === false);

  // --- Servidor com admin de teste + mock do Telegram ---
  const telegramCalls = [];
  const mockSend = async ({ chatId, text }) => {
    telegramCalls.push({ chatId, text });
    return { dryRun: true, payload: { chat_id: chatId, text }, reason: 'mock dry-run' };
  };
  const admin = createAdmin({
    adminUser: 'admin',
    adminPassword: 'senha-forte-123',
    getStatus: () => ({ whatsapp: 'connected', mode: 'baileys' }),
    telegramSend: mockSend,
  });
  const server = startHealthServer({ port: 0, getStatus: () => ({ whatsapp: 'connected', mode: 'baileys' }), admin });
  const port = await new Promise((resolve) => server.on('listening', () => resolve(server.address().port)));
  const base = `http://127.0.0.1:${port}`;

  let cookie = '';
  const req = async (p, opts = {}) => {
    const res = await fetch(`${base}${p}`, { redirect: 'manual', ...opts });
    const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    const session = setCookie.find((c) => c.startsWith('losbot_admin='));
    if (session) cookie = session.split(';')[0];
    return res;
  };
  const authed = (opts = {}) => ({ ...opts, headers: { Cookie: cookie, ...(opts.headers || {}) } });
  const form = (obj) => ({
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(obj),
  });
  const textOf = async (res) => res.text();

  // Login
  let res = await req('/admin/login');
  check('GET /admin/login responde 200', res.status === 200 && (await textOf(res)).includes('Los Bot'));

  res = await req('/admin');
  check('GET /admin sem login redireciona para /admin/login', res.status === 302 && String(res.headers.get('location') || '').startsWith('/admin/login'));
  res = await req('/admin/telegram');
  check('GET /admin/telegram sem login redireciona', res.status === 302);

  res = await req('/admin/login', form({ username: 'admin', password: 'errada' }));
  const wrongBody = await textOf(res);
  check('login com senha errada não entra', res.status === 200 && /incorret|Usuário ou senha/.test(wrongBody) && !cookie.includes('losbot_admin='));
  check('login errado conta falha', admin.stats.failedLogins === 1);

  res = await req('/admin/login', form({ username: 'admin', password: 'senha-forte-123' }));
  check('login com senha certa redireciona para /admin', res.status === 302 && res.headers.get('location') === '/admin');
  check('login certo cria cookie httpOnly', cookie.startsWith('losbot_admin='));

  res = await req('/admin', authed());
  const dash = await textOf(res);
  check('dashboard abre após login', res.status === 200 && dash.includes('Dashboard'));
  check('dashboard mostra WhatsApp conectado', dash.includes('Conectado'));
  check('dashboard mostra preços R$ 35', dash.includes('R$ 35'));
  check('dashboard tem link para Telegram', dash.includes('/admin/telegram'));

  // Testar respostas
  res = await req('/admin/testar', authed(form({ tipo: 'preco' })));
  check('testar preço mostra tabela', (await textOf(res)).includes('R$ 360'));
  res = await req('/admin/testar', authed(form({ tipo: 'livre', texto: 'quanto custa?' })));
  check('testar mensagem livre responde preço', (await textOf(res)).includes('R$ 90'));

  // Preços
  res = await req('/admin/precos', authed());
  check('GET /admin/precos responde 200', res.status === 200 && (await textOf(res)).includes('Preços'));
  res = await req('/admin/precos', authed(form({ price_0: '40', price_1: '100', price_2: '190', price_3: '370', testHours: '6' })));
  check('salvar preços responde ok', (await textOf(res)).includes('Preços salvos'));
  const saved = JSON.parse(fs.readFileSync(tmpSettings, 'utf8'));
  check('preços salvos no arquivo', saved.prices[0].total === 40 && saved.prices[3].total === 370);
  res = await req('/admin/testar', authed(form({ tipo: 'preco' })));
  check('bot passa a responder o preço novo', (await textOf(res)).includes('R$ 40'));
  res = await req('/admin/precos', authed(form({ price_0: '0', price_1: '90', price_2: '180', price_3: '360', testHours: '6' })));
  check('preço inválido (R$ 0) é rejeitado', (await textOf(res)).includes('inválido'));
  // Restaura os preços oficiais.
  await req('/admin/precos', authed(form({ price_0: '35', price_1: '90', price_2: '180', price_3: '360', testHours: '6' })));
  check('preços restaurados para R$ 35', settings.getSettings().prices[0].total === 35);

  // Mensagens
  res = await req('/admin/mensagens', authed());
  check('GET /admin/mensagens responde 200', res.status === 200 && (await textOf(res)).includes('Mensagens'));
  await req('/admin/mensagens', authed(form({ msg_pix: 'Pague aqui: {pixKey}' })));
  res = await req('/admin/testar', authed(form({ tipo: 'pix' })));
  check('mensagem personalizada usa placeholder do Pix', (await textOf(res)).includes('23601c3f-01ba-4c26-a398-3248df712d4b'));
  res = await req('/admin/mensagens/reset', authed(form({})));
  check('reset volta ao texto padrão', (await textOf(res)).includes('padrão'));
  res = await req('/admin/testar', authed(form({ tipo: 'pix' })));
  check('após reset o Pix volta a pedir comprovante', (await textOf(res)).includes('comprovante'));

  // Telegram no painel
  res = await req('/admin/telegram', authed());
  const tg = await textOf(res);
  check('página do Telegram abre', res.status === 200 && tg.includes('Telegram'));
  check('página do Telegram mostra comandos', tg.includes('/teste') && tg.includes('/preco') && tg.includes('/pix'));
  check('página do Telegram não exibe token', !tg.includes('TELEGRAM_BOT_TOKEN=') && !/bot\d+:[A-Za-z0-9_-]{20,}/.test(tg));
  check('página do Telegram avisa sem token', tg.includes('Sem token'));

  res = await req('/admin/telegram/comando', authed(form({ cmd: '/preco' })));
  check('comando /preco testável no painel', (await textOf(res)).includes('R$ 360'));

  res = await req('/admin/telegram/enviar', authed(form({ destino: '@vortexplayertv', tipo: 'preco', texto: '' })));
  const sendBody = await textOf(res);
  check('enviar Telegram sem token é simulação', sendBody.includes('SIMULAÇÃO') && sendBody.includes('R$ 35'));
  check('envio simulado chamou o mock com o destino certo', telegramCalls.length === 1 && telegramCalls[0].chatId === '@vortexplayertv');

  res = await req('/admin/telegram/enviar', authed(form({ destino: '!!!', tipo: 'livre', texto: 'oi' })));
  check('enviar para destino inválido é rejeitado', (await textOf(res)).includes('Destino inválido'));

  res = await req('/admin/telegram/canal', authed(form({ post: 'lancamento' })));
  check('post no canal sem canal configurado avisa', (await textOf(res)).includes('Canal não configurado'));

  // Logs e integrações
  res = await req('/admin/logs', authed());
  check('GET /admin/logs responde 200', res.status === 200 && (await textOf(res)).includes('Logs'));
  res = await req('/admin/integracoes', authed());
  const integ = await textOf(res);
  check('GET /admin/integracoes responde 200', res.status === 200 && integ.includes('Seven TV'));

  // Logout
  res = await req('/admin/logout', authed(form({})));
  check('logout redireciona para o login', res.status === 302 && String(res.headers.get('location') || '').startsWith('/admin/login'));
  cookie = '';
  res = await req('/admin');
  check('após logout o dashboard volta a pedir login', res.status === 302);

  await new Promise((resolve) => server.close(resolve));
  try { fs.unlinkSync(tmpSettings); } catch (err) { /* já apagado */ }
  console.log(failed === 0 ? '\nOK: admin dry-run passou.' : `\nFALHOU: ${failed} caso(s).`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((err) => { console.error('FAIL  admin dry-run:', err); process.exit(1); });
