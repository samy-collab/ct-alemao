/**
 * Cliente HTTP: envia cookies httpOnly, injeta o token CSRF (double-submit) e
 * renova a sessão uma única vez quando o access token expira.
 */
export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const BASE = '/api';
const readCookie = (name) =>
  document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.split('=')[1] ?? '';

let refreshing = null;
let onSessionExpired = () => {};
export const setSessionExpiredHandler = (fn) => { onSessionExpired = fn; };

async function ensureCsrf() {
  if (!readCookie('ct_csrf')) await fetch(`${BASE}/auth/csrf`, { credentials: 'same-origin' });
  return readCookie('ct_csrf');
}

async function raw(method, path, body) {
  const headers = {};
  const init = { method, credentials: 'same-origin', headers };
  if (method !== 'GET') headers['X-CSRF-Token'] = await ensureCsrf();
  if (body instanceof FormData) init.body = body;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  return fetch(`${BASE}${path}`, init);
}

function refreshSession() {
  // invariant: concurrent 401s share one refresh, because each refresh token is single-use.
  refreshing ??= raw('POST', '/auth/refresh').then((r) => r.ok).finally(() => { refreshing = null; });
  return refreshing;
}

export async function request(method, path, body) {
  let res = await raw(method, path, body);
  if (res.status === 401 && !path.startsWith('/auth/')) {
    if (await refreshSession()) res = await raw(method, path, body);
    else onSessionExpired();
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'Falha na comunicação com o servidor.', data.details);
  return data;
}

const qs = (params = {}) => {
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return entries.length ? `?${new URLSearchParams(entries)}` : '';
};

export const http = {
  get: (path, params) => request('GET', `${path}${qs(params)}`),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  del: (path, params) => request('DELETE', `${path}${qs(params)}`),
};
