// =====================================================================
//  ЕКОНОМІКА САЙТУ (Студент 3 — Backend)
//  Рідкості, зношення (float), ціни, генератор випадкових чисел.
//  Усі гроші зберігаються в КОПІЙКАХ (цілі числа), щоб уникнути
//  похибок типу 0.1 + 0.2 = 0.30000000000000004.
// =====================================================================
import crypto from 'node:crypto';

/** Рідкості предметів CS2 (порядок важливий для контрактів). */
export const TIERS = {
  consumer:   { order: 0, name: 'Ширвжиток',         color: '#b0c3d9' },
  industrial: { order: 1, name: 'Промислова якість', color: '#5e98d9' },
  milspec:    { order: 2, name: 'Армійська якість',  color: '#4b69ff' },
  restricted: { order: 3, name: 'Заборонене',        color: '#8847ff' },
  classified: { order: 4, name: 'Засекречене',       color: '#d32ce6' },
  covert:     { order: 5, name: 'Таємне',            color: '#eb4b4b' },
  rare:       { order: 6, name: '★ Рідкісний',       color: '#e4ae39' },
  contraband: { order: 7, name: 'Контрабанда',       color: '#e4ae39' }
};

/** Офіційні шанси випадіння в кейсах CS2 (у відсотках). */
export const CASE_ODDS = {
  milspec: 79.92,
  restricted: 15.98,
  classified: 3.2,
  covert: 0.64,
  rare: 0.26
};

/** Зношення: межі float та множник ціни. */
export const WEARS = [
  { code: 'FN', name: 'Прямо з заводу',          from: 0.00, to: 0.07, mult: 1.00 },
  { code: 'MW', name: 'Після мінімального використання', from: 0.07, to: 0.15, mult: 0.78 },
  { code: 'FT', name: 'Після польових випробувань', from: 0.15, to: 0.38, mult: 0.58 },
  { code: 'WW', name: 'Зношене',                  from: 0.38, to: 0.45, mult: 0.50 },
  { code: 'BS', name: 'Загартоване в боях',       from: 0.45, to: 1.00, mult: 0.44 }
];

export const STATTRAK_CHANCE = 0.10;
export const STATTRAK_MULT = 1.6;
export const START_BALANCE = 10_000_00; // 10 000 ₴ у копійках

/** Криптографічно стійке випадкове число в [0, 1). */
export function random() {
  return crypto.randomInt(0, 2 ** 47) / 2 ** 47;
}

/** Вибір елемента масиву з урахуванням ваги (weight). */
export function weightedPick(entries, getWeight = e => e.weight) {
  const total = entries.reduce((s, e) => s + getWeight(e), 0);
  let roll = random() * total;
  for (const e of entries) {
    roll -= getWeight(e);
    if (roll < 0) return e;
  }
  return entries[entries.length - 1];
}

export function wearByFloat(float) {
  return WEARS.find(w => float >= w.from && float < w.to) || WEARS[WEARS.length - 1];
}

/** Середній множник зношення для діапазону float (рівномірний розподіл). */
export function expectedWearMult(minF, maxF) {
  if (minF < 0) return 1; // предмет без зношення (ванільний ніж)
  const span = Math.max(1e-6, maxF - minF);
  let sum = 0;
  for (const w of WEARS) {
    const a = Math.max(minF, w.from);
    const b = Math.min(maxF, w.to);
    if (b > a) sum += ((b - a) / span) * w.mult;
  }
  return sum || 1;
}

/** Ціна конкретного екземпляра (копійки). */
export function instancePrice(skin, wearCode, stattrak) {
  const wear = WEARS.find(w => w.code === wearCode);
  const mult = (wear ? wear.mult : 1) * (stattrak ? STATTRAK_MULT : 1);
  return Math.max(100, Math.round(skin.price * mult));
}

/** Середня (очікувана) ціна предмета при випадінні — для розрахунку ціни кейса. */
export function expectedPrice(skin) {
  const st = skin.stattrak ? 1 + STATTRAK_CHANCE * (STATTRAK_MULT - 1) : 1;
  return skin.price * expectedWearMult(skin.minFloat, skin.maxFloat) * st;
}

/** Створює новий предмет інвентаря з конкретним float, якістю та StatTrak. */
export function createInstance(skin, opts = {}) {
  let float = null;
  let wear = null;
  if (skin.minFloat >= 0) {
    float = opts.float ?? skin.minFloat + random() * (skin.maxFloat - skin.minFloat);
    float = Math.min(skin.maxFloat, Math.max(skin.minFloat, float));
    wear = wearByFloat(float).code;
  }
  const stattrak = opts.stattrak ?? (skin.stattrak && random() < STATTRAK_CHANCE);
  return {
    uid: crypto.randomUUID(),
    skinId: skin.id,
    float: float === null ? null : Number(float.toFixed(6)),
    wear,
    stattrak,
    price: instancePrice(skin, wear, stattrak),
    obtainedAt: Date.now()
  };
}

/** Округлення ціни кейса до «гарного» значення. */
export function nicePrice(kop) {
  const uah = kop / 100;
  let step = 1;
  if (uah > 50) step = 5;
  if (uah > 300) step = 10;
  if (uah > 1500) step = 50;
  if (uah > 6000) step = 100;
  return Math.max(step, Math.round(uah / step) * step) * 100;
}
