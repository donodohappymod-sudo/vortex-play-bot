// Reconexão do WhatsApp (Baileys) — lógica pura, testável.
// BUG CORRIGIDO (2026-12-05): o index.js antigo só tentava reconectar
// 5 vezes e depois parava para sempre — o bot ficava com
// whatsapp=not-connected até o próximo deploy, e o /pair passava a
// falhar ("socket desconectado") porque não havia socket vivo.
// Agora a reconexão é ilimitada, com backoff, e o /pair recria o
// socket antes de gerar o código (ver index.js: ensureSocket).

// Backoff exponencial, limitado a 60s: 5s, 10s, 20s, 40s, 60s, 60s...
// attempt é 1-based (1ª tentativa de reconexão = 5s).
function nextBackoffMs(attempt) {
  const n = Math.max(1, Math.floor(Number(attempt) || 1));
  return Math.min(60000, 5000 * Math.pow(2, n - 1));
}

// O Baileys usa o statusCode do erro de desconexão. loggedOut (401)
// significa que a sessão foi invalidada no celular (ex.: o número foi
// desconectado em Aparelhos conectados): reconectar com a mesma sessão
// não adianta — é preciso apagar auth_info e parear de novo.
function isLoggedOut(statusCode) {
  return Number(statusCode) === 401;
}

// Deve tentar reconectar com a MESMA sessão? Sim, sempre — exceto
// quando a sessão foi invalidada (loggedOut, 401): aí reconectar com a
// mesma sessão não adianta, e o index.js apaga auth_info e recomeça
// do zero (sessão nova, novo QR/código), o que também é uma reconexão.
function shouldReconnect(statusCode) {
  return !isLoggedOut(statusCode);
}

module.exports = { nextBackoffMs, isLoggedOut, shouldReconnect };
