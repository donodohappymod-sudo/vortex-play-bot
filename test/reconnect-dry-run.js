// Dry-run da reconexão: testa o backoff e a decisão de reconectar.
// Nada conecta no WhatsApp de verdade.
const { nextBackoffMs, isLoggedOut, shouldReconnect } = require('../src/reconnect');

(async () => {
  let failed = 0;
  const check = (name, cond) => {
    console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
    if (!cond) failed++;
  };

  // Backoff exponencial com teto de 60s.
  check('backoff 1ª tentativa = 5s', nextBackoffMs(1) === 5000);
  check('backoff 2ª tentativa = 10s', nextBackoffMs(2) === 10000);
  check('backoff 3ª tentativa = 20s', nextBackoffMs(3) === 20000);
  check('backoff 4ª tentativa = 40s', nextBackoffMs(4) === 40000);
  check('backoff 5ª tentativa = 60s (teto)', nextBackoffMs(5) === 60000);
  check('backoff 10ª tentativa = 60s (teto, não para)', nextBackoffMs(10) === 60000);
  check('backoff 100ª tentativa = 60s (ilimitado)', nextBackoffMs(100) === 60000);
  check('backoff nunca é 0 nem negativo', nextBackoffMs(0) > 0 && nextBackoffMs(-3) > 0);

  // loggedOut = 401 (sessão invalidada no celular).
  check('401 é loggedOut', isLoggedOut(401) === true);
  check('408 não é loggedOut', isLoggedOut(408) === false);
  check('515 não é loggedOut', isLoggedOut(515) === false);
  check('sem código não é loggedOut', isLoggedOut(undefined) === false);

  // Reconexão: com a mesma sessão, sempre — exceto loggedOut, que
  // exige apagar a sessão e parear de novo (o index.js faz isso e
  // reconecta do mesmo jeito, só que com sessão nova).
  check('reconecta após 408 (timeout)', shouldReconnect(408) === true);
  check('reconecta após 515 (restart)', shouldReconnect(515) === true);
  check('reconecta sem código de erro', shouldReconnect(undefined) === true);
  check('NÃO reconecta com a mesma sessão após 401', shouldReconnect(401) === false);

  console.log(failed === 0 ? '\nOK: reconnect dry-run passou.' : `\nFALHOU: ${failed} caso(s).`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((err) => { console.error('FAIL  reconnect dry-run:', err.message); process.exit(1); });
