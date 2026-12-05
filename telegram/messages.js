// Telegram channel post texts — same Vortex Play TV content as WhatsApp.
// These are pure text builders. Nothing is sent here.
const cfg = require('../src/config');

function launchPost() {
  return [
    '📺 *Vortex Play TV chegou!*',
    '',
    'Canais ao vivo, filmes e séries, tudo em um só lugar!',
    '',
    'Teste grátis de 6 horas 👇',
    cfg.testLink,
    '',
    `Instagram: ${cfg.instagram}`,
  ].join('\n');
}

function testPost() {
  return [
    '🎬 *Teste grátis — 6 horas*',
    '',
    'Quer testar a Vortex Play TV antes de assinar?',
    'Canais ao vivo, filmes e séries.',
    '',
    `Link do teste: ${cfg.testLink}`,
    '',
    'Depois do teste: 1 mês R$ 35 | 3 meses R$ 90.',
  ].join('\n');
}

function pricesPost() {
  return [
    '💰 *Vortex Play TV — Planos*',
    '',
    '• 1 mês — R$ 35',
    '• 3 meses — R$ 90',
    '• 6 meses — R$ 180',
    '• 12 meses — R$ 360',
    '',
    'Teste grátis de 6 horas:',
    cfg.testLink,
    '',
    `Pix Nubank — chave aleatória: ${cfg.pixKey}`,
  ].join('\n');
}

function pixPost() {
  return [
    '💳 *Pagamento — Pix Nubank*',
    '',
    `Chave aleatória: ${cfg.pixKey}`,
    '',
    '1 mês R$ 35 | 3 meses R$ 90 | 6 meses R$ 180 | 12 meses R$ 360',
    '',
    'Manda o comprovante no WhatsApp 61 99878-7982 que a gente libera na hora.',
  ].join('\n');
}

module.exports = { launchPost, testPost, pricesPost, pixPost };
