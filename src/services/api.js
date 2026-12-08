import { MOCK_ADMIN_DATA, MOCK_CATALOGO } from '../data/mockData';
import { onlyDigits, parseNumber } from '../utils/format';

export const API_URL =
  'https://script.google.com/macros/s/AKfycbyOTzRouwISC4U02lhf6pys1Br9gR1hQ-8OQjnry8mbrKfHUMFwZZJ-WUU9XxTX02sL6A/exec';

const STORAGE_API_KEY = 'delicias_jane_custom_api_url';

export function getActiveApiUrl() {
  try {
    const custom = localStorage.getItem(STORAGE_API_KEY);
    if (custom && custom.trim()) return custom.trim();
  } catch {
    // ignore
  }
  return API_URL;
}

export function setCustomApiUrl(url) {
  try {
    if (!url || !url.trim() || url.trim() === API_URL) {
      localStorage.removeItem(STORAGE_API_KEY);
    } else {
      localStorage.setItem(STORAGE_API_KEY, url.trim());
    }
  } catch {
    // ignore
  }
}

export function isMockMode() {
  const url = getActiveApiUrl();
  return !url || url === 'COLE_AQUI_A_URL_DO_SEU_APPS_SCRIPT';
}

async function apiGet(params) {
  const baseUrl = getActiveApiUrl();
  const query = new URLSearchParams({
    ...params,
    _t: String(Date.now()),
  }).toString();
  const separator = baseUrl.includes('?') ? '&' : '?';
  const res = await fetch(`${baseUrl}${separator}${query}`, {
    method: 'GET',
    cache: 'no-store',
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`Erro HTTP ${res.status} ao comunicar com a loja.`);
  }
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Não foi possível conectar agora. Tente novamente em instantes.');
  }
}

async function apiPost(payload) {
  const baseUrl = getActiveApiUrl();
  const res = await fetch(baseUrl, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Erro HTTP ${res.status} ao enviar dados.`);
  }
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Não foi possível concluir agora. Tente novamente em instantes.');
  }
}

// ==========================================
// ENDPOINTS PÚBLICOS (CLIENTE)
// ==========================================

export async function getCatalogo() {
  if (isMockMode()) {
    return { ...MOCK_CATALOGO, _mock: true };
  }
  return apiGet({ action: 'getCatalogo' });
}

export async function buscarCliente(whatsapp) {
  const digits = onlyDigits(whatsapp);
  if (!digits || digits.length < 10) {
    return { status: 'erro', mensagem: 'WhatsApp incompleto' };
  }
  if (isMockMode()) {
    return { status: 'erro', mensagem: 'Modo demonstração' };
  }
  return apiGet({ action: 'buscarCliente', whatsapp: digits });
}

export async function validarCupom(codigo, subtotal) {
  const clean = String(codigo || '').trim().toUpperCase();
  if (!clean) {
    return { status: 'erro', mensagem: 'Informe um código de cupom.' };
  }
  if (isMockMode()) {
    if (clean === 'JANE10') {
      const sub = parseNumber(subtotal);
      if (sub < 40) {
        return { status: 'erro', mensagem: 'Pedido mínimo de R$ 40,00 para este cupom.' };
      }
      return {
        status: 'sucesso',
        codigo: 'JANE10',
        tipo: 'PERCENTUAL',
        desconto: Number((sub * 0.1).toFixed(2)),
      };
    }
    return { status: 'erro', mensagem: 'Cupom inválido ou expirado.' };
  }
  return apiGet({
    action: 'validarCupom',
    codigo: clean,
    subtotal: String(parseNumber(subtotal)),
  });
}

export async function criarPedido(dados) {
  if (isMockMode()) {
    return {
      status: 'sucesso',
      idPedido: `DJ-${Math.floor(1000 + Math.random() * 9000)}`,
    };
  }
  return apiPost({
    action: 'criarPedido',
    dados,
  });
}

// ==========================================
// ENDPOINTS ADMINISTRATIVOS (ÁREA DA JANE)
// ==========================================

export async function getAdminData(pin) {
  if (isMockMode()) {
    if (String(pin) === '1234') {
      return { ...MOCK_ADMIN_DATA, _mock: true };
    }
    return { status: 'erro', mensagem: 'PIN incorreto (use 1234 no modo demo).' };
  }
  return apiGet({ action: 'getAdminData', pin: String(pin) });
}

export async function adminAction(action, pin, dados, extraRootFields = {}) {
  if (isMockMode()) {
    return { status: 'sucesso', mensagem: 'Operação simulada no modo demonstração.' };
  }
  return apiPost({
    action,
    pin: String(pin),
    ...extraRootFields,
    dados,
  });
}

export async function testApiConnection(url) {
  const target = String(url || '').trim();
  if (!target) throw new Error('Informe uma URL válida.');
  const separator = target.includes('?') ? '&' : '?';
  const res = await fetch(`${target}${separator}action=getCatalogo&_t=${Date.now()}`, {
    method: 'GET',
    cache: 'no-store',
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`Falha HTTP ${res.status}`);
  const data = await res.json();
  if (!data || data.status === 'erro') {
    throw new Error(data?.mensagem || 'A API retornou erro.');
  }
  return data;
}
