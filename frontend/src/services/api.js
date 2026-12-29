// Cliente HTTP do backend. Todas as chamadas passam por `request`,
// que injeta o token e transforma respostas de erro em ApiError.

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

const TOKEN_KEY = 'rpgToken';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// Chamado quando o backend recusa o token (vencido ou inválido).
let onUnauthorized = null;
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

const STATUS_MESSAGES = {
  413: 'Os dados ficaram grandes demais para o servidor. Use uma imagem menor.',
};

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Não foi possível falar com o servidor. Ele está ligado?', 0);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // 401 = sem token, 403 = token inválido ou vencido (middleware autenticarToken).
    if (auth && token && (res.status === 401 || res.status === 403)) onUnauthorized?.();
    throw new ApiError(data.message || STATUS_MESSAGES[res.status] || `Erro ${res.status}`, res.status);
  }
  return data;
}

export const auth = {
  login: (identificador, senha) => request('/login', { method: 'POST', body: { identificador, senha }, auth: false }),
  cadastro: (payload) => request('/cadastro', { method: 'POST', body: payload, auth: false }),
  me: () => request('/me'),
};

export const personagens = {
  listar: () => request('/personagens'),
  buscar: (id) => request(`/personagens/${id}`),
  criar: (payload) => request('/personagens', { method: 'POST', body: payload }),
  editar: (id, payload) => request(`/personagens/${id}`, { method: 'PUT', body: payload }),
  deletar: (id) => request(`/personagens/${id}`, { method: 'DELETE' }),
};
