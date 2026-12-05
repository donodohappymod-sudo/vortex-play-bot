// WhatsApp Cloud API oficial (Meta) — alternativa ao Baileys.
// POR QUE EXISTE: o Baileys imita o WhatsApp Web (não oficial): precisa
// de QR/código de pareamento, a sessão vive em auth_info/ e se perde
// quando o host dorme (Render free) ou reinicia, e o número corre risco
// de restrição. A Cloud API é o caminho oficial: a Meta hospeda a
// conexão, não há QR, pareamento nem sessão para perder — cada mensagem
// do cliente chega por webhook e a resposta sai pela Graph API.
// CUSTO (Meta, out/2026): 1.000 mensagens de serviço por número/mês
// grátis; depois, por mensagem entregue, por categoria/país. Mensagens
// que o cliente envia para o bot não são cobradas.
// COMO LIGA: no Meta Business, criar o app WhatsApp, registrar o número
// 61 99878-7982 e gerar o token permanente; no bot, definir as envs
// WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID e WHATSAPP_VERIFY_TOKEN, e
// WHATSAPP_DISABLE_BAILEYS=1 para desligar o Baileys. O webhook é
// https://<host>/webhook/whatsapp (GET verifica, POST recebe).
// Nada aqui envia mensagem de verdade sem token configurado: sem token,
// sendReply devolve { dryRun: true } e só registra o que enviaria.

const { getReply } = require('./replies');

const GRAPH_VERSION = 'v21.0';

function verifyWebhook(query, verifyToken) {
  const mode = query && query['hub.mode'];
  const token = query && query['hub.verify_token'];
  const challenge = query && query['hub.challenge'];
  if (mode === 'subscribe' && verifyToken && token === verifyToken && challenge) {
    return String(challenge);
  }
  return null;
}

// Extrai mensagens de texto recebidas do corpo do webhook da Meta.
// Formato: { entry: [{ changes: [{ value: { messages: [...] } }] }] }
function extractIncomingMessages(body) {
  const out = [];
  const entries = (body && body.entry) || [];
  for (const entry of entries) {
    for (const change of entry.changes || []) {
      const value = change.value || {};
      for (const msg of value.messages || []) {
        const text =
          (msg.text && msg.text.body) ||
          (msg.interactive && msg.interactive.button_reply && msg.interactive.button_reply.title) ||
          (msg.interactive && msg.interactive.list_reply && msg.interactive.list_reply.title) ||
          '';
        if (!text) continue;
        out.push({
          from: msg.from || '',
          messageId: msg.id || '',
          timestamp: msg.timestamp || '',
          text: String(text),
        });
      }
    }
  }
  return out;
}

function buildReplyPayload(to, text) {
  return {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: String(to),
    type: 'text',
    text: { preview_url: false, body: String(text) },
  };
}

async function sendReply({ token, phoneNumberId, to, text, fetchFn }) {
  const payload = buildReplyPayload(to, text);
  // Sem token configurado: dry-run, não envia nada (usado nos testes e
  // quando o bot roda só com Baileys).
  if (!token || !phoneNumberId) {
    return { dryRun: true, payload };
  }
  const doFetch = fetchFn || fetch;
  const res = await doFetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = (data && data.error && data.error.message) || `HTTP ${res.status}`;
    throw new Error(`Cloud API recusou o envio: ${detail}`);
  }
  return { dryRun: false, messageId: data.messages && data.messages[0] && data.messages[0].id, payload };
}

// Processa um webhook: para cada mensagem de texto, gera a resposta com
// a mesma lógica do Baileys (src/replies.js) e envia pela Cloud API.
// send é uma função async (to, text) — nos testes, um mock.
async function handleWebhook(body, { send } = {}) {
  const results = [];
  for (const msg of extractIncomingMessages(body)) {
    const reply = getReply(msg.text);
    if (!reply) {
      results.push({ from: msg.from, replied: false });
      continue;
    }
    if (typeof send === 'function') {
      await send(msg.from, reply);
    }
    results.push({ from: msg.from, replied: true, text: msg.text.slice(0, 60) });
  }
  return results;
}

module.exports = {
  GRAPH_VERSION,
  verifyWebhook,
  extractIncomingMessages,
  buildReplyPayload,
  sendReply,
  handleWebhook,
};
