// Los Bot — painel admin próprio do bot Vortex Play TV.
// Rotas /admin/*, só com login. Usuário e senha SÓ de variáveis de
// ambiente ADMIN_USER / ADMIN_PASSWORD — nunca hardcode, nunca no git.
// Sem elas configuradas, o login mostra o aviso e não entra ninguém.
// Sessão por cookie httpOnly (token aleatório, 12h, em memória).
// Sem dependências novas: só Node (http, crypto, querystring).
const crypto = require('crypto');
const querystring = require('querystring');
const cfg = require('./config');
const settingsMod = require('./settings');
const replies = require('./replies');
const logs = require('./logs');
const telegramSend = require('./telegram-send');
const { commandReply } = require('../telegram/bot');
const { launchPost, testPost, pricesPost, pixPost } = require('../telegram/messages');

const COOKIE_NAME = 'losbot_admin';
const SESSION_MS = 12 * 60 * 60 * 1000;
const PANEL_URL = 'https://seventvpainel.top';
const VERSION = (() => {
  try { return require('../package.json').version || '1.0.0'; } catch (err) { return '1.0.0'; }
})();

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function hash(value) {
  return crypto.createHash('sha256').update(String(value)).digest();
}

function safeEqual(a, b) {
  const ha = hash(a);
  const hb = hash(b);
  return crypto.timingSafeEqual(ha, hb);
}

function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function readForm(req, limit = 50000) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > limit) req.destroy(new Error('Formulário muito grande.'));
    });
    req.on('end', () => resolve(querystring.parse(body)));
    req.on('error', reject);
  });
}

