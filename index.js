// Vortex Play TV — WhatsApp bot via Baileys (WhatsApp Web).
// Login por QR (/qr) ou por código de pareamento (/pair): o Miguel digita
// o telefone, o bot gera um código e ele digita o código no WhatsApp.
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

// Render (Web Service free): precisa escutar uma porta, senão o deploy
// falha. O servidor de saúde sobe ANTES do WhatsApp e é independente dele.
// O pareamento por código (/pair) só fica disponível depois que o socket
// do Baileys é criado: `pairingRequest` é preenchido em start(), abaixo.
let whatsappConnected = false;
let sockRef = null;
startHealthServer({
  port: process.env.PORT,
  getStatus: () => ({ whatsapp: whatsappConnected ? 'connected' : 'not-connected' }),
  requestPairingCode: async (phone) => requestPairingCode(sockRef, phone),
});

const QR_PATH = path.join(__dirname, 'qr.png');

async function start(attempt = 1) {
  const { state, saveCreds } = await useMultiFileAuthState(path.join(__dirname, 'auth_info'));
  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'warn' }),
  });
  // Socket pronto: /pair passa a gerar código de pareamento.
  sockRef = sock;

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) {
      await generateQrFile(qr, QR_PATH);
      console.log(`[vortex-bot] QR salvo em ${QR_PATH} — escaneie no WhatsApp > Aparelhos conectados`);
    }
    if (connection === 'open') {
      whatsappConnected = true;
      console.log('[vortex-bot] WhatsApp conectado.');
      if (fs.existsSync(QR_PATH)) fs.unlinkSync(QR_PATH);
    }
    if (connection === 'close') {
      whatsappConnected = false;
      const code = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = code !== DisconnectReason.loggedOut && attempt < 5;
      console.log(`[vortex-bot] Conexão fechada (code ${code}). Tentativa ${attempt}/5. Reconectar: ${shouldReconnect}`);
      if (shouldReconnect) setTimeout(() => start(attempt + 1), 5000);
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
}

start().catch((err) => {
  console.error('[vortex-bot] Falha ao iniciar:', err);
  process.exit(1);
});
