// =====================================================================
//  ІГРОВІ МАРШРУТИ API (Студент 3 — Backend)
//  Уся логіка, що стосується грошей і шансів, виконується ТІЛЬКИ на
//  сервері — клієнт лише показує анімацію результату. Так гравець не
//  може «підкрутити» шанс або баланс через консоль браузера.
// =====================================================================
import { Router } from 'express';
import { db, save } from '../db.js';
import { requireUser, publicUser } from '../auth.js';
import { getCase, getSkin, rollCase, setIndex, skins } from '../catalog.js';
import { createInstance, instancePrice, random, weightedPick, WEARS, TIERS, START_BALANCE } from '../economy.js';
import { addXp, xpForSpend } from '../ranks.js';
import { pushDrop } from '../live.js';

export const gameRouter = Router();
gameRouter.use(requireUser);

const fail = (res, status, error) => res.status(status).json({ error });

/** Оновлює статистику «найкращий дроп» і суму виграшів. */
function registerDrop(user, item) {
  user.stats.won += item.price;
  if (!user.stats.bestDrop || item.price > user.stats.bestDrop.price) {
    user.stats.bestDrop = { skinId: item.skinId, price: item.price, wear: item.wear, stattrak: item.stattrak };
  }
}

/** Забирає предмети з інвентаря за списком uid (або повертає null, якщо чогось немає). */
function takeItems(user, uids) {
  if (!Array.isArray(uids) || !uids.length) return null;
  const set = new Set(uids);
  if (set.size !== uids.length) return null;
  const picked = user.inventory.filter(i => set.has(i.uid));
  if (picked.length !== uids.length) return null;
  return picked;
}
const removeItems = (user, items) => {
  const set = new Set(items.map(i => i.uid));
  user.inventory = user.inventory.filter(i => !set.has(i.uid));
};

// ---------------------------------------------------------------------
//  ВІДКРИТТЯ КЕЙСА: POST /api/cases/:id/open  { count: 1..5 }
// ---------------------------------------------------------------------
gameRouter.post('/cases/:id/open', (req, res) => {
  const user = req.user;
  const caseObj = getCase(req.params.id);
  const count = Number(req.body?.count ?? 1);
  if (!caseObj) return fail(res, 404, 'Кейс не знайдено');
  if (!Number.isInteger(count) || count < 1 || count > 5) return fail(res, 400, 'Можна відкрити від 1 до 5 кейсів');
  const cost = caseObj.price * count;
  if (user.balance < cost) return fail(res, 402, 'Недостатньо коштів на демо-рахунку');

  user.balance -= cost;
  user.stats.casesOpened += count;
  user.stats.spent += cost;
  db.globalStats.casesOpened += count;

  const drops = [];
  for (let i = 0; i < count; i++) {
    const skin = rollCase(caseObj);
    const item = createInstance(skin);
    item.source = caseObj.id;
    user.inventory.unshift(item);
    registerDrop(user, item);
    db.globalStats.totalWon += item.price;
    pushDrop({ user: user.name, skin, item, caseObj, delay: 7500 });
    drops.push(item);
  }
  const rankUp = addXp(user, xpForSpend(cost));
  save();
  res.json({ drops, rankUp, user: publicUser(user) });
});

// ---------------------------------------------------------------------
//  ПРОДАЖ: POST /api/inventory/sell  { uids: [...] }  або  { all: true }
// ---------------------------------------------------------------------
gameRouter.post('/inventory/sell', (req, res) => {
  const user = req.user;
  const items = req.body?.all ? [...user.inventory] : takeItems(user, req.body?.uids);
  if (!items || !items.length) return fail(res, 400, 'Предмети не знайдено в інвентарі');
  const total = items.reduce((s, i) => s + i.price, 0);
  removeItems(user, items);
  user.balance += total;
  user.stats.sold += total;
  save();
  res.json({ sold: items.length, total, user: publicUser(user) });
});

// ---------------------------------------------------------------------
//  АПГРЕЙД: POST /api/upgrade  { uids: [...], targetSkinId, targetWear }
//  Шанс = (вартість ставки / вартість цілі) × 92%, максимум 80%.
// ---------------------------------------------------------------------
export const UPGRADE_EDGE = 0.92;
export const UPGRADE_MAX = 80;

