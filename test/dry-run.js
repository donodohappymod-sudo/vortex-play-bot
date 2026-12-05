// Dry-run: proves the WhatsApp/Telegram reply logic without connecting anything.
// Run: npm test
const { getReply } = require('../src/replies');

const cases = [
  ['oi', 'Vortex Play TV'],
  ['Olá, bom dia', 'teste grátis'],
  ['teste iptv', 'https://seventvpainel.top/api/chatbot/QELode5Dgr/VpKDaJWRAa'],
  ['TESTE', 'TV Box'],
  ['preço', 'R$ 35'],
  ['quanto custa o plano?', 'R$ 90'],
  ['pix', '23601c3f-01ba-4c26-a398-3248df712d4b'],
  ['quero pagar', 'comprovante'],
  ['renovar', 'R$ 35'],
  ['renovação', 'Pix'],
  ['canal', 'whatsapp.com/channel/0029Vb9aS05JkK78UAv9I93g'],
  ['qualquer outra coisa', 'teste grátis'],
];

let failed = 0;
for (const [input, mustContain] of cases) {
  const reply = getReply(input);
  const ok = reply && reply.includes(mustContain);
  console.log(`${ok ? 'PASS' : 'FAIL'}  "${input}" -> contém "${mustContain}"`);
  if (!ok) { failed++; console.log('  Resposta:', reply); }
}
// Safety: never invent test credentials
const all = cases.map(([i]) => getReply(i)).join('\n');
if (/usuário:\s*\w+|senha:\s*\w+/i.test(all)) { console.log('FAIL  resposta inventou usuário/senha'); failed++; }
else console.log('PASS  nenhuma resposta inventa usuário/senha');

console.log(failed === 0 ? `\nOK: ${cases.length} casos passaram.` : `\nFALHOU: ${failed} caso(s).`);
process.exit(failed === 0 ? 0 : 1);