function fmtUptime(seconds) {
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}min`;
  if (m > 0) return `${m}min ${s % 60}s`;
  return `${s}s`;
}

function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  } catch (err) {
    return String(iso);
  }
}

const CSS = `
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;background:#0f0b1e;color:#f3f0ff;min-height:100vh}
a{color:#c4b5fd}.wrap{max-width:1024px;margin:0 auto;padding:20px 16px 48px}
header{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:20px}
.logo{width:52px;height:52px;border-radius:14px;background:linear-gradient(135deg,#7c3aed,#db2777);display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:800}
h1{font-size:26px;margin:0}h1 small{display:block;font-size:13px;color:#a99fd0;font-weight:400;margin-top:2px}
nav{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 20px}
nav a,nav button{padding:9px 14px;border-radius:999px;background:#1e1533;color:#e9e4ff;text-decoration:none;border:1px solid #3b2a63;font-size:14px;cursor:pointer;font-family:inherit}
nav a.active{background:#7c3aed;border-color:#7c3aed;color:#fff}
nav form{display:inline}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:20px}
.card{background:#1a1230;border:1px solid #3b2a63;border-radius:16px;padding:16px}
.card h2{font-size:13px;color:#a99fd0;margin:0 0 6px;text-transform:uppercase;letter-spacing:.05em}
.card .big{font-size:22px;font-weight:700}
.card p{margin:6px 0 0;color:#cfc6f2;font-size:14px;line-height:1.5}
.ok{color:#4ade80}.bad{color:#f87171}.warn{color:#fbbf24}
.btn{display:inline-block;padding:11px 18px;border-radius:10px;background:#7c3aed;color:#fff;text-decoration:none;border:0;font-size:15px;cursor:pointer;font-family:inherit}
.btn.ghost{background:#2a1e4d}.btn.danger{background:#991b1b}
.btnrow{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}
label{display:block;font-size:14px;margin:14px 0 5px;color:#cfc6f2}
input[type=text],input[type=password],input[type=number],select,textarea{width:100%;padding:11px 12px;border-radius:10px;border:1px solid #3b2a63;background:#241a45;color:#fff;font-size:15px;font-family:inherit}
textarea{min-height:110px;resize:vertical}
.hint{font-size:13px;color:#a99fd0;margin-top:4px}
.msg{padding:12px 14px;border-radius:10px;margin:0 0 16px;font-size:14px}
.msg.ok{background:#14532d;color:#bbf7d0}.msg.err{background:#7f1d1d;color:#fecaca}
pre{white-space:pre-wrap;word-break:break-word;background:#0b0716;border:1px solid #3b2a63;border-radius:12px;padding:14px;font-size:14px;line-height:1.55;margin:12px 0 0}
table{width:100%;border-collapse:collapse;font-size:14px}td,th{padding:9px 8px;border-bottom:1px solid #3b2a63;text-align:left;vertical-align:top}
.login{max-width:420px;margin:60px auto 0}.login .card{padding:28px}
footer{margin-top:32px;color:#8b80b8;font-size:13px;text-align:center}
`;

function layout({ title, active, user, body }) {
  const nav = user ? `<nav>
    <a href="/admin" class="${active === 'dashboard' ? 'active' : ''}">Dashboard</a>
    <a href="/admin/testar" class="${active === 'testar' ? 'active' : ''}">Testar respostas</a>
    <a href="/admin/telegram" class="${active === 'telegram' ? 'active' : ''}">Telegram</a>
    <a href="/admin/precos" class="${active === 'precos' ? 'active' : ''}">Preços</a>
    <a href="/admin/mensagens" class="${active === 'mensagens' ? 'active' : ''}">Mensagens</a>
    <a href="/admin/logs" class="${active === 'logs' ? 'active' : ''}">Logs</a>
    <a href="/admin/integracoes" class="${active === 'integracoes' ? 'active' : ''}">Integrações</a>
    <form method="POST" action="/admin/logout"><button type="submit">Sair (${escapeHtml(user)})</button></form>
  </nav>` : '';
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)} — Los Bot</title><style>${CSS}</style></head><body><div class="wrap">
<header><div class="logo">L</div><h1>Los Bot<small>Vortex Play TV • Painel do administrador</small></h1></header>
${nav}${body}<footer>Los Bot v${escapeHtml(VERSION)} • Vortex Play TV • Só admin — não é painel de cliente</footer>
</div></body></html>`;
}

function loginPage({ error = '', configured = true } = {}) {
  const body = `<div class="login"><div class="card">
<h2 style="margin-top:0">Entrar no Los Bot</h2>
${error ? `<p class="msg err">${escapeHtml(error)}</p>` : ''}
${configured ? '' : `<p class="msg err">Login de admin ainda não configurado. Defina <strong>ADMIN_USER</strong> e <strong>ADMIN_PASSWORD</strong> nas variáveis de ambiente do servidor (VPS ou Render) e reinicie o bot.</p>`}
<form method="POST" action="/admin/login">
<label for="username">Usuário</label><input id="username" name="username" type="text" autocomplete="username" required>
<label for="password">Senha</label><input id="password" name="password" type="password" autocomplete="current-password" required>
<div class="btnrow"><button class="btn" type="submit">Entrar</button></div>
</form><p class="hint">Só o administrador entra aqui. Não compartilhe este usuário e senha.</p>
</div></div>`;
  return layout({ title: 'Entrar', active: '', user: '', body });
}

function createAdmin(options = {}) {
  const adminUser = options.adminUser !== undefined ? options.adminUser : process.env.ADMIN_USER;
  const adminPassword = options.adminPassword !== undefined ? options.adminPassword : process.env.ADMIN_PASSWORD;
  // Store de configurações: por padrão o singleton do módulo (que lê
  // data/settings.json / LOSBOT_SETTINGS_FILE); nos testes pode-se passar
  // um store criado por createSettingsStore (com load/save/reset).
  const settingsStore = options.settingsStore && typeof options.settingsStore.load === 'function'
    ? options.settingsStore
    : {
        load: () => settingsMod.getSettings(),
        save: (input) => settingsMod.saveSettings(input),
        reset: () => settingsMod.resetSettings(),
      };
  const getStatus = typeof options.getStatus === 'function' ? options.getStatus : () => ({ whatsapp: 'not-connected' });
  // Envio do Telegram: por padrão usa a API oficial com o token do env;
  // nos testes, passa-se um mock em options.telegramSend.
  const doTelegramSend = typeof options.telegramSend === 'function'
    ? options.telegramSend
    : (args) => telegramSend.sendTelegram({ token: process.env.TELEGRAM_BOT_TOKEN, ...args });
  const configured = Boolean(adminUser && adminPassword);
  const sessions = new Map();
  const stats = {
    startedAt: new Date().toISOString(),
    simulations: 0,
    byType: {},
    logins: 0,
    failedLogins: 0,
    priceChanges: 0,
    messageChanges: 0,
    telegramSends: 0,
    telegramDryRuns: 0,
  };

  function login(username, password) {
    if (!configured) return { ok: false, error: 'Login de admin não configurado no servidor.' };
    if (!username || !password || !safeEqual(username, adminUser) || !safeEqual(password, adminPassword)) {
      stats.failedLogins += 1;
      logs.warn(`Los Bot: tentativa de login falhou (usuário "${String(username || '').slice(0, 40)}").`);
      return { ok: false, error: 'Usuário ou senha incorretos.' };
    }
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { user: String(username), expiresAt: Date.now() + SESSION_MS });
    stats.logins += 1;
    logs.info(`Los Bot: admin "${String(username)}" entrou.`);
    return { ok: true, token };
  }

  function verifyToken(token) {
    if (!token) return null;
    const session = sessions.get(token);
    if (!session) return null;
    if (session.expiresAt < Date.now()) { sessions.delete(token); return null; }
    return session.user;
  }

  function logout(token) {
    if (token) sessions.delete(token);
  }

  function sendHtml(res, status, html) {
    res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  }

  function redirect(res, location, cookie) {
    const headers = { Location: location };
    if (cookie) headers['Set-Cookie'] = cookie;
    res.writeHead(302, headers);
    res.end();
  }

  function setSessionCookie(res, token) {
    return `${COOKIE_NAME}=${token}; HttpOnly; Path=/admin; SameSite=Lax; Max-Age=${SESSION_MS / 1000}`;
  }

  function clearSessionCookie() {
    return `${COOKIE_NAME}=; HttpOnly; Path=/admin; SameSite=Lax; Max-Age=0`;
  }

  function requireAuth(req, res, url) {
    const user = verifyToken(parseCookies(req.headers.cookie)[COOKIE_NAME]);
    if (!user) {
      redirect(res, `/admin/login?next=${encodeURIComponent(url.pathname)}`);
      return null;
    }
    return user;
  }

  // ---- Páginas ----
  function dashboardPage(user) {
    const status = getStatus() || {};
    const wa = String(status.whatsapp || 'not-connected');
    const waLabel = wa === 'connected' ? 'Conectado' : wa === 'cloud-api' ? 'Cloud API (Meta)' : 'Não conectado';
    const waClass = wa === 'connected' || wa === 'cloud-api' ? 'ok' : 'bad';
    const telegramOn = Boolean(process.env.TELEGRAM_BOT_TOKEN);
    const cloudOn = Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
    const s = settingsStore.load();
    const priceList = s.prices.map((p) => `${p.label} R$ ${p.total}`).join(' • ');
    const body = `
<div class="cards">
  <div class="card"><h2>WhatsApp</h2><div class="big ${waClass}">${escapeHtml(waLabel)}</div><p>Número: ${escapeHtml(cfg.whatsappDisplay)}<br>Modo: ${escapeHtml(String(status.mode || 'baileys'))}</p></div>
  <div class="card"><h2>Serviço</h2><div class="big ok">No ar</div><p>Uptime: ${escapeHtml(fmtUptime(process.uptime()))}<br>Versão: Los Bot v${escapeHtml(VERSION)}</p></div>
  <div class="card"><h2>Preços atuais</h2><div class="big" style="font-size:17px;line-height:1.5">${escapeHtml(priceList)}</div><p>Teste grátis: ${escapeHtml(String(s.testHours))}h</p></div>
  <div class="card"><h2>Simulações</h2><div class="big">${stats.simulations}</div><p>Testes de resposta feitos aqui no painel (não são clientes reais). Logins: ${stats.logins} • Falhas: ${stats.failedLogins}</p></div>
</div>
<div class="card"><h2>Conectar o WhatsApp</h2>
<p>${wa === 'connected' ? 'O bot já está conectado e respondendo clientes.' : 'O bot ainda não está conectado. Gere o código ou escaneie o QR com o WhatsApp ' + escapeHtml(cfg.whatsappDisplay) + '.'}</p>
<div class="btnrow"><a class="btn" href="/pair">Gerar código de pareamento</a><a class="btn ghost" href="/qr">Ver QR</a><a class="btn ghost" href="/admin/testar">Testar respostas</a></div>
</div>
<div class="card" style="margin-top:12px"><h2>Atalhos</h2>
<div class="btnrow"><a class="btn ghost" href="${PANEL_URL}" target="_blank" rel="noopener">Painel Seven TV</a><a class="btn ghost" href="https://www.instagram.com/vortexplayertv" target="_blank" rel="noopener">Instagram @vortexplayertv</a><a class="btn ghost" href="${escapeHtml(cfg.channel)}" target="_blank" rel="noopener">Canal do WhatsApp</a><a class="btn ghost" href="/admin/integracoes">Integrações</a></div>
<p>Telegram: ${telegramOn ? '<span class="ok">configurado</span>' : '<span class="warn">token não configurado</span>'} • Cloud API: ${cloudOn ? '<span class="ok">configurada</span>' : '<span class="warn">não configurada</span>'}</p>
</div>`;
    return layout({ title: 'Dashboard', active: 'dashboard', user, body });
  }

  function testPage(user, result) {
    const body = `
<div class="card"><h2 style="margin-top:0">Testar respostas do bot</h2>
<p>Simula exatamente o que o bot responderia a um cliente — sem enviar nada para ninguém. Use para conferir preços, Pix, teste e renovação depois de qualquer mudança.</p>
<form method="POST" action="/admin/testar">
<label for="tipo">O que testar</label>
<select id="tipo" name="tipo">
<option value="saudacao">Saudação (oi)</option>
<option value="teste">Teste grátis</option>
<option value="preco">Preços</option>
<option value="pix">Pix / pagamento</option>
<option value="renovacao">Renovação</option>
<option value="livre">Mensagem livre (digite abaixo)</option>
</select>
<label for="texto">Mensagem livre (só para o tipo “Mensagem livre”)</label>
<input id="texto" name="texto" type="text" placeholder="Ex.: quanto custa o plano de 3 meses?">
<div class="btnrow"><button class="btn" type="submit">Ver resposta</button></div>
</form>
${result ? `<h2>Resposta do bot</h2><pre>${escapeHtml(result)}</pre>` : ''}
</div>`;
    return layout({ title: 'Testar respostas', active: 'testar', user, body });
  }

  function pricesPage(user, { ok = '', error = '' } = {}) {
    const s = settingsStore.load();
    const rows = s.prices.map((p, i) => `
<label for="price_${i}">${escapeHtml(p.label)} (R$)</label>
<input id="price_${i}" name="price_${i}" type="number" min="1" max="10000" step="1" value="${escapeHtml(String(p.total))}" required>`).join('');
    const body = `
<div class="card"><h2 style="margin-top:0">Preços e teste grátis</h2>
${ok ? `<p class="msg ok">${escapeHtml(ok)}</p>` : ''}
${error ? `<p class="msg err">${escapeHtml(error)}</p>` : ''}
<p>Estes são os preços que o bot responde no WhatsApp e no Telegram. O preço de custo no painel Seven TV não muda aqui — só o preço de venda da Vortex Play TV.</p>
<form method="POST" action="/admin/precos">${rows}
<label for="testHours">Horas do teste grátis</label>
<input id="testHours" name="testHours" type="number" min="1" max="24" step="1" value="${escapeHtml(String(s.testHours))}" required>
<p class="hint">Entre 1 e 24 horas. Hoje: ${escapeHtml(String(s.testHours))}h.</p>
<div class="btnrow"><button class="btn" type="submit">Salvar preços</button><a class="btn ghost" href="/admin/testar">Testar depois de salvar</a></div>
</form></div>`;
    return layout({ title: 'Preços', active: 'precos', user, body });
  }

  const MESSAGE_LABELS = {
    greeting: 'Saudação (oi)',
    test: 'Teste grátis',
    price: 'Tabela de preços',
    pix: 'Pix / pagamento',
    renew: 'Renovação',
    fallback: 'Resposta padrão (quando o bot não entende)',
  };

  function messagesPage(user, { ok = '', error = '' } = {}) {
    const s = settingsStore.load();
    const fields = settingsMod.MESSAGE_KEYS.map((key) => `
<label for="msg_${key}">${escapeHtml(MESSAGE_LABELS[key])}</label>
<textarea id="msg_${key}" name="msg_${key}" placeholder="Vazio = usar o texto padrão do bot">${escapeHtml(s.messages[key] || '')}</textarea>`).join('');
    const body = `
<div class="card"><h2 style="margin-top:0">Mensagens do bot</h2>
${ok ? `<p class="msg ok">${escapeHtml(ok)}</p>` : ''}
${error ? `<p class="msg err">${escapeHtml(error)}</p>` : ''}
<p>Deixe um campo <strong>vazio</strong> para usar o texto padrão do bot. Placeholders que você pode usar: <code>{pixKey}</code> <code>{pixBank}</code> <code>{testLink}</code> <code>{testHours}</code> <code>{price1}</code> <code>{price3}</code> <code>{price6}</code> <code>{price12}</code> <code>{channel}</code> <code>{instagram}</code>.</p>
<form method="POST" action="/admin/mensagens">${fields}
<div class="btnrow"><button class="btn" type="submit">Salvar mensagens</button></div>
</form>
<form method="POST" action="/admin/mensagens/reset" style="margin-top:12px"><button class="btn danger" type="submit">Voltar todas para o texto padrão</button></form>
</div>`;
    return layout({ title: 'Mensagens', active: 'mensagens', user, body });
  }

  const TELEGRAM_COMMANDS = [
    { cmd: '/start', desc: 'Saudação + oferece o teste grátis' },
    { cmd: '/teste', desc: 'Teste grátis de 6h com o link do Seven TV' },
    { cmd: '/preco', desc: 'Tabela de preços (1, 3, 6 e 12 meses)' },
    { cmd: '/pix', desc: 'Pix Nubank + comprovante' },
  ];

  function telegramPage(user, { ok = '', error = '', preview = '', comando = '' } = {}) {
    const st = telegramSend.telegramStatus();
    const cmdRows = TELEGRAM_COMMANDS.map((c) => `<tr><td><code>${escapeHtml(c.cmd)}</code></td><td>${escapeHtml(c.desc)}</td><td><form method="POST" action="/admin/telegram/comando"><input type="hidden" name="cmd" value="${escapeHtml(c.cmd)}"><button class="btn ghost" type="submit">Testar</button></form></td></tr>`).join('');
    const body = `
<div class="cards">
  <div class="card"><h2>Bot do Telegram</h2><div class="big">${st.tokenConfigured ? '<span class="ok">Token configurado</span>' : '<span class="warn">Sem token</span>'}</div><p>${st.tokenConfigured ? 'Pronto para enviar mensagens.' : 'O token nunca aparece aqui. O Miguel vai fornecer TELEGRAM_BOT_TOKEN depois, como variável de ambiente no VPS.'}</p></div>
  <div class="card"><h2>Canal</h2><div class="big" style="font-size:17px">${st.channelId ? escapeHtml(st.channelId) : 'Não configurado'}</div><p>TELEGRAM_CHANNEL_ID. Envios: ${stats.telegramSends} • Simulações (dry-run): ${stats.telegramDryRuns}</p></div>
</div>
${ok ? `<p class="msg ok">${escapeHtml(ok)}</p>` : ''}
${error ? `<p class="msg err">${escapeHtml(error)}</p>` : ''}
<div class="card"><h2 style="margin-top:0">Comandos do bot</h2>
<p>Os mesmos comandos que os clientes usam no Telegram. “Testar” mostra a resposta, sem enviar nada.</p>
<table><thead><tr><th>Comando</th><th>O que faz</th><th></th></tr></thead><tbody>${cmdRows}</tbody></table>
${comando ? `<h2>Resposta do comando</h2><pre>${escapeHtml(comando)}</pre>` : ''}
</div>
<div class="card" style="margin-top:12px"><h2 style="margin-top:0">Enviar mensagem</h2>
<p>Para um canal, um chat privado ou um grupo — informe o destino. Sem token configurado, é só uma simulação (dry-run): nada é enviado.</p>
<form method="POST" action="/admin/telegram/enviar">
<label for="destino">Destino</label>
<input id="destino" name="destino" type="text" placeholder="@usuario, ID do chat ou ID do grupo (-100...)" required>
<label for="tipo">Mensagem</label>
<select id="tipo" name="tipo">
<option value="teste">Teste grátis (texto pronto)</option>
<option value="preco">Tabela de preços (texto pronto)</option>
<option value="pix">Pix / pagamento (texto pronto)</option>
<option value="livre">Mensagem livre (digite abaixo)</option>
</select>
<label for="texto">Mensagem livre (só para “Mensagem livre”)</label>
<textarea id="texto" name="texto" placeholder="Digite a mensagem..."></textarea>
<div class="btnrow"><button class="btn" type="submit">Enviar / simular</button></div>
</form>
${preview ? `<h2>Resultado</h2><pre>${escapeHtml(preview)}</pre>` : ''}
</div>
<div class="card" style="margin-top:12px"><h2 style="margin-top:0">Postar no canal</h2>
<p>Usa o canal configurado em TELEGRAM_CHANNEL_ID. Sem token ou sem canal, é só uma simulação com o texto do post.</p>
<form method="POST" action="/admin/telegram/canal">
<label for="post">Post</label>
<select id="post" name="post">
<option value="lancamento">Lançamento — Vortex Play TV chegou</option>
<option value="teste">Teste grátis 6h</option>
<option value="preco">Tabela de preços</option>
<option value="pix">Pagamento — Pix</option>
</select>
<div class="btnrow"><button class="btn" type="submit">Postar no canal / simular</button></div>
</form></div>`;
    return layout({ title: 'Telegram', active: 'telegram', user, body });
  }

  function logsPage(user) {
    const entries = logs.recent(100);
    const rows = entries.length === 0
      ? '<tr><td colspan="3">Nenhum evento registrado desde que o bot subiu.</td></tr>'
      : entries.map((e) => `<tr><td>${escapeHtml(fmtDate(e.at))}</td><td>${escapeHtml(e.level)}</td><td>${escapeHtml(e.message)}</td></tr>`).join('');
    const body = `
<div class="card"><h2 style="margin-top:0">Logs recentes</h2>
<p>Eventos desde que este processo subiu (máx. 200). No VPS, os logs completos estão em <code>docker compose logs -f</code>; no Render, na aba Logs do serviço.</p>
<table><thead><tr><th>Quando</th><th>Nível</th><th>Evento</th></tr></thead><tbody>${rows}</tbody></table>
</div>`;
    return layout({ title: 'Logs', active: 'logs', user, body });
  }

  function integrationsPage(user) {
    const telegramOn = Boolean(process.env.TELEGRAM_BOT_TOKEN);
    const channelSet = Boolean(process.env.TELEGRAM_CHANNEL_ID);
    const cloudOn = Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
    const sevenApi = Boolean(process.env.SEVENTV_API_KEY);
    const status = getStatus() || {};
    const body = `
<div class="cards">
  <div class="card"><h2>WhatsApp (Baileys)</h2><div class="big">${escapeHtml(String(status.whatsapp || 'not-connected') === 'connected' ? 'Conectado' : 'Não conectado')}</div><p>Número ${escapeHtml(cfg.whatsappDisplay)}. Conectar em <a href="/pair">/pair</a> ou <a href="/qr">/qr</a>.</p></div>
  <div class="card"><h2>WhatsApp Cloud API (Meta)</h2><div class="big">${cloudOn ? '<span class="ok">Configurada</span>' : '<span class="warn">Não configurada</span>'}</div><p>Webhook: <code>/webhook/whatsapp</code>. ${cloudOn ? 'Ativa quando WHATSAPP_DISABLE_BAILEYS=1.' : 'Defina WHATSAPP_TOKEN e WHATSAPP_PHONE_NUMBER_ID para usar.'}</p></div>
  <div class="card"><h2>Telegram</h2><div class="big">${telegramOn ? '<span class="ok">Token configurado</span>' : '<span class="warn">Sem token</span>'}</div><p>Canal: ${channelSet ? escapeHtml(String(process.env.TELEGRAM_CHANNEL_ID)) : 'não configurado'}. Enviar e postar pelo painel em <a href="/admin/telegram">Telegram</a>. Bot e canal ainda dependem do Miguel (BotFather).</p></div>
  <div class="card"><h2>Painel Seven TV</h2><div class="big"><span class="ok">Link de teste ativo</span></div><p>Teste 6h: <a href="${escapeHtml(cfg.testLink)}" target="_blank" rel="noopener">abrir link do teste</a><br>API de Revenda: ${sevenApi ? 'chave configurada' : 'dry-run (sem chave)'} — ver panel/README.md.</p></div>
</div>
<div class="card"><h2>Atalhos</h2><div class="btnrow">
<a class="btn" href="${PANEL_URL}" target="_blank" rel="noopener">Abrir painel Seven TV</a>
<a class="btn ghost" href="${escapeHtml(cfg.testLink)}" target="_blank" rel="noopener">Link do teste 6h</a>
<a class="btn ghost" href="${escapeHtml(cfg.channel)}" target="_blank" rel="noopener">Canal do WhatsApp</a>
</div><p>Nada aqui cria cliente ou teste de verdade no painel — para criar, use o painel Seven TV.</p></div>`;
    return layout({ title: 'Integrações', active: 'integracoes', user, body });
  }

  // ---- Roteador ----
  async function handle(req, res, url) {
    const pathname = url.pathname;
    if (!pathname.startsWith('/admin')) return false;

    // Login (público).
    if (pathname === '/admin/login') {
      if (req.method === 'GET') {
        const user = verifyToken(parseCookies(req.headers.cookie)[COOKIE_NAME]);
        if (user) { redirect(res, '/admin'); return true; }
        sendHtml(res, 200, loginPage({ configured, error: url.searchParams.get('erro') ? 'Usuário ou senha incorretos.' : '' }));
        return true;
      }
      if (req.method === 'POST') {
        const form = await readForm(req);
        const result = login(form.username, form.password);
        if (!result.ok) {
          sendHtml(res, 200, loginPage({ configured, error: result.error }));
          return true;
        }
        redirect(res, '/admin', setSessionCookie(res, result.token));
        return true;
      }
      res.writeHead(405, { 'Content-Type': 'text/plain' });
      res.end('method not allowed\n');
      return true;
    }

    // Logout.
    if (pathname === '/admin/logout') {
      if (req.method === 'POST') {
        logout(parseCookies(req.headers.cookie)[COOKIE_NAME]);
        redirect(res, '/admin/login', clearSessionCookie());
        return true;
      }
      redirect(res, '/admin');
      return true;
    }

    // Todo o resto exige login.
    const user = requireAuth(req, res, url);
    if (!user) return true;

    if (pathname === '/admin' || pathname === '/admin/') {
      if (req.method !== 'GET') { res.writeHead(405); res.end(); return true; }
      sendHtml(res, 200, dashboardPage(user));
      return true;
    }

    if (pathname === '/admin/testar') {
      if (req.method === 'GET') { sendHtml(res, 200, testPage(user, '')); return true; }
      if (req.method === 'POST') {
        const form = await readForm(req);
        const tipo = String(form.tipo || 'saudacao');
        let result = '';
        if (tipo === 'teste') result = replies.testReply();
        else if (tipo === 'preco') result = replies.priceTable();
        else if (tipo === 'pix') result = replies.pixReply();
        else if (tipo === 'renovacao') result = replies.renewReply();
        else if (tipo === 'livre') result = replies.getReply(form.texto || '') || '(sem resposta — mensagem vazia)';
        else result = replies.greetingReply();
        stats.simulations += 1;
        stats.byType[tipo] = (stats.byType[tipo] || 0) + 1;
        logs.info(`Los Bot: simulação de resposta (${tipo}) feita pelo admin.`);
        sendHtml(res, 200, testPage(user, result));
        return true;
      }
      res.writeHead(405); res.end(); return true;
    }

    if (pathname === '/admin/precos') {
      if (req.method === 'GET') { sendHtml(res, 200, pricesPage(user)); return true; }
      if (req.method === 'POST') {
        const form = await readForm(req);
        try {
          const current = settingsStore.load();
          const prices = current.prices.map((p, i) => ({ label: p.label, total: Number(form[`price_${i}`]) }));
          const next = settingsStore.save({ prices, testHours: Number(form.testHours), messages: current.messages });
          stats.priceChanges += 1;
          logs.info(`Los Bot: preços alterados pelo admin (${next.prices.map((p) => `${p.label} R$ ${p.total}`).join(', ')}; teste ${next.testHours}h).`);
          sendHtml(res, 200, pricesPage(user, { ok: 'Preços salvos. Confira em “Testar respostas”.' }));
        } catch (err) {
          sendHtml(res, 200, pricesPage(user, { error: err.message }));
        }
        return true;
      }
      res.writeHead(405); res.end(); return true;
    }

    if (pathname === '/admin/mensagens') {
      if (req.method === 'GET') { sendHtml(res, 200, messagesPage(user)); return true; }
      if (req.method === 'POST') {
        const form = await readForm(req);
        try {
          const current = settingsStore.load();
          const messages = {};
          for (const key of settingsMod.MESSAGE_KEYS) messages[key] = form[`msg_${key}`] || '';
          const next = settingsStore.save({ prices: current.prices, testHours: current.testHours, messages });
          stats.messageChanges += 1;
          logs.info('Los Bot: mensagens do bot alteradas pelo admin.');
          sendHtml(res, 200, messagesPage(user, { ok: 'Mensagens salvas. Confira em “Testar respostas”.' }));
        } catch (err) {
          sendHtml(res, 200, messagesPage(user, { error: err.message }));
        }
        return true;
      }
      res.writeHead(405); res.end(); return true;
    }

    if (pathname === '/admin/mensagens/reset') {
      if (req.method === 'POST') {
        settingsStore.reset();
        stats.messageChanges += 1;
        logs.info('Los Bot: mensagens voltaram ao texto padrão.');
        sendHtml(res, 200, messagesPage(user, { ok: 'Mensagens voltaram ao texto padrão.' }));
        return true;
      }
      redirect(res, '/admin/mensagens');
      return true;
    }

    if (pathname === '/admin/telegram') {
      if (req.method !== 'GET') { res.writeHead(405); res.end(); return true; }
      sendHtml(res, 200, telegramPage(user));
      return true;
    }

    if (pathname === '/admin/telegram/comando') {
      if (req.method === 'POST') {
        const form = await readForm(req);
        const cmd = String(form.cmd || '/start');
        const reply = commandReply(cmd) || '(sem resposta)';
        logs.info(`Los Bot: comando do Telegram testado no painel (${cmd}).`);
        sendHtml(res, 200, telegramPage(user, { comando: reply }));
        return true;
      }
      redirect(res, '/admin/telegram');
      return true;
    }

    if (pathname === '/admin/telegram/enviar') {
      if (req.method === 'POST') {
        const form = await readForm(req);
        try {
          const text = telegramSend.buildSendText(String(form.tipo || 'livre'), form.texto);
          const dest = telegramSend.validateChatId(form.destino);
          const result = await doTelegramSend({ chatId: dest, text });
          if (result.dryRun) {
            stats.telegramDryRuns += 1;
            logs.info(`Los Bot: envio Telegram simulado (dry-run) para ${dest}.`);
            sendHtml(res, 200, telegramPage(user, {
              preview: `SIMULAÇÃO — nada foi enviado (${result.reason || 'sem token configurado'}).\nDestino: ${dest}\n\n${text}`,
            }));
          } else {
            stats.telegramSends += 1;
            logs.info(`Los Bot: mensagem do Telegram enviada para ${dest} (id ${result.messageId || '?'}).`);
            sendHtml(res, 200, telegramPage(user, { ok: `Mensagem enviada para ${dest}.` }));
          }
        } catch (err) {
          sendHtml(res, 200, telegramPage(user, { error: err.message }));
        }
        return true;
      }
      redirect(res, '/admin/telegram');
      return true;
    }

    if (pathname === '/admin/telegram/canal') {
      if (req.method === 'POST') {
        const form = await readForm(req);
        const kind = String(form.post || 'lancamento');
        const channelId = process.env.TELEGRAM_CHANNEL_ID || '';
        try {
          if (!channelId) throw new Error('Canal não configurado. Defina TELEGRAM_CHANNEL_ID no servidor.');
          const text = kind === 'teste' ? testPost() : kind === 'preco' ? pricesPost() : kind === 'pix' ? pixPost() : launchPost();
          const result = await doTelegramSend({ chatId: channelId, text });
          if (result.dryRun) {
            stats.telegramDryRuns += 1;
            logs.info(`Los Bot: post no canal simulado (dry-run, "${kind}").`);
            sendHtml(res, 200, telegramPage(user, {
              preview: `SIMULAÇÃO — nada foi enviado (${result.reason || 'sem token configurado'}).\nCanal: ${channelId}\n\n${text}`,
            }));
          } else {
            stats.telegramSends += 1;
            logs.info(`Los Bot: post "${kind}" enviado ao canal ${channelId}.`);
            sendHtml(res, 200, telegramPage(user, { ok: `Post "${kind}" enviado ao canal ${channelId}.` }));
          }
        } catch (err) {
          sendHtml(res, 200, telegramPage(user, { error: err.message }));
        }
        return true;
      }
      redirect(res, '/admin/telegram');
      return true;
    }

    if (pathname === '/admin/logs') {
      if (req.method !== 'GET') { res.writeHead(405); res.end(); return true; }
      sendHtml(res, 200, logsPage(user));
      return true;
    }

    if (pathname === '/admin/integracoes') {
      if (req.method !== 'GET') { res.writeHead(405); res.end(); return true; }
      sendHtml(res, 200, integrationsPage(user));
      return true;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Página do painel não encontrada.\n');
    return true;
  }

  return { handle, login, verifyToken, logout, isConfigured: () => configured, stats, sessions };
}

module.exports = { createAdmin, COOKIE_NAME, VERSION };
