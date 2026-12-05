// Health endpoint mínimo para o Render (Web Service, plano free).
// O Render exige que todo Web Service escute uma porta em 0.0.0.0:$PORT
// e falha o deploy ("no open ports detected") se nada escutar.
// O bot Baileys sozinho não escuta nada — por isso este servidor existe.
// Ele NÃO responde clientes e NÃO interfere no WhatsApp: só GET /health e GET /.
// Uso: startHealthServer({ port, getStatus }) -> http.Server
const http = require('http');
const fs = require('fs');
const path = require('path');

const QR_PATH = path.join(__dirname, '..', 'qr.png');

function startHealthServer({ port, getStatus } = {}) {
  // Porta 0 = efêmera (só para testes). Só usa 10000 quando nenhuma porta foi dada.
  const listenPort = (port === undefined || port === null || port === '') ? 10000 : Number(port);
  const server = http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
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
    if (req.method === 'GET' && req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Vortex Play TV — bot rodando. Saúde em /health\n');
      return;
    }
    if (req.method === 'GET' && (req.url === '/qr' || req.url === '/qr.png')) {
      if (!fs.existsSync(QR_PATH)) {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('QR ainda não gerado ou WhatsApp já conectado. Veja /health\n');
        return;
      }
      if (req.url === '/qr') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vortex Play TV — QR WhatsApp</title></head><body style="font-family:sans-serif;text-align:center;padding:24px"><h1>Vortex Play TV</h1><p>Escaneie com o WhatsApp 61 99878-7982 &gt; Aparelhos conectados</p><img src="/qr.png" style="max-width:90vw;width:320px"><p>Depois de conectar, o QR some sozinho.</p></body></html>');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'image/png' });
      fs.createReadStream(QR_PATH).pipe(res);
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('not found\n');
  });
  server.listen(listenPort, '0.0.0.0', () => {
    console.log(`[vortex-bot] Health endpoint em http://0.0.0.0:${listenPort}/health`);
  });
  return server;
}

module.exports = { startHealthServer };
