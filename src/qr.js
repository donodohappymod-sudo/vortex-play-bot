// QR image generation (used by index.js when Baileys emits a QR string).
const QRCode = require('qrcode');

async function generateQrFile(qrText, outPath) {
  await QRCode.toFile(outPath, qrText, { width: 512 });
  return outPath;
}

module.exports = { generateQrFile };
