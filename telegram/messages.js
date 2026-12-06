// Telegram channel post texts — same Vortex Play TV content as WhatsApp.
// These are pure text builders. Nothing is sent here.
// Preços e horas de teste vêm de src/settings.js (editáveis no painel
// Los Bot em /admin) — sem personalização, valem os padrões.
const cfg = require('../src/config');
const settings = require('../src/settings');

function priceListShort() {
  const s = settings.getSettings();
  return s.prices.map((p) => `${p.label} R$ ${p.total}`).join(' | ');
}

function priceListLines() {
  const s = settings.getSettings();
  return s.prices.map((p) => `• ${p.label} — R$ ${p.total}`);
}

function testHours() {
  return settings.getSettings().testHours;
}

function launchPost() {
  return [
    '📺 *Vortex Play TV chegou!*',
    '',
    'Canais ao vivo, filmes e séries, tudo em um só lugar!',
    '',
    `Teste grátis de ${testHours()} horas 👇`,
    cfg.testLink,
    '',
    `Instagram: ${cfg.instagram}`,
  ].join('\n');
}

function testPost() {
  const s = settings.getSettings();
  return [
    `🎬 *Teste grátis — ${testHours()} horas*`,
    '',
    'Quer testar a Vortex Play TV antes de assinar?',
    'Canais ao vivo, filmes e séries.',
    '',
    `Link do teste: ${cfg.testLink}`,
    '',
    `Depois do teste: 1 mês R$ ${s.prices[0].total} | 3 meses R$ ${s.prices[1].total}.`,
  ].join('\n');
}

function pricesPost() {
  return [
    '💰 *Vortex Play TV — Planos*',
    '',
    ...priceListLines(),
    '',
    `Teste grátis de ${testHours()} horas:`,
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
    priceListShort(),
    '',
    'Manda o comprovante no WhatsApp 61 99878-7982 que a gente libera na hora.',
  ].join('\n');
}

module.exports = { launchPost, testPost, pricesPost, pixPost };
