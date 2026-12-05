// Dry-run Telegram: commands + channel posts, without sending anything.
// Run: node test/telegram-dry-run.js
const { commandReply } = require('../telegram/bot');
const { launchPost, testPost, pricesPost, pixPost } = require('../telegram/messages');

let failed = 0;
function check(name, text, mustContain) {
  const ok = text && text.includes(mustContain);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} -> contém "${mustContain}"`);
  if (!ok) failed++;
}

check('/start', commandReply('/start'), 'Vortex Play TV');
check('/teste', commandReply('/teste'), 'https://seventvpainel.top/api/chatbot/QELode5Dgr/VpKDaJWRAa');
check('/preco', commandReply('/preco'), 'R$ 360');
check('/pix', commandReply('/pix'), '23601c3f-01ba-4c26-a398-3248df712d4b');
check('oi (telegram)', commandReply('oi'), 'teste grátis');
check('post launch', launchPost(), 'Vortex Play TV');
check('post teste', testPost(), '6 horas');
check('post preco', pricesPost(), 'R$ 180');
check('post pix', pixPost(), 'Nubank');

console.log(failed === 0 ? '\nOK: Telegram dry-run passou.' : `\nFALHOU: ${failed} caso(s).`);
process.exit(failed === 0 ? 0 : 1);
