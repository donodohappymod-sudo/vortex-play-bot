// Pure message-matching logic, shared by WhatsApp and Telegram.
// No network, no credentials, no invented test logins.
// getReply(text) -> string | null (null = no text / ignore)
// Preços e mensagens podem ser personalizados no painel Los Bot
// (/admin): src/settings.js — sem personalização, valem os padrões
// abaixo (mesmos valores de src/config.js).
const cfg = require('./config');
const settings = require('./settings');

function priceLine(p) {
  return `• ${p.label} — R$ ${p.total}`;
}

function priceValues() {
  const s = settings.getSettings();
  return {
    prices: s.prices,
    testHours: s.testHours,
    byLabel: Object.fromEntries(s.prices.map((p) => [p.label, p.total])),
  };
}

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function priceTable() {
  const custom = settings.getMessage('price');
  if (custom) return custom;
  const { prices, testHours } = priceValues();
  return [
    '📺 *Vortex Play TV — Planos*',
    '',
    ...prices.map(priceLine),
    '',
    'Canais ao vivo, filmes e séries, tudo em um só lugar.',
    `Teste grátis de ${testHours} horas antes de fechar. Quer testar?`,
  ].join('\n');
}

function testReply() {
  const custom = settings.getMessage('test');
  if (custom) return custom;
  const { testHours, byLabel } = priceValues();
  return [
    'Opa, beleza? Aqui é da Vortex Play TV 📺',
    '',
    `Te mando um teste grátis de ${testHours} horas, com canais ao vivo, filmes e séries.`,
    'Me diz só: é pra TV Box, celular ou Smart TV?',
    '',
    `Link do teste: ${cfg.testLink}`,
    '',
    `Depois do teste, o plano mensal é R$ ${byLabel['1 mês']}, e tem 3 meses por R$ ${byLabel['3 meses']}.`,
  ].join('\n');
}

function pixReply() {
  const custom = settings.getMessage('pix');
  if (custom) return custom;
  const { prices } = priceValues();
  const list = prices.map((p) => `R$ ${p.total} (${p.label})`).join(', ');
  return [
    `Pra liberar seu acesso, faz o Pix de ${list} pra chave aleatória ${cfg.pixKey}, no ${cfg.pixBank}, e me manda o comprovante aqui.`,
    '',
    'Assim que cair, eu já libero seu usuário e senha.',
  ].join('\n');
}

function renewReply() {
  const custom = settings.getMessage('renew');
  if (custom) return custom;
  const { prices } = priceValues();
  const list = prices.map((p) => `${p.label} R$ ${p.total}`).join(', ');
  return [
    `Oi! Pra renovar seu acesso da Vortex Play TV: ${list}.`,
    '',
    `Faz o Pix pra chave aleatória ${cfg.pixKey}, no ${cfg.pixBank}, e me manda o comprovante aqui que eu libero na hora.`,
  ].join('\n');
}

function greetingReply() {
  const custom = settings.getMessage('greeting');
  if (custom) return custom;
  const { testHours } = priceValues();
  return [
    'Opa, beleza? Aqui é da Vortex Play TV 📺',
    '',
    `Quer um teste grátis de ${testHours} horas, com canais ao vivo, filmes e séries? Me diz só: é pra TV Box, celular ou Smart TV?`,
    '',
    'Ou digita: TESTE, PREÇO, PIX ou RENOVAR.',
  ].join('\n');
}

function fallbackReply() {
  const custom = settings.getMessage('fallback');
  if (custom) return custom;
  return [
    'Opa, aqui é da Vortex Play TV 📺',
    'Me fala o que você precisa: teste grátis de 6h, preço, Pix ou renovação?',
    '',
    'Se for outra coisa, me explica aqui que uma pessoa te responde em breve.',
  ].join('\n');
}

function getReply(rawText) {
  const text = normalize(rawText);
  if (!text) return null;

  // Pix / payment first (also covers "comprovante")
  if (/(pix|pagar|pagamento|comprovante|boleto)/.test(text)) return pixReply();
  // Renewal
  if (/(renovar|renovacao|renova|vence|vencimento|expir)/.test(text)) return renewReply();
  // Test
  if (/\bteste\b/.test(text) || text.includes('testar') || text.includes('quero testar')) return testReply();
  // Prices
  if (/(preco|valor|plano|planos|quanto custa|tabela)/.test(text)) return priceTable();
  // Channel / Instagram
  if (text.includes('canal')) return `Nosso canal no WhatsApp é: ${cfg.channel}\nLá você recebe lançamentos e conteúdo novo da Vortex Play TV.`;
  if (text.includes('instagram')) return `Nosso Instagram é ${cfg.instagram} — https://www.instagram.com/vortexplayertv`;
  // Greeting
  if (/^(oi|ola|hello|hey|bom dia|boa tarde|boa noite)\b/.test(text) || text === 'oi' || text === 'ola') return greetingReply();

  return fallbackReply();
}

module.exports = { normalize, getReply, priceTable, testReply, pixReply, renewReply, greetingReply, fallbackReply };
