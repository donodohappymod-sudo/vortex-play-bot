// Vortex Play TV — WhatsApp bot via Baileys (WhatsApp Web, QR login).
// Free, no paid platform. Run: npm install && npm start
// Scan the QR in qr.png (or terminal) with WhatsApp > Aparelhos conectados.
// Session is stored in ./auth_info (gitignored). Never commit it.
const fs = require('fs');
const path = require('path');
const pino = require('pino');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const { getReply } = require('./src/replies');
const { generateQrFile } = require('./src/qr');

const QR_PATH = path.join(__dirname, 'qr.png');

async function start(attempt = 1) {
  const { state, saveCreds } = await useMultiFileAuthState(path.join(__dirname, 'auth_info'));
  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'warn' }),
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) {
      await generateQrFile(qr, QR_PATH);
      console.log(`[vortex-bot] QR salvo em ${QR_PATH} — escaneie no WhatsApp > Aparelhos conectados`);
    }
    if (connection === 'open') {
      console.log('[vortex-bot] WhatsApp conectado.');
      if (fs.existsSync(QR_PATH)) fs.unlinkSync(QR_PATH);
    }
    if (connection === 'close') {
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
