// Los Bot — envio de mensagens do Telegram pelo painel admin.
// Sem TELEGRAM_BOT_TOKEN configurado, é dry-run: monta o payload que
// seria enviado e NÃO envia nada. Com token, envia de verdade pela
// API oficial do Telegram (Bot API). O token nunca é exibido no painel
// nem registrado em log — só se diz se ele está configurado ou não.
const { testReply, priceTable, pixReply } = require('./replies');
const { launchPost, testPost, pricesPost, pixPost } = require('../telegram/messages');

// Destinos aceitos: @username, ID numérico, ou ID de grupo/canal (-100...).
function validateChatId(chatId) {
  const id = String(chatId || '').trim();
  if (!id) throw new Error('Informe o destino: @usuario, ID do chat ou ID do grupo/canal.');
  if (id.length > 100) throw new Error('Destino muito longo.');
  if (/^@[\w]{5,}$/.test(id)) return id;
  if (/^-?\d{5,}$/.test(id)) return id;
  throw new Error('Destino inválido. Use @usuario (ex.: @vortexplayertv), um ID numérico, ou o ID do grupo/canal (ex.: -1001234567890).');
}

// Textos prontos do painel. "livre" usa o texto digitado pelo admin.
function buildSendText(kind, customText) {
  if (kind === 'teste') return testReply();
  if (kind === 'preco') return priceTable();
  if (kind === 'pix') return pixReply();
  if (kind === 'lancamento') return launchPost();
  if (kind === 'teste-canal') return testPost();
  if (kind === 'preco-canal') return pricesPost();
  if (kind === 'pix-canal') return pixPost();
  const text = String(customText || '').trim();
  if (!text) throw new Error('Digite a mensagem para enviar.');
  if (text.length > 4000) throw new Error('Mensagem muito longa (máx. 4000 caracteres).');
  return text;
}

async function sendTelegram({ token, chatId, text, fetchFn }) {
  const dest = validateChatId(chatId);
  const body = String(text || '').trim();
  if (!body) throw new Error('Mensagem vazia — nada para enviar.');
  const payload = { chat_id: dest, text: body };
  // Sem token: dry-run, não envia nada (é o estado atual do projeto:
  // o Miguel ainda vai fornecer TELEGRAM_BOT_TOKEN).
  if (!token) {
    return { dryRun: true, payload, reason: 'TELEGRAM_BOT_TOKEN não configurado — nada foi enviado.' };
  }
  const doFetch = fetchFn || fetch;
  const res = await doFetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    const detail = (data && data.description) || `HTTP ${res.status}`;
    throw new Error(`Telegram recusou o envio: ${detail}`);
  }
  return { dryRun: false, messageId: data.result && data.result.message_id, payload };
}

function telegramStatus() {
  return {
    tokenConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN),
    channelId: process.env.TELEGRAM_CHANNEL_ID || '',
  };
}

module.exports = { validateChatId, buildSendText, sendTelegram, telegramStatus };
