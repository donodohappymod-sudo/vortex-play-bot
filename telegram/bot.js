// Vortex Play TV — Telegram bot, official Telegram Bot API only (no extra deps).
// Token ONLY from env TELEGRAM_BOT_TOKEN — never hardcoded.
// Commands: /start, /teste, /preco, /pix  (same texts as WhatsApp)
// Run: TELEGRAM_BOT_TOKEN=... npm run start:telegram
// Dry-run (no token, no send): node telegram/bot.js --dry-run
const { getReply, priceTable, testReply, pixReply } = require('../src/replies');

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const API = TOKEN ? `https://api.telegram.org/bot${TOKEN}` : null;

async function api(method, body) {
  const res = await fetch(`${API}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`Telegram API ${method}: ${JSON.stringify(data)}`);
  return data.result;
}

function commandReply(text) {
  const t = String(text || '').trim().toLowerCase();
  if (t.startsWith('/start')) return getReply('oi');
  if (t.startsWith('/teste')) return testReply();
  if (t.startsWith('/preco')) return priceTable();
  if (t.startsWith('/pix')) return pixReply();
  return getReply(text);
}

async function sendMessage(chatId, text) {
  if (!API) throw new Error('TELEGRAM_BOT_TOKEN não configurado');
  return api('sendMessage', { chat_id: chatId, text });
}

// Post a text to a channel. chatId = TELEGRAM_CHANNEL_ID (e.g. @vortexplayertv or -100...).
async function postToChannel(chatId, text) {
  return sendMessage(chatId, text);
}

async function poll() {
  if (!API) {
    console.error('[telegram] TELEGRAM_BOT_TOKEN não configurado. Use --dry-run para testar sem enviar.');
    process.exit(1);
  }
  console.log('[telegram] Bot rodando (polling). Comandos: /start /teste /preco /pix');
  let offset = 0;
  for (;;) {
    try {
      const res = await fetch(`${API}/getUpdates?offset=${offset}&timeout=30`);
      const data = await res.json();
      for (const u of data.result || []) {
        offset = u.update_id + 1;
        const msg = u.message;
        if (!msg?.text) continue;
        const reply = commandReply(msg.text);
        if (reply) await sendMessage(msg.chat.id, reply);
      }
    } catch (err) {
      console.error('[telegram] Erro no polling, tentando de novo em 5s:', err.message);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

if (require.main === module) {
  if (process.argv.includes('--dry-run')) {
    for (const input of ['/start', '/teste', '/preco', '/pix', 'oi', 'quanto custa?']) {
      console.log(`--- ${input} ---\n${commandReply(input)}\n`);
    }
  } else {
    poll();
  }
}

module.exports = { commandReply, sendMessage, postToChannel };
