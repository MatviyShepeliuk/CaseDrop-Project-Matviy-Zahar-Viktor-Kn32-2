// =====================================================================
//  БАЗА ДАНИХ (Студент 3 — Backend)
//  Проста файлова БД у форматі JSON: усі дані тримаються в пам'яті,
//  а на диск записуються з невеликою затримкою (debounce) і «атомарно»
//  (спершу у тимчасовий файл, потім перейменування) — так файл
//  ніколи не залишиться напівзаписаним.
// =====================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const empty = () => ({ users: {}, sessions: {}, globalStats: { casesOpened: 0, totalWon: 0 } });

function load() {
  try {
    if (fs.existsSync(DB_FILE)) return { ...empty(), ...JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) };
  } catch (err) {
    console.error('⚠ Не вдалося прочитати db.json, створюю нову БД:', err.message);
  }
  return empty();
}

export const db = load();

let timer = null;
/** Позначає, що дані змінились; запис на диск відбудеться за 400 мс. */
export function save() {
  clearTimeout(timer);
  timer = setTimeout(flush, 400);
}

export function flush() {
  clearTimeout(timer);
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, DB_FILE);
}

// Зберігаємо дані при зупинці сервера.
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    try { flush(); } finally { process.exit(0); }
  });
}

export function findUserByName(name) {
  const lower = name.trim().toLowerCase();
  return Object.values(db.users).find(u => u.name.toLowerCase() === lower) || null;
}
