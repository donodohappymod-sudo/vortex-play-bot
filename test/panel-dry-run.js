// Dry-run do painel: payloads que seriam enviados, sem criar nada real.
const { createTestDryRun, createCustomerDryRun, notifyMiguelForManualTest } = require('../panel/client');

let failed = 0;
function check(name, cond) { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`); if (!cond) failed++; }

const t = createTestDryRun({ phone: '5561998787982', device: 'TV Box' });
check('teste dry-run não cria nada', t.status === 'dry-run');
check('teste usa link do ChatBot', t.testLink.includes('seventvpainel.top/api/chatbot/'));
check('teste 6h, custo 0 créditos', t.payload.testHours === 6 && t.payload.costCredits === 0);

const c = createCustomerDryRun({ phone: '5561998787982', planMonths: 3 });
check('cliente 3 meses custa R$ 50 no painel', c.payload.costBrl === 50);

const n = notifyMiguelForManualTest({ phone: '5561998787982', device: 'celular' });
check('fallback manual inclui telefone e aparelho', n.includes('5561998787982') && n.includes('celular'));

console.log(failed === 0 ? '\nOK: painel dry-run passou.' : `\nFALHOU: ${failed} caso(s).`);
process.exit(failed === 0 ? 0 : 1);
