// Health endpoint mínimo para o Render (Web Service, plano free).
// O Render exige que todo Web Service escute uma porta em 0.0.0.0:$PORT
// e falha o deploy ("no open ports detected") se nada escutar.
// O bot Baileys sozinho não escuta nada — por isso este servidor existe.
// Ele NÃO responde clientes e NÃO interfere no WhatsApp: só GET /health,
// GET /, GET /qr e GET/POST /pair (código de pareamento).
// Uso: startHealthServer({ port, getStatus, requestPairingCode }) -> http.Server
// - getStatus(): () => ({ whatsapp: 'connected' | 'not-connected' })
// - requestPairingCode(phone): async (phone) => { phone, code } — pode ser
//   null até o socket do Baileys estar pronto (index.js preenche depois).
const http = require('http');
const fs = require('fs');
const path = require('path');
const querystring = require('querystring');
const { normalizePhone } = require('./pairing');

const QR_PATH = path.join(__dirname, '..', 'qr.png');
const DEFAULT_PHONE = '61 99878-7982';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pairFormHtml({ error = '', phone = DEFAULT_PHONE } = {}) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vortex Play TV — Conectar WhatsApp por código</title></head><body style="font-family:sans-serif;text-align:center;padding:24px;max-width:480px;margin:0 auto"><h1>Vortex Play TV</h1><p>Conectar o WhatsApp com código, sem escanear o QR.</p>${error ? `<p style="color:#b00020"><strong>${escapeHtml(error)}</strong></p>` : ''}<form method="POST" action="/pair"><label for="phone">Número do WhatsApp</label><br><input id="phone" name="phone" type="tel" value="${escapeHtml(phone)}" style="font-size:18px;padding:10px;width:90%;max-width:300px;margin:10px 0" required><br><button type="submit" style="font-size:18px;padding:12px 24px;cursor:pointer">Gerar código</button></form><p>Ou escaneie o QR em <a href="/qr">/qr</a>.</p></body></html>`;
}

function pairCodeHtml({ phone, code }) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vortex Play TV — Código do WhatsApp</title></head><body style="font-family:sans-serif;text-align:center;padding:24px;max-width:480px;margin:0 auto"><h1>Vortex Play TV</h1><p>Seu código de pareamento para o número <strong>${escapeHtml(phone)}</strong>:</p><p style="font-size:48px;letter-spacing:6px;font-weight:bold;margin:16px 0">${escapeHtml(code)}</p><p><strong>No WhatsApp:</strong> Aparelhos conectados &gt; Vincular um aparelho &gt; Vincular com número de telefone &gt; digite este código.</p><p>O código expira em poucos minutos. Se expirar, <a href="/pair">gere outro</a>.</p><p>Ou escaneie o QR em <a href="/qr">/qr</a>.</p></body></html>`;
}

function startHealthServer({ port, getStatus, requestPairingCode } = {}) {
  // Porta 0 = efêmera (só para testes). Só usa 10000 quando nenhuma porta foi dada.
  const listenPort = (port === undefined || port === null || port === '') ? 10000 : Number(port);
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const pathname = url.pathname;

    if (req.method === 'GET' && pathname === '/health') {
      const status = typeof getStatus === 'function' ? getStatus() : {};
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        status: 'ok',
        service: 'vortex-bot',
        uptimeSeconds: Math.round(process.uptime()),
        ...status,
      }));
      return;
    }
    if (req.method === 'GET' && pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Vortex Play TV — bot rodando. Saúde em /health\n');
      return;
    }
    if (req.method === 'GET' && (pathname === '/qr' || pathname === '/qr.png')) {
      if (!fs.existsSync(QR_PATH)) {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('QR ainda não gerado ou WhatsApp já conectado. Veja /health\n');
        return;
      }
      if (pathname === '/qr') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vortex Play TV — QR WhatsApp</title></head><body style="font-family:sans-serif;text-align:center;padding:24px"><h1>Vortex Play TV</h1><p>Escaneie com o WhatsApp 61 99878-7982 &gt; Aparelhos conectados</p><img src="/qr.png" style="max-width:90vw;width:320px"><p>Depois de conectar, o QR some sozinho.</p><p>Prefere código? Use <a href="/pair">/pair</a>.</p></body></html>');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'image/png' });
      fs.createReadStream(QR_PATH).pipe(res);
      return;
    }
    if (req.method === 'GET' && pathname === '/pair') {
      const phone = url.searchParams.get('phone');
      if (!phone) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(pairFormHtml());
        return;
      }
      // Com ?phone=...: gera o código. JSON se o cliente pedir, senão HTML.
      generatePairCode(req, res, phone, url);
      return;
    }
    if (req.method === 'POST' && pathname === '/pair') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
        if (body.length > 10000) req.destroy();
      });
      req.on('end', () => {
        const parsed = querystring.parse(body);
        const phone = parsed.phone || '';
        generatePairCode(req, res, phone, url, { fromForm: true });
      });
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('not found\n');
  });

  // Gera o código e responde em HTML ou JSON (GET ?phone= com Accept json).
  async function generatePairCode(req, res, phone, url, { fromForm = false } = {}) {
    try {
      const normalized = normalizePhone(phone);
      if (typeof requestPairingCode !== 'function') {
        throw new Error('O bot ainda está iniciando. Aguarde alguns segundos e tente de novo.');
      }
      const result = await requestPairingCode(normalized);
      const code = result && result.code ? String(result.code) : '';
      if (!code) {
        throw new Error('O WhatsApp não devolveu o código. Tente de novo em alguns segundos.');
      }
      if (!fromForm && (req.headers.accept || '').includes('application/json')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ phone: normalized, code }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(pairCodeHtml({ phone: normalized, code }));
    } catch (err) {
      const message = err && err.message
        ? err.message
        : 'Não foi possível gerar o código. Tente de novo.';
      if (!fromForm && (req.headers.accept || '').includes('application/json')) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: message }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(pairFormHtml({ error: message, phone: String(phone || DEFAULT_PHONE) }));
    }
  }

  server.listen(listenPort, '0.0.0.0', () => {
    console.log(`[vortex-bot] Health endpoint em http://0.0.0.0:${listenPort}/health`);
  });
  return server;
}

module.exports = { startHealthServer };