gameRouter.post('/upgrade', (req, res) => {
  const user = req.user;
  const { uids, targetSkinId, targetWear } = req.body || {};
  const items = takeItems(user, uids);
  const target = getSkin(targetSkinId);
  if (!items || items.length > 6) return fail(res, 400, 'Оберіть від 1 до 6 предметів для ставки');
  if (!target) return fail(res, 404, 'Ціль апгрейду не знайдено');

  const hasWear = target.minFloat >= 0;
  const wear = hasWear ? WEARS.find(w => w.code === targetWear) : null;
  if (hasWear && (!wear || wear.to <= target.minFloat || wear.from >= target.maxFloat)) return fail(res, 400, 'Ця якість недоступна для цілі');

  const stake = items.reduce((s, i) => s + i.price, 0);
  const targetPrice = instancePrice(target, wear?.code ?? null, false);
  const chance = (stake / targetPrice) * UPGRADE_EDGE * 100;
  if (chance > UPGRADE_MAX) return fail(res, 400, 'Ціль занадто дешева — оберіть дорожчий предмет');
  if (chance < 0.5) return fail(res, 400, 'Шанс менше 0,5% — оберіть дешевшу ціль');

  removeItems(user, items);
  const roll = random() * 100;
  const success = roll < chance;
  let item = null;
  if (success) {
    const lo = Math.max(target.minFloat, wear?.from ?? 0);
    const hi = Math.min(target.maxFloat, wear?.to ?? 1);
    item = createInstance(target, { stattrak: false, float: hasWear ? lo + random() * (hi - lo - 1e-6) : undefined });
    item.source = 'upgrade';
    user.inventory.unshift(item);
    registerDrop(user, item);
    user.stats.upgradesWon++;
    pushDrop({ user: user.name, skin: target, item, source: 'upgrade', delay: 5500 });
  } else {
    user.stats.upgradesLost++;
  }
  const rankUp = addXp(user, Math.round(xpForSpend(stake) / 2));
  save();
  res.json({ success, roll: Number(roll.toFixed(3)), chance: Number(chance.toFixed(3)), item, rankUp, user: publicUser(user) });
});

// ---------------------------------------------------------------------
//  КОНТРАКТ ОБМІНУ: POST /api/contract  { uids: [10 предметів] }
//  10 предметів однієї рідкості → 1 предмет наступної рідкості
//  з тих самих колекцій (як у справжній CS2).
// ---------------------------------------------------------------------
const CONTRACT_TIERS = ['consumer', 'industrial', 'milspec', 'restricted', 'classified'];

gameRouter.post('/contract', (req, res) => {
  const user = req.user;
  const items = takeItems(user, req.body?.uids);
  if (!items || items.length !== 10) return fail(res, 400, 'Потрібно рівно 10 предметів');
  const inSkins = items.map(i => getSkin(i.skinId));
  const tier = inSkins[0].tier;
  if (!CONTRACT_TIERS.includes(tier) || inSkins.some(s => s.tier !== tier)) {
    return fail(res, 400, 'Усі предмети мають бути однієї рідкості (від «Ширвжитку» до «Засекреченого»)');
  }
  const st = items[0].stattrak;
  if (items.some(i => i.stattrak !== st)) return fail(res, 400, 'Не можна змішувати StatTrak™ і звичайні предмети');

  const nextTier = Object.keys(TIERS).find(t => TIERS[t].order === TIERS[tier].order + 1);
  // Кожен вхідний предмет «голосує» за свої колекції.
  const pools = inSkins.flatMap(s => (s.sets || []).map(set => setIndex[set]?.[nextTier] || []).filter(p => p.length));
  let candidate;
  if (pools.length) {
    const pool = pools[Math.floor(random() * pools.length)];
    candidate = pool[Math.floor(random() * pool.length)];
  } else {
    const all = Object.values(skins).filter(s => s.tier === nextTier && s.type !== 'knife' && s.type !== 'gloves');
    candidate = all[Math.floor(random() * all.length)];
  }

  // Float результату = середній «нормалізований» float входів, перенесений у діапазон цілі.
  const norm = items.map((it, i) => {
    const s = inSkins[i];
    return it.float === null ? 0.5 : (it.float - s.minFloat) / Math.max(1e-6, s.maxFloat - s.minFloat);
  });
  const avg = norm.reduce((a, b) => a + b, 0) / norm.length;
  const outFloat = candidate.minFloat >= 0 ? candidate.minFloat + avg * (candidate.maxFloat - candidate.minFloat) : undefined;

  removeItems(user, items);
  const item = createInstance(candidate, { stattrak: st && candidate.stattrak, float: outFloat });
  item.source = 'contract';
  user.inventory.unshift(item);
  registerDrop(user, item);
  user.stats.contracts++;
  pushDrop({ user: user.name, skin: candidate, item, source: 'contract', delay: 2200 });
  const rankUp = addXp(user, 40);
  save();
  res.json({ item, inputValue: items.reduce((s, i) => s + i.price, 0), rankUp, user: publicUser(user) });
});

