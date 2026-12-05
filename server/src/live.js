// =====================================================================
//  LIVE-СТРІЧКА ДРОПІВ (Студент 3 — Backend)
//  Технологія Server-Sent Events (SSE): браузер відкриває одне
//  довге HTTP-з'єднання, і сервер «проштовхує» нові дропи всім гравцям
//  у реальному часі. Щоб стрічка не була порожньою, боти (позначені 🤖)
//  час від часу відкривають кейси.
// =====================================================================
import { cases, rollCase } from './catalog.js';
import { createInstance, random } from './economy.js';

const clients = new Set();
const history = [];
const MAX_HISTORY = 30;

const BOT_NAMES = ['s1mple_fan', 'b1t_lover', 'ZywOo_UA', 'Kozak', 'electroNic', 'NaViGator', 'HeadshotHero', 'Ace_Lviv',
  'clutch_king', 'flick_master', 'ПанКалаш', 'Snajper_UA', 'Molotov', 'eco_round', 'retake', 'Мирон_AWP', 'smoke_crossed', 'B-site'];

/**
 * Додає дроп у стрічку. delay — затримка в мс, щоб гравець не побачив свій
 * виграш у стрічці раніше, ніж зупиниться його рулетка.
 */
export function pushDrop({ user, bot = false, skin, item, caseObj, source = 'case', delay = 0 }) {
  if (delay > 0) {
    setTimeout(() => pushDrop({ user, bot, skin, item, caseObj, source }), delay);
    return;
  }
  const entry = {
    id: item.uid,
    at: Date.now(),
    user, bot, source,
    skinId: skin.id,
    wear: item.wear,
    stattrak: item.stattrak,
    price: item.price,
    caseId: caseObj?.id || null,
    caseName: caseObj?.name || null
  };
  history.unshift(entry);
  history.length = Math.min(history.length, MAX_HISTORY);
  const msg = `data: ${JSON.stringify(entry)}\n\n`;
  for (const res of clients) res.write(msg);
}

export function liveHistory() {
  return history;
}

/** Express-обробник для /api/live/stream */
export function liveStream(req, res) {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  res.flushHeaders();
  res.write('retry: 5000\n\n');
  clients.add(res);
  const ping = setInterval(() => res.write(': ping\n\n'), 25_000);
  req.on('close', () => {
    clearInterval(ping);
    clients.delete(res);
  });
}

export const onlineCount = () => clients.size;

/** Боти відкривають «звичайні» кейси (дешевші за 400 ₴) кожні 3–8 секунд. */
const botCases = cases.filter(c => c.price <= 40000);
function botTick() {
  if (clients.size > 0 || history.length < 12) {
    const caseObj = botCases[Math.floor(random() * botCases.length)];
    const skin = rollCase(caseObj);
    const item = createInstance(skin);
    pushDrop({ user: BOT_NAMES[Math.floor(random() * BOT_NAMES.length)], bot: true, skin, item, caseObj });
  }
  setTimeout(botTick, 3000 + random() * 5000);
}
botTick();
