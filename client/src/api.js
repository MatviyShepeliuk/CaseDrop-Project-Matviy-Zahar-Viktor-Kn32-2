// =====================================================================
//  КЛІЄНТ API (Студент 3 — зв'язок фронтенду з Node.js-сервером)
//  Один об'єкт `api` з методами для кожного маршруту сервера.
//  Токен сесії зберігається в localStorage і додається до запитів.
// =====================================================================
const TOKEN_KEY = 'cs2drop_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = token => (token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY));

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError('Немає з’єднання з сервером. Перевірте інтернет.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `Помилка сервера (${res.status})`, res.status);
  return data;
}

const post = (path, body = {}) => request(path, { method: 'POST', body });

export const api = {
  // каталог і довідкові дані
  catalog: () => request('/catalog'),
  config: () => request('/config'),
  stats: () => request('/stats'),
  live: () => request('/live'),
  leaderboard: () => request('/leaderboard'),
  // акаунт
  me: () => request('/auth/me'),
  guest: () => post('/auth/guest'),
  login: (name, password) => post('/auth/login', { name, password }),
  register: (name, password) => post('/auth/register', { name, password }),
  logout: () => post('/auth/logout'),
  // гра
  openCase: (caseId, count) => post(`/cases/${encodeURIComponent(caseId)}/open`, { count }),
  sell: uids => post('/inventory/sell', { uids }),
  sellAll: () => post('/inventory/sell', { all: true }),
  upgrade: (uids, targetSkinId, targetWear) => post('/upgrade', { uids, targetSkinId, targetWear }),
  contract: uids => post('/contract', { uids }),
  battle: (caseIds, mode) => post('/battle', { caseIds, mode }),
  bonus: () => post('/bonus'),
  reset: () => post('/reset')
};

/** Підписка на live-стрічку дропів (Server-Sent Events). Повертає функцію відписки. */
export function subscribeLive(onDrop) {
  const es = new EventSource('/api/live/stream');
  es.onmessage = e => {
    try { onDrop(JSON.parse(e.data)); } catch { /* ігноруємо пошкоджені повідомлення */ }
  };
  return () => es.close();
}
