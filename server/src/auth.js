// =====================================================================
//  АВТОРИЗАЦІЯ (Студент 3 — Backend)
//  • Гостьовий акаунт створюється одним кліком (10 000 ₴ демо).
//  • Реєстрація: нікнейм + пароль. Пароль НЕ зберігається відкрито —
//    лише хеш scrypt із випадковою «сіллю».
//  • Після входу клієнт отримує токен і надсилає його в заголовку
//    Authorization: Bearer <token>.
// =====================================================================
import crypto from 'node:crypto';
import { Router } from 'express';
import { db, save, findUserByName } from './db.js';
import { START_BALANCE } from './economy.js';

const SESSION_TTL = 1000 * 60 * 60 * 24 * 30; // 30 днів

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function checkPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
}

export function newUser(name, guest) {
  const id = crypto.randomUUID();
  const user = {
    id, name, guest, createdAt: Date.now(),
    balance: START_BALANCE, xp: 0, inventory: [],
    stats: { casesOpened: 0, spent: 0, won: 0, sold: 0, bestDrop: null, upgradesWon: 0, upgradesLost: 0, contracts: 0, battlesWon: 0, battlesPlayed: 0, resets: 0 },
    bonusAt: 0
  };
  db.users[id] = user;
  return user;
}

function createSession(user) {
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = { userId: user.id, expires: Date.now() + SESSION_TTL };
  save();
  return token;
}

/** Що бачить клієнт про користувача (без хешу пароля). */
export function publicUser(user) {
  const { passHash, ...rest } = user;
  return rest;
}

/** Middleware: знаходить користувача за токеном (або повертає 401). */
export function requireUser(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const session = token && db.sessions[token];
  if (!session || session.expires < Date.now() || !db.users[session.userId]) {
    return res.status(401).json({ error: 'Потрібно увійти в акаунт' });
  }
  req.user = db.users[session.userId];
  req.token = token;
  next();
}

// ---- простий захист від перебору паролів: 12 спроб за хвилину з однієї IP ----
const attempts = new Map();
function rateLimit(req, res, next) {
  const key = req.ip;
  const now = Date.now();
  const list = (attempts.get(key) || []).filter(t => now - t < 60_000);
  list.push(now);
  attempts.set(key, list);
  if (list.length > 12) return res.status(429).json({ error: 'Забагато спроб. Зачекайте хвилину.' });
  next();
}

const NAME_RE = /^[\p{L}\p{N}_\-. ]{3,16}$/u;
function validate(name, password) {
  if (typeof name !== 'string' || !NAME_RE.test(name.trim())) return 'Нікнейм: 3–16 символів (літери, цифри, _ - .)';
  if (typeof password !== 'string' || password.length < 6 || password.length > 64) return 'Пароль: від 6 до 64 символів';
  return null;
}

export const authRouter = Router();

authRouter.post('/guest', rateLimit, (req, res) => {
  let name;
  do name = `Гравець-${crypto.randomInt(1000, 9999)}`; while (findUserByName(name));
  const user = newUser(name, true);
  res.json({ token: createSession(user), user: publicUser(user) });
});

authRouter.post('/register', rateLimit, (req, res) => {
  const { name, password } = req.body || {};
  const err = validate(name, password);
  if (err) return res.status(400).json({ error: err });
  if (findUserByName(name)) return res.status(409).json({ error: 'Такий нікнейм уже зайнятий' });

  // Якщо гравець уже грав як гість — «перетворюємо» гостя на повноцінний акаунт і зберігаємо прогрес.
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const session = token && db.sessions[token];
  let user = session && db.users[session.userId];
  if (user && user.guest) {
    user.name = name.trim();
    user.guest = false;
  } else {
    user = newUser(name.trim(), false);
  }
  user.passHash = hashPassword(password);
  save();
  res.json({ token: createSession(user), user: publicUser(user) });
});

authRouter.post('/login', rateLimit, (req, res) => {
  const { name, password } = req.body || {};
  const user = typeof name === 'string' ? findUserByName(name) : null;
  if (!user || !user.passHash || typeof password !== 'string' || !checkPassword(password, user.passHash)) {
    return res.status(401).json({ error: 'Невірний нікнейм або пароль' });
  }
  res.json({ token: createSession(user), user: publicUser(user) });
});

authRouter.post('/logout', requireUser, (req, res) => {
  delete db.sessions[req.token];
  save();
  res.json({ ok: true });
});

authRouter.get('/me', requireUser, (req, res) => res.json({ user: publicUser(req.user) }));