// ---------------------------------------------------------------------
//  БИТВА КЕЙСІВ: POST /api/battle  { caseIds: [...], mode }
//  Режими: 1v1, 1v1v1, 2v2, underdog (перемагає найменша сума).
// ---------------------------------------------------------------------
const BOT_NAMES = ['Bot Ivan', 'Bot Olena', 'Bot Taras', 'Bot Sofia', 'Bot Max', 'Bot Dana'];
const MODES = {
  '1v1': { teams: [[0], [1]] },
  underdog: { teams: [[0], [1]], lowestWins: true },
  '1v1v1': { teams: [[0], [1], [2]] },
  '2v2': { teams: [[0, 1], [2, 3]] }
};

gameRouter.post('/battle', (req, res) => {
  const user = req.user;
  const { caseIds, mode } = req.body || {};
  const cfg = MODES[mode];
  if (!cfg) return fail(res, 400, 'Невідомий режим битви');
  if (!Array.isArray(caseIds) || caseIds.length < 1 || caseIds.length > 5) return fail(res, 400, 'Оберіть від 1 до 5 кейсів');
  const caseList = caseIds.map(getCase);
  if (caseList.some(c => !c)) return fail(res, 404, 'Один із кейсів не знайдено');
  const cost = caseList.reduce((s, c) => s + c.price, 0);
  if (user.balance < cost) return fail(res, 402, 'Недостатньо коштів для входу в битву');

  const playerCount = cfg.teams.flat().length;
  const bots = [...BOT_NAMES].sort(() => random() - 0.5);
  const players = Array.from({ length: playerCount }, (_, i) => ({
    name: i === 0 ? user.name : bots[i - 1],
    bot: i !== 0,
    team: cfg.teams.findIndex(t => t.includes(i))
  }));

  user.balance -= cost;
  user.stats.spent += cost;
  user.stats.casesOpened += caseList.length;
  user.stats.battlesPlayed++;

  const rounds = caseList.map(c => ({
    caseId: c.id,
    drops: players.map(() => createInstance(rollCase(c)))
  }));
  const totals = players.map((_, p) => rounds.reduce((s, r) => s + r.drops[p].price, 0));
  const teamTotals = cfg.teams.map(t => t.reduce((s, p) => s + totals[p], 0));
  const best = cfg.lowestWins ? Math.min(...teamTotals) : Math.max(...teamTotals);
  const leaders = teamTotals.map((t, i) => (t === best ? i : -1)).filter(i => i >= 0);
  const winnerTeam = leaders[Math.floor(random() * leaders.length)];
  const won = winnerTeam === players[0].team;

  let prize = [];
  if (won) {
    prize = rounds.flatMap(r => r.drops).map(d => ({ ...d, source: 'battle' }));
    user.inventory.unshift(...prize);
    prize.forEach(d => registerDrop(user, d));
    user.stats.battlesWon++;
    const top = prize.reduce((a, b) => (b.price > a.price ? b : a));
    pushDrop({ user: user.name, skin: getSkin(top.skinId), item: top, source: 'battle', delay: caseList.length * 2700 });
  }
  const rankUp = addXp(user, xpForSpend(cost));
  save();
  res.json({ players, rounds, totals, teamTotals, winnerTeam, won, prizeValue: prize.reduce((s, d) => s + d.price, 0), rankUp, user: publicUser(user) });
});

// ---------------------------------------------------------------------
//  БОНУСНЕ КОЛЕСО: POST /api/bonus  (раз на 4 години)
// ---------------------------------------------------------------------
export const BONUS_COOLDOWN = 4 * 60 * 60 * 1000;
export const BONUS_SEGMENTS = [
  { amount: 5000, weight: 30 }, { amount: 25000, weight: 12 }, { amount: 10000, weight: 26 }, { amount: 50000, weight: 3.6 },
  { amount: 7500, weight: 20 }, { amount: 100000, weight: 1 }, { amount: 15000, weight: 7 }, { amount: 500000, weight: 0.4 }
]; // суми в копійках: 50, 250, 100, 500, 75, 1000, 150, 5000 ₴

gameRouter.post('/bonus', (req, res) => {
  const user = req.user;
  const wait = user.bonusAt + BONUS_COOLDOWN - Date.now();
  if (wait > 0) return fail(res, 429, `Бонус буде доступний через ${Math.ceil(wait / 60000)} хв`);
  const seg = weightedPick(BONUS_SEGMENTS);
  user.balance += seg.amount;
  user.bonusAt = Date.now();
  save();
  res.json({ segment: BONUS_SEGMENTS.indexOf(seg), amount: seg.amount, user: publicUser(user) });
});

// ---------------------------------------------------------------------
//  СКИДАННЯ ДЕМО-РАХУНКУ: POST /api/reset
// ---------------------------------------------------------------------
gameRouter.post('/reset', (req, res) => {
  const user = req.user;
  user.balance = START_BALANCE;
  user.inventory = [];
  user.stats.resets++;
  save();
  res.json({ user: publicUser(user) });
});
