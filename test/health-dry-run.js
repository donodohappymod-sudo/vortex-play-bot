// Dry-run do endpoint de saúde (Render): sobe o servidor numa porta
// efêmera, chama GET /health e GET /, e fecha. Sem rede externa, sem WhatsApp.
const { startHealthServer } = require('../src/health');

(async () => {
  let failed = 0;
  const check = (name, cond) => {
    console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
    if (!cond) failed++;
  };

  const server = startHealthServer({ port: 0, getStatus: () => ({ whatsapp: 'not-connected' }) });
  const port = await new Promise((resolve) => server.on('listening', () => resolve(server.address().port)));

  const healthRes = await fetch(`http://127.0.0.1:${port}/health`);
  const health = await healthRes.json();
  check('GET /health responde 200', healthRes.status === 200);
  check('GET /health status ok', health.status === 'ok');
  check('GET /health service vortex-bot', health.service === 'vortex-bot');
  check('GET /health inclui status do WhatsApp', health.whatsapp === 'not-connected');
  check('GET /health inclui uptime', typeof health.uptimeSeconds === 'number');

  const rootRes = await fetch(`http://127.0.0.1:${port}/`);
  const rootText = await rootRes.text();
  check('GET / responde 200', rootRes.status === 200 && rootText.includes('Vortex Play TV'));

  const missingRes = await fetch(`http://127.0.0.1:${port}/nao-existe`);
  check('rota desconhecida responde 404', missingRes.status === 404);

  await new Promise((resolve) => server.close(resolve));
  console.log(failed === 0 ? '\nOK: health dry-run passou.' : `\nFALHOU: ${failed} caso(s).`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((err) => { console.error('FAIL  health dry-run:', err.message); process.exit(1); });
