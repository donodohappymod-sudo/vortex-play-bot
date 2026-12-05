// Vortex Play TV — WhatsApp bot.
// Dois caminhos de conexão (ver README.md):
// 1) Baileys (WhatsApp Web, não oficial) — padrão. Login por QR (/qr) ou
//    por código de pareamento (/pair). Sessão em ./auth_info (ou
//    $AUTH_DIR — no Fly.io, um volume persistente).
// 2) Cloud API oficial (Meta) — quando WHATSAPP_TOKEN e
//    WHATSAPP_PHONE_NUMBER_ID estão definidos, o webhook
//    /webhook/whatsapp recebe as mensagens e responde pela Graph API,
//    sem QR, pareamento ou sessão. Com WHATSAPP_DISABLE_BAILEYS=1 o
//    Baileys nem sobe.
// Free, no paid platform. Run: npm install && npm start
// Session is stored in ./auth_info (gitignored). Never commit it.
const fs = require('fs');
const path = require('path');
const pino = require('pino');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const { getReply } = require('./src/replies');
const { generateQrFile } = require('./src/qr');
const { startHealthServer } = require('./src/health');
const { requestPairingCode } = require('./src/pairing');
const { nextBackoffMs, isLoggedOut } = require('./src/reconnect');
const cloudapi = require('./src/cloudapi');

// O servidor de saúde sobe ANTES do WhatsApp e é independente dele:
// o Render/Fly exige uma porta escutando, senão o deploy falha.
let whatsappConnected = false;
let sockRef = null;
let socketAlive = false;
let reconnectTimer = null;
let reconnectAttempt = 0;
let socketStarting = null;

const AUTH_DIR = process.env.AUTH_DIR || path.join(__dirname, 'auth_info');
const BAILEYS_DISABLED = process.env.WHATSAPP_DISABLE_BAILEYS === '1';
const CLOUD_ENABLED = Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);

const QR_PATH = path.join(__dirname, 'qr.png');

function clearAuthDir() {
  try {
    fs.rmSync(AUTH_DIR, { recursive: true, force: true });
    fs.mkdirSync(AUTH_DIR, { recursive: true });
    console.log('[vortex-bot] Sessão apagada (loggedOut) — será preciso parear de novo.');
  } catch (err) {
    console.error('[vortex-bot] Não consegui apagar a sessão:', err.message);
  }
}

function scheduleReconnect() {
  if (reconnectTimer) return;
  reconnectAttempt += 1;
  const delay = nextBackoffMs(reconnectAttempt);
  console.log(`[vortex-bot] Reconectando em ${delay / 1000}s (tentativa ${reconnectAttempt}, sem limite).`);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    ensureSocket().catch((err) => console.error('[vortex-bot] Falha ao reconectar:', err.message));
  }, delay);
}

// Cria o socket do Baileys se não houver um vivo. Se já houver um vivo,
// devolve ele. Se houver uma tentativa de reconexão agendada, cancela e
// cria agora (é o que o /pair faz: gerar código precisa de socket vivo).
async function ensureSocket() {
  if (socketAlive && sockRef) return sockRef;
  if (socketStarting) return socketStarting;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  socketStarting = (async () => {
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    const sock = makeWASocket({ auth: state, logger: pino({ level: 'warn' }) });
    sockRef = sock;
    socketAlive = true;

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;
      if (qr) {
        await generateQrFile(qr, QR_PATH);
        console.log(`[vortex-bot] QR salvo em ${QR_PATH} — escaneie no WhatsApp > Aparelhos conectados`);
      }
      if (connection === 'open') {
        whatsappConnected = true;
        reconnectAttempt = 0;
        console.log('[vortex-bot] WhatsApp conectado.');
        if (fs.existsSync(QR_PATH)) fs.unlinkSync(QR_PATH);
      }
      if (connection === 'close') {
        whatsappConnected = false;
        socketAlive = false;
        if (sockRef === sock) sockRef = null;
        const code = lastDisconnect?.error?.output?.statusCode;
        console.log(`[vortex-bot] Conexão fechada (code ${code}).`);
        if (isLoggedOut(code)) {
          // Sessão invalidada no celular: reconectar com ela não adianta.
          clearAuthDir();
          reconnectAttempt = 0;
        }
        // Reconexão ILIMITADA com backoff (antes parava após 5 tentativas
        // e o bot ficava morto até o próximo deploy).
        scheduleReconnect();
      }
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return;
      for (const msg of messages) {
        if (!msg.message || msg.key.fromMe) continue;
        const text =
          msg.message.conversation ||
          msg.message.extendedTextMessage?.text ||
          msg.message.imageMessage?.caption ||
          '';
        if (!text) continue;
        const reply = getReply(text);
        if (!reply) continue;
        await sock.sendMessage(msg.key.remoteJid, { text: reply }, { quoted: msg });
        console.log(`[vortex-bot] Respondido ${msg.key.remoteJid}: ${text.slice(0, 60)}`);
      }
    });

    return sock;
  })();
  try {
    return await socketStarting;
  } finally {
    socketStarting = null;
  }
}

// /pair: gera o código com um socket VIVO — se o socket fechou, recria
// antes de pedir o código (antes, o /pair falhava com "socket
// desconectado" porque o socket morto nunca voltava).
async function pairingRequest(phone) {
  const sock = await ensureSocket();
  return requestPairingCode(sock, phone);
}

startHealthServer({
  port: process.env.PORT,
  getStatus: () => ({
    whatsapp: CLOUD_ENABLED && BAILEYS_DISABLED
      ? 'cloud-api'
      : whatsappConnected ? 'connected' : 'not-connected',
    mode: CLOUD_ENABLED ? 'cloud-api+baileys' : 'baileys',
  }),
  requestPairingCode: BAILEYS_DISABLED ? null : pairingRequest,
  verifyToken: process.env.WHATSAPP_VERIFY_TOKEN || '',
  onCloudWebhook: CLOUD_ENABLED
    ? async (body) => cloudapi.handleWebhook(body, {
        send: (to, text) => cloudapi.sendReply({
          token: process.env.WHATSAPP_TOKEN,
          phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
          to,
          text,
        }),
      })
    : null,
});

if (CLOUD_ENABLED) {
  console.log('[vortex-bot] Cloud API oficial ativa: webhook em /webhook/whatsapp.');
}
if (BAILEYS_DISABLED) {
  console.log('[vortex-bot] Baileys desligado (WHATSAPP_DISABLE_BAILEYS=1): só Cloud API.');
} else {
  ensureSocket().catch((err) => {
    console.error('[vortex-bot] Falha ao iniciar o WhatsApp:', err.message);
    scheduleReconnect();
  });
}
