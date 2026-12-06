// Los Bot — configurações editáveis pelo painel admin (/admin).
// Preços e mensagens que o bot responde. Salvos em data/settings.json
// (nunca no git — está no .gitignore). Sem arquivo, valem os padrões
// de src/config.js. Nada aqui é segredo: preços, links e Pix são dados
// públicos do negócio, compartilhados com clientes.
const fs = require('fs');
const path = require('path');
const cfg = require('./config');

function defaultSettingsFile() {
  return process.env.LOSBOT_SETTINGS_FILE
    || path.join(__dirname, '..', 'data', 'settings.json');
}

function defaultSettings() {
  return {
    prices: cfg.prices.map((p) => ({ label: p.label, total: p.total })),
    testHours: cfg.testHours,
    // Mensagens personalizadas (null = usar o texto padrão do bot).
    // Placeholders disponíveis: {pixKey} {pixBank} {testLink} {testHours}
    // {price1} {price3} {price6} {price12} {channel} {instagram}
    messages: {
      greeting: null,
      test: null,
      price: null,
      pix: null,
      renew: null,
      fallback: null,
    },
  };
}

const MESSAGE_KEYS = ['greeting', 'test', 'price', 'pix', 'renew', 'fallback'];

function validatePrices(prices) {
  if (!Array.isArray(prices) || prices.length !== 4) {
    throw new Error('São necessários 4 preços (1, 3, 6 e 12 meses).');
  }
  return prices.map((p, i) => {
    const label = String(p && p.label ? p.label : defaultSettings().prices[i].label);
    const total = Number(p && p.total);
    if (!Number.isInteger(total) || total <= 0 || total > 10000) {
      throw new Error(`Preço de ${label} inválido: use um valor inteiro entre R$ 1 e R$ 10.000.`);
    }
    return { label, total };
  });
}

function validateTestHours(value) {
  const hours = Number(value);
  if (!Number.isInteger(hours) || hours < 1 || hours > 24) {
    throw new Error('Horas de teste inválidas: use um número inteiro entre 1 e 24.');
  }
  return hours;
}

function validateMessages(messages) {
  const out = {};
  for (const key of MESSAGE_KEYS) {
    const raw = messages && messages[key];
    if (raw === null || raw === undefined || String(raw).trim() === '') {
      out[key] = null;
      continue;
    }
    const text = String(raw);
    if (text.length > 2000) {
      throw new Error(`Mensagem "${key}" muito longa (máx. 2000 caracteres).`);
    }
    out[key] = text;
  }
  return out;
}

function validateSettings(input) {
  const base = defaultSettings();
  const prices = input && input.prices !== undefined
    ? validatePrices(input.prices)
    : base.prices;
  const testHours = input && input.testHours !== undefined
    ? validateTestHours(input.testHours)
    : base.testHours;
  const messages = validateMessages(input && input.messages ? input.messages : {});
  return { prices, testHours, messages };
}

// Substitui os placeholders de uma mensagem personalizada.
function renderPlaceholders(text, settings) {
  const byLabel = {};
  for (const p of settings.prices) byLabel[p.label] = p.total;
  const map = {
    pixKey: cfg.pixKey,
    pixBank: cfg.pixBank,
    testLink: cfg.testLink,
    testHours: String(settings.testHours),
    price1: String(byLabel['1 mês'] ?? settings.prices[0].total),
    price3: String(byLabel['3 meses'] ?? settings.prices[1].total),
    price6: String(byLabel['6 meses'] ?? settings.prices[2].total),
    price12: String(byLabel['12 meses'] ?? settings.prices[3].total),
    channel: cfg.channel,
    instagram: cfg.instagram,
  };
  return String(text).replace(/\{(\w+)\}/g, (m, key) => (key in map ? map[key] : m));
}

function createSettingsStore(filePath) {
  const file = filePath || defaultSettingsFile();
  let cached = null;

  function load() {
    if (cached) return cached;
    try {
      const raw = fs.readFileSync(file, 'utf8');
      cached = validateSettings(JSON.parse(raw));
    } catch (err) {
      // Sem arquivo, ou arquivo inválido: volta aos padrões (não quebra o bot).
      if (err && err.code !== 'ENOENT') {
        console.error('[los-bot] settings inválido, usando padrões:', err.message);
      }
      cached = defaultSettings();
    }
    return cached;
  }

  function save(input) {
    const next = validateSettings(input);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8');
    fs.renameSync(tmp, file);
    cached = next;
    return next;
  }

  function reset() {
    try { fs.unlinkSync(file); } catch (err) { /* sem arquivo: nada a apagar */ }
    cached = defaultSettings();
    return cached;
  }

  // Texto de uma mensagem: override personalizado (com placeholders) ou null.
  function getMessage(key) {
    const settings = load();
    const custom = settings.messages && settings.messages[key];
    if (!custom) return null;
    return renderPlaceholders(custom, settings);
  }

  return { file, load, save, reset, getMessage, validateSettings, MESSAGE_KEYS };
}

// Store padrão do bot (usa LOSBOT_SETTINGS_FILE nos testes).
const store = createSettingsStore();

module.exports = {
  createSettingsStore,
  defaultSettings,
  validateSettings,
  validatePrices,
  validateTestHours,
  validateMessages,
  renderPlaceholders,
  MESSAGE_KEYS,
  getSettings: () => store.load(),
  saveSettings: (input) => store.save(input),
  resetSettings: () => store.reset(),
  getMessage: (key) => store.getMessage(key),
  settingsFile: () => store.file,
};
