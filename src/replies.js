// Pure message-matching logic, shared by WhatsApp and Telegram.
// No network, no credentials, no invented test logins.
// getReply(text) -> string | null (null = no text / ignore)
const cfg = require('./config');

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
  return [
    '📺 *Vortex Play TV — Planos*',
    '',
    '• 1 mês — R$ 35',
    '• 3 meses — R$ 90',
    '• 6 meses — R$ 180',
    '• 12 meses — R$ 360',
    '',
    'Canais ao vivo, filmes e séries, tudo em um só lugar.',
    'Teste grátis de 6 horas antes de fechar. Quer testar?',
  ].join('\n');
}

function testReply() {
  return [
    'Opa, beleza? Aqui é da Vortex Play TV 📺',
    '',
    'Te mando um teste grátis de 6 horas, com canais ao vivo, filmes e séries.',
    'Me diz só: é pra TV Box, celular ou Smart TV?',
    '',
    `Link do teste: ${cfg.testLink}`,
    '',
    'Depois do teste, o plano mensal é R$ 35, e tem 3 meses por R$ 90.',
  ].join('\n');
}

function pixReply() {
  return [
    `Pra liberar seu acesso, faz o Pix de R$ 35 (1 mês), R$ 90 (3 meses), R$ 180 (6 meses) ou R$ 360 (12 meses) pra chave aleatória ${cfg.pixKey}, no ${cfg.pixBank}, e me manda o comprovante aqui.`,
    '',
    'Assim que cair, eu já libero seu usuário e senha.',
  ].join('\n');
}

function renewReply() {
  return [
    'Oi! Pra renovar seu acesso da Vortex Play TV: 1 mês R$ 35, 3 meses R$ 90, 6 meses R$ 180, 12 meses R$ 360.',
    '',
    `Faz o Pix pra chave aleatória ${cfg.pixKey}, no ${cfg.pixBank}, e me manda o comprovante aqui que eu libero na hora.`,
  ].join('\n');
}

function greetingReply() {
  return [
    'Opa, beleza? Aqui é da Vortex Play TV 📺',
    '',
    'Quer um teste grátis de 6 horas, com canais ao vivo, filmes e séries? Me diz só: é pra TV Box, celular ou Smart TV?',
    '',
    'Ou digita: TESTE, PREÇO, PIX ou RENOVAR.',
  ].join('\n');
}

function fallbackReply() {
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
