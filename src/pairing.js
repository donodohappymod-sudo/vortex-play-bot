// Pareamento do WhatsApp por código (pairing code) — Baileys.
// O Miguel digita o telefone, o bot gera um código e ele digita esse
// código no WhatsApp: Aparelhos conectados > Vincular um aparelho >
// Vincular com número de telefone. Alternativa ao QR (/qr).
// Nada aqui conecta no WhatsApp de verdade: requestPairingCode recebe
// o socket já criado (index.js) e só chama sock.requestPairingCode.

/**
 * Normaliza um telefone brasileiro para o formato que o Baileys espera:
 * só dígitos, com DDI 55 (ex.: "61 99878-7982" => "5561998787982").
 *
 * Aceita: com/sem DDI 55, com/sem "+55", com/sem o 9 do celular,
 * com espaços, parênteses e traço. Rejeita o resto com erro em pt-BR.
 *
 * @param {string} phone Telefone digitado pelo usuário.
 * @returns {string} Telefone normalizado (12 ou 13 dígitos, começando com 55).
 * @throws {Error} Mensagem em pt-BR quando o telefone é inválido.
 */
function normalizePhone(phone) {
  if (phone === undefined || phone === null) {
    throw new Error('Informe o número do WhatsApp (ex.: 61 99878-7982).');
  }
  let digits = String(phone).replace(/\D/g, '');

  // Prefixo de discagem nacional "0" (ex.: 061 99878-7982).
  if (digits.startsWith('0')) {
    digits = digits.replace(/^0+/, '');
  }

  if (digits.length === 0) {
    throw new Error('Informe o número do WhatsApp (ex.: 61 99878-7982).');
  }

  // Já vem com DDI 55: 55 + DDD (2) + número (8 ou 9 dígitos).
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    // DDD não pode começar com 0.
    if (digits[2] === '0') {
      throw new Error('DDD inválido. Confira o número e tente de novo (ex.: 61 99878-7982).');
    }
    return digits;
  }

  // Sem DDI: DDD (2) + número (8 ou 9 dígitos) => acrescenta o 55.
  if (digits.length === 10 || digits.length === 11) {
    if (digits[0] === '0') {
      throw new Error('DDD inválido. Confira o número e tente de novo (ex.: 61 99878-7982).');
    }
    return `55${digits}`;
  }

  throw new Error(
    'Número inválido. Use DDD + número, com ou sem o 55 (ex.: 61 99878-7982 ou 5561998787982).'
  );
}

/**
 * Pede o código de pareamento ao Baileys para um telefone.
 *
 * @param {object} sock Socket do Baileys já criado (index.js).
 * @param {string} phone Telefone digitado pelo usuário (qualquer formato aceito).
 * @returns {Promise<{phone: string, code: string}>} Telefone normalizado e código.
 * @throws {Error} Mensagem em pt-BR se o socket não estiver pronto ou o
 *   Baileys não suportar o método.
 */
async function requestPairingCode(sock, phone) {
  const normalized = normalizePhone(phone);
  if (!sock) {
    throw new Error('O bot ainda está iniciando. Aguarde alguns segundos e tente de novo.');
  }
  if (typeof sock.requestPairingCode !== 'function') {
    throw new Error(
      'Este bot não suporta código de pareamento. Use o QR em /qr para conectar o WhatsApp.'
    );
  }
  let code;
  try {
    code = await sock.requestPairingCode(normalized);
  } catch (err) {
    // Erros do Baileys chegam em inglês e sem contexto; traduz os comuns.
    const raw = String((err && err.message) || err || '');
    if (/connection closed/i.test(raw)) {
      throw new Error(
        'O WhatsApp não está conectado no momento. Aguarde o bot reconectar e tente de novo.'
      );
    }
    if (/timeout|timed out|408/i.test(raw)) {
      throw new Error('Tempo esgotado ao falar com o WhatsApp. Tente de novo em alguns segundos.');
    }
    throw new Error(`Não foi possível gerar o código (${raw || 'erro do WhatsApp'}). Tente de novo.`);
  }
  if (!code) {
    throw new Error('O WhatsApp não devolveu o código. Tente de novo em alguns segundos.');
  }
  return { phone: normalized, code: String(code) };
}

module.exports = { normalizePhone, requestPairingCode };
