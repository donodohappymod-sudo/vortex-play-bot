// Health endpoint mínimo para o Render (Web Service, plano free).
// O Render exige que todo Web Service escute uma porta em 0.0.0.0:$PORT
// e falha o deploy ("no open ports detected") se nada escutar.
// O bot Baileys sozinho não escuta nada — por isso este servidor existe.
// Ele NÃO responde clientes e NÃO interfere no WhatsApp: só GET /health e GET /.
// Uso: startHealthServer({ port, getStatus }) -> http.Server
const http = require('http');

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
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('not found\n');
  });
  server.listen(listenPort, '0.0.0.0', () => {
    console.log(`[vortex-bot] Health endpoint em http://0.0.0.0:${listenPort}/health`);
  });
  return server;
}

module.exports = { startHealthServer };
