// Seven TV (Sigma v4.2) panel integration — Vortex Play TV.
// Working today: the ChatBot test link (no login needed).
// Revenda API: NOT yet documented in this project — see panel/README.md
// and docs/DISCOVERY.md. Never hardcode panel login/password or API keys.
// Env: SEVENTV_API_URL, SEVENTV_API_KEY, SEVENTV_API_TEST_ENDPOINT,
//      SEVENTV_API_CUSTOMER_ENDPOINT, SEVENTV_API_RENEW_ENDPOINT
const cfg = require('../src/config');

function panelConfig() {
  return {
    baseUrl: process.env.SEVENTV_API_URL || 'https://seventvpainel.top',
    apiKey: process.env.SEVENTV_API_KEY || '',
    testEndpoint: process.env.SEVENTV_API_TEST_ENDPOINT || '',
    customerEndpoint: process.env.SEVENTV_API_CUSTOMER_ENDPOINT || '',
    renewEndpoint: process.env.SEVENTV_API_RENEW_ENDPOINT || '',
    dryRun: process.env.SEVENTV_DRY_RUN !== 'false',
  };
}

function buildTestPayload({ phone, device, name } = {}) {
  return {
    server: 'P2P',
    plan: 'TESTE COMPLETO IPTV 6H',
    testHours: 6,
    phone: phone || null,
    device: device || null,
    name: name || null,
    costCredits: 0,
    // The panel generates username/password automatically on creation.
  };
}

function buildCustomerPayload({ phone, name, planMonths, whatsapp } = {}) {
  const costs = { 1: 20, 3: 50, 6: 90, 12: 150 };
  return {
    server: 'P2P',
    planMonths: planMonths || 1,
    costBrl: costs[planMonths] ?? null,
    phone: phone || null,
    whatsapp: whatsapp || phone || null,
    name: name || null,
  };
}

// Dry-run only: shows exactly what WOULD be sent, creates nothing.
function createTestDryRun(customer) {
  return {
    status: 'dry-run',
    action: 'createTest6h',
    testLink: cfg.testLink,
    payload: buildTestPayload(customer),
    note: 'Nada foi criado. O bot hoje envia o link de teste do ChatBot ao cliente.',
  };
}

function createCustomerDryRun(customer) {
  return {
    status: 'dry-run',
    action: 'createCustomer',
    payload: buildCustomerPayload(customer),
    note: 'Nada foi criado. Sem a API de Revenda ativada, criar cliente é manual no painel.',
  };
}

// Real call — only runs when endpoint + key are configured AND dry-run is off.
// If the endpoint is unknown, it refuses instead of guessing a URL.
async function postJson(url, apiKey, payload) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = { raw: text }; }
  if (!res.ok) throw new Error(`Seven TV API ${res.status}: ${JSON.stringify(data)}`);
  return data;
}

async function createTest(customer) {
  const c = panelConfig();
  if (c.dryRun || !c.apiKey || !c.testEndpoint) {
    return { ...createTestDryRun(customer), pending: 'SEVENTV_API_KEY e SEVENTV_API_TEST_ENDPOINT (ver panel/README.md)' };
  }
  return postJson(`${c.baseUrl}${c.testEndpoint}`, c.apiKey, buildTestPayload(customer));
}

async function createCustomer(customer) {
  const c = panelConfig();
  if (c.dryRun || !c.apiKey || !c.customerEndpoint) {
    return { ...createCustomerDryRun(customer), pending: 'SEVENTV_API_KEY e SEVENTV_API_CUSTOMER_ENDPOINT (ver panel/README.md)' };
  }
  return postJson(`${c.baseUrl}${c.customerEndpoint}`, c.apiKey, buildCustomerPayload(customer));
}

// Fallback manual: text to forward to Miguel so he creates the test in the panel.
function notifyMiguelForManualTest({ phone, device, name, time } = {}) {
  return [
    '🧩 Teste manual — criar no painel Seven TV',
    '',
    `Cliente: ${name || '(sem nome)'}`,
    `WhatsApp: ${phone || '(sem número)'}`,
    `Aparelho: ${device || '(não informado)'}`,
    `Pedido em: ${time || new Date().toISOString()}`,
    '',
    'Painel: Adicionar Cliente > Servidor P2P > Plano Teste 6h > Salvar.',
    'O painel gera usuário e senha automaticamente. Teste não consome créditos.',
  ].join('\n');
}

module.exports = {
  panelConfig, buildTestPayload, buildCustomerPayload,
  createTestDryRun, createCustomerDryRun, createTest, createCustomer,
  notifyMiguelForManualTest,
};
