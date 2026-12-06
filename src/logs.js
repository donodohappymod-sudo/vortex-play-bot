// Los Bot — registro de eventos em memória (últimos 200).
// O painel /admin/logs mostra estes eventos. Não substitui os logs do
// Docker no VPS (`docker compose logs -f`) nem do Render — é o que
// aconteceu desde que este processo subiu.
const MAX_LOGS = 200;
const entries = [];

function push(level, message) {
  const line = {
    at: new Date().toISOString(),
    level: level || 'info',
    message: String(message || ''),
  };
  entries.push(line);
  if (entries.length > MAX_LOGS) entries.splice(0, entries.length - MAX_LOGS);
  return line;
}

function info(message) { return push('info', message); }
function warn(message) { return push('warn', message); }
function error(message) { return push('error', message); }

function recent(limit = 100) {
  const n = Math.max(1, Math.min(MAX_LOGS, Number(limit) || 100));
  return entries.slice(-n).reverse();
}

function clear() { entries.length = 0; }

module.exports = { push, info, warn, error, recent, clear, MAX_LOGS };
