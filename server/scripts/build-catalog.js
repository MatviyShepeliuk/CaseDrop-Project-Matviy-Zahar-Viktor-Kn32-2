// =====================================================================
//  ГЕНЕРАТОР КАТАЛОГУ (Студент 3 — Backend)
//  Бере відкриті дані про скіни CS2 (проєкт ByMykel/CSGO-API на GitHub),
//  рахує ціни, шанси та створює файл server/data/catalog.json:
//   • 42 офіційні кейси CS2 з реальними предметами й картинками Steam;
//   • авторські (кастомні) кейси, зібрані за темами.
//  Запуск:  npm run catalog   (у папці server)
// =====================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CASE_ODDS, expectedPrice, nicePrice } from '../src/economy.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RAW_DIR = path.join(__dirname, 'raw');
const OUT_FILE = path.join(__dirname, '..', 'data', 'catalog.json');
const API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en';

async function loadRaw(name) {
  const file = path.join(RAW_DIR, `${name}.json`);
  if (!fs.existsSync(file)) {
    console.log(`⬇  Завантажую ${name}.json ...`);
    const res = await fetch(`${API}/${name}.json`);
    if (!res.ok) throw new Error(`Не вдалося завантажити ${name}: ${res.status}`);
    fs.mkdirSync(RAW_DIR, { recursive: true });
    fs.writeFileSync(file, await res.text());
  }
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// ---------- детермінований «випадок» (щоб ціни не змінювались між запусками) ----------
function hash01(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

// ---------- класифікація ----------
const CATEGORY = { Rifles: 'rifle', Pistols: 'pistol', SMGs: 'smg', Heavy: 'heavy', Knives: 'knife', Gloves: 'gloves', Equipment: 'heavy' };

function tierOf(rarityId, name) {
  if (name.startsWith('★')) return 'rare';
  return {
    rarity_common_weapon: 'consumer',
    rarity_uncommon_weapon: 'industrial',
    rarity_rare_weapon: 'milspec',
    rarity_mythical_weapon: 'restricted',
    rarity_legendary_weapon: 'classified',
    rarity_ancient_weapon: 'covert',
    rarity_ancient: 'rare',
    rarity_contraband_weapon: 'contraband'
  }[rarityId] || 'milspec';
}

// ---------- ціноутворення (гривні, якість «Прямо з заводу») ----------
const TIER_RANGE = {
  consumer: [3, 18], industrial: [6, 45], milspec: [12, 140], restricted: [45, 520],
  classified: [220, 2600], covert: [900, 11000], rare: [1800, 16000], contraband: [250000, 250000]
};
const WEAPON_MULT = { 'AK-47': 2.2, AWP: 2.4, 'M4A4': 1.8, 'M4A1-S': 1.8, 'Desert Eagle': 1.5, 'USP-S': 1.5, 'Glock-18': 1.4 };
const KNIFE_MULT = {
  Karambit: 2.5, 'Butterfly Knife': 2.8, 'M9 Bayonet': 2.2, Bayonet: 1.6, 'Talon Knife': 1.8, 'Skeleton Knife': 1.9,
  'Stiletto Knife': 1.4, 'Ursus Knife': 1.1, 'Navaja Knife': 0.7, 'Shadow Daggers': 0.7, 'Gut Knife': 0.7,
  'Falchion Knife': 0.85, 'Bowie Knife': 0.9, 'Huntsman Knife': 1.0, 'Flip Knife': 1.3, 'Classic Knife': 1.6,
  'Paracord Knife': 1.0, 'Survival Knife': 0.9, 'Nomad Knife': 1.3, 'Kukri Knife': 1.4,
  'Sport Gloves': 1.6, 'Specialist Gloves': 1.2, 'Driver Gloves': 1.0, 'Moto Gloves': 1.0, 'Hand Wraps': 0.8,
  'Hydra Gloves': 0.7, 'Bloodhound Gloves': 0.8, 'Broken Fang Gloves': 0.75
};
const FINISH_MULT = {
  Fade: 1.6, Doppler: 1.5, 'Marble Fade': 1.6, 'Gamma Doppler': 1.7, 'Tiger Tooth': 1.2, Slaughter: 1.3,
  'Crimson Web': 1.5, Lore: 1.6, Autotronic: 1.3, 'Safari Mesh': 0.55, 'Boreal Forest': 0.55, Scorched: 0.55,
  'Forest DDPAT': 0.55, 'Urban Masked': 0.6, 'Night Stripe': 0.65, 'Rust Coat': 0.6, Stained: 0.75,
  'Blue Steel': 0.9, 'Case Hardened': 1.0, Vanilla: 1.0, "Pandora's Box": 2.2, Vice: 2.0, Superconductor: 1.8,
  'Hedge Maze': 2.0, Amphibious: 1.6
};
const PHASE_MULT = { Ruby: 4, Sapphire: 4.5, Emerald: 4.5, 'Black Pearl': 3, 'Phase 2': 1.2, 'Phase 4': 1.15 };

// Знакові скіни — фіксована ціна (₴, FN).
const OVERRIDES = {
  'AWP | Dragon Lore': 450000, 'M4A4 | Howl': 250000, 'AWP | Gungnir': 380000, 'AK-47 | Wild Lotus': 300000,
  'AK-47 | Gold Arabesque': 200000, 'AWP | Medusa': 220000, 'AWP | The Prince': 120000, 'AK-47 | Fire Serpent': 60000,
  'Glock-18 | Fade': 60000, 'AWP | Fade': 70000, 'M4A1-S | Hot Rod': 25000, 'Desert Eagle | Blaze': 25000,
  'AWP | Lightning Strike': 18000, 'AK-47 | Vulcan': 14000, 'M4A4 | Asiimov': 9000, 'M4A1-S | Printstream': 9000,
  'AK-47 | Case Hardened': 9000, 'AWP | Asiimov': 6500, 'USP-S | Kill Confirmed': 6000, 'AK-47 | The Empress': 5000,
  'AK-47 | Asiimov': 4200, 'AK-47 | Bloodsport': 4000, 'AK-47 | Neon Rider': 3500, 'AWP | Hyper Beast': 2500,
  'AK-47 | Redline': 1800, 'M4A1-S | Knight': 40000, 'M4A4 | Poseidon': 30000, 'AK-47 | Hydroponic': 30000,
  'AK-47 | Jet Set': 12000, 'AWP | Graphite': 7000, 'AWP | Boom': 7000, 'M4A1-S | Welcome to the Jungle': 22000
};

function basePriceUAH(s) {
  if (OVERRIDES[s.name]) return OVERRIDES[s.name];
  const [lo, hi] = TIER_RANGE[s.tier];
  const u = hash01(s.id + s.name);
  let price = lo * Math.pow(hi / lo, Math.pow(u, 1.3));
  if (s.type === 'knife' || s.type === 'gloves') {
    price *= KNIFE_MULT[s.weapon] ?? 1;
    price *= FINISH_MULT[s.finish] ?? 1;
    price *= PHASE_MULT[s.phase] ?? 1;
    return Math.min(price, 250000);
  }
  price *= WEAPON_MULT[s.weapon] ?? 1;
  return Math.min(price, hi * 2.8);
}

// ---------- перетворення сирих даних ----------
function makeSkin(raw) {
  const name = raw.name;
  const weaponName = raw.weapon?.name || name.replace(/^★\s*/, '').split(' | ')[0];
  const finish = raw.pattern?.name || (name.includes(' | ') ? name.split(' | ')[1] : 'Vanilla');
  const phase = raw.phase || null;
  const tier = tierOf(raw.rarity?.id, name);
  const hasWear = !!raw.wears?.length && raw.min_float !== undefined && raw.min_float !== null;
  const skin = {
    id: raw.id,
    name,
    weapon: weaponName.replace(/^★\s*/, ''),
    finish: phase ? `${finish} (${phase})` : finish,
    phase,
    type: CATEGORY[raw.category?.name] || (name.includes('Gloves') || name.includes('Wraps') ? 'gloves' : name.startsWith('★') ? 'knife' : 'rifle'),
    tier,
    minFloat: hasWear ? raw.min_float : -1,
    maxFloat: hasWear ? raw.max_float : -1,
    stattrak: !!raw.stattrak && tier !== 'contraband',
    image: raw.image,
    sets: [...(raw.collections || []).map(c => c.id), ...(raw.crates || []).filter(c => /Case$/i.test(c.name)).map(c => c.id)]
  };
  skin.finishBase = finish;
  skin.price = Math.round(basePriceUAH({ ...skin, finish }) * 100);
  return skin;
}

function main(skinsRaw, cratesRaw) {
  const skins = new Map();
  for (const raw of skinsRaw) {
    if (!raw.image) continue;
    skins.set(raw.id, makeSkin(raw));
  }

  // Предмети з кейсів, яких немає в загальному списку (напр. ванільні ножі).
  const ensure = (entry) => {
    if (!skins.has(entry.id)) {
      const isGlove = /Gloves|Wraps/.test(entry.name);
      skins.set(entry.id, makeSkin({ ...entry, category: { name: isGlove ? 'Gloves' : 'Knives' }, stattrak: !isGlove }));
    }
    return skins.get(entry.id);
  };

  const cases = [];

  // ---------- 1) ОФІЦІЙНІ КЕЙСИ ----------
  const official = cratesRaw.filter(c => c.type === 'Case');
  for (const c of official) {
    const groups = {};
    for (const e of c.contains) {
      const s = ensure(e);
      (groups[s.tier] ||= []).push(s);
    }
    groups.rare = (c.contains_rare || []).map(ensure);
    const items = [];
    for (const [tier, list] of Object.entries(groups)) {
      if (!list.length) continue;
      const odds = CASE_ODDS[tier] ?? 0.5;
      for (const s of list) items.push({ skinId: s.id, weight: odds / list.length });
    }
    cases.push(finishCase({
      id: c.id.replace('crate-', 'official-'),
      name: c.name,
      group: 'official',
      image: c.image,
      released: c.first_sale_date,
      accent: '#f59e0b',
      items
    }, skins, 0.9));
  }

  // ---------- 2) АВТОРСЬКІ КЕЙСИ ----------
  const all = [...skins.values()].filter(s => s.tier !== 'contraband' || s.name === 'M4A4 | Howl');
  const byName = (...names) => names.map(n => all.find(s => s.name === n && (!s.phase || s.phase === 'Phase 2'))).filter(Boolean);
  const kw = (...words) => s => words.some(w => s.finishBase.toLowerCase().includes(w.toLowerCase()));
  const noKnives = s => s.type !== 'knife' && s.type !== 'gloves';
  const noPhases = s => !s.phase || s.phase === 'Phase 2';

  /** Бере до `limit` предметів, рівномірно розподілених за ціною. */
  function spread(list, limit) {
    const uniq = [...new Map(list.map(s => [s.id, s])).values()].sort((a, b) => a.price - b.price);
    if (uniq.length <= limit) return uniq;
    const out = [];
    for (let i = 0; i < limit; i++) out.push(uniq[Math.round((i * (uniq.length - 1)) / (limit - 1))]);
    return [...new Set(out)];
  }

  const CUSTOM = [
    { id: 'starter', name: 'Перший крок', maxPrice: 15, tag: 'НОВАЧКАМ', accent: '#22c55e', desc: 'Дешевий старт: багато армійських скінів і шанс на «Таємне».',
      pick: () => [...spread(all.filter(s => noKnives(s) && ['consumer', 'industrial', 'milspec'].includes(s.tier)), 18), ...spread(all.filter(s => noKnives(s) && s.tier === 'restricted'), 5), ...spread(all.filter(s => noKnives(s) && s.tier === 'covert' && s.price < 200000), 2)], alpha: 1.15 },
    { id: 'camo', name: 'Польовий камуфляж', maxPrice: 20, tag: 'БЮДЖЕТ', accent: '#84cc16', desc: 'DDPAT, сафарі, ліс та пустеля — класика армійських забарвлень.',
      pick: () => spread(all.filter(s => noKnives(s) && kw('DDPAT', 'Camo', 'Woodland', 'Forest', 'Safari', 'Desert', 'Sand', 'Jungle', 'Contractor', 'Army', 'Tiger', 'Urban')(s)), 24), alpha: 1 },
    { id: 'pistol-round', name: 'Пістолетний раунд', maxPrice: 40, tag: 'ПІСТОЛЕТИ', accent: '#38bdf8', desc: 'Glock, USP-S, Desert Eagle та інші — виграй перший раунд.',
      pick: () => spread(all.filter(s => s.type === 'pistol'), 26), alpha: 1 },
    { id: 'smg-rush', name: 'SMG-раш', maxPrice: 25, tag: 'ПП', accent: '#a3e635', desc: 'MAC-10, MP9, P90 та UMP-45 для швидких розкруток.',
      pick: () => spread(all.filter(s => s.type === 'smg'), 24), alpha: 1 },
    { id: 'heavy', name: 'Важка артилерія', maxPrice: 20, tag: 'ВАЖКА ЗБРОЯ', accent: '#f97316', desc: 'Дробовики та кулемети: Nova, XM1014, MAG-7, Negev, M249.',
      pick: () => spread(all.filter(s => s.type === 'heavy'), 22), alpha: 1 },
    { id: 'winter', name: 'Зимовий дроп', maxPrice: 60, tag: 'СЕЗОН ❄', accent: '#7dd3fc', desc: 'Сезонний кейс: лід, сніг, мороз і холодні відтінки.',
      pick: () => spread(all.filter(s => noKnives(s) && kw('Frost', 'Ice', 'Arctic', 'Snow', 'Winter', 'Cold', 'Polar', 'Blizzard', 'Glacier', 'Avalanche', 'Frozen', 'Chill', 'Whiteout', 'Freeze', 'Aqua', 'Bright Water', 'Blue')(s)), 24), alpha: 1 },
    { id: 'toxic', name: 'Токсичні відходи', maxPrice: 50, tag: 'ХІМІЯ', accent: '#a3e635', desc: 'Кислотні кольори, радіація та біологічна небезпека.',
      pick: () => spread(all.filter(s => noKnives(s) && kw('Toxic', 'Acid', 'Venom', 'Poison', 'Radiation', 'Hazard', 'Nuclear', 'Contamin', 'Chemical', 'Atomic', 'Emerald', 'Green', 'Lime', 'Slime')(s)), 22), alpha: 1 },
    { id: 'neon-city', name: 'Неонове місто', maxPrice: 150, tag: 'КІБЕРПАНК', accent: '#e879f9', desc: 'Неон, кібер-стиль та яскраві футуристичні фарбування.',
      pick: () => [...byName('AK-47 | Neon Rider', 'AK-47 | Neon Revolution', 'M4A1-S | Cyrex', 'AWP | Neo-Noir', 'USP-S | Neo-Noir', 'M4A4 | Neo-Noir', 'AWP | Hyper Beast', 'M4A1-S | Hyper Beast'), ...spread(all.filter(s => noKnives(s) && kw('Neon', 'Cyber', 'Neo-', 'Hyper', 'Synth', 'Digital', 'Vapor', 'Retro', 'Laser', 'Electric', 'Kilowatt', 'Circuit', 'Plasma')(s)), 16)], alpha: 1 },
    { id: 'beast', name: 'Звіринець', maxPrice: 80, tag: 'ХИЖАКИ', accent: '#fb923c', desc: 'Вовки, тигри, змії, дракони та інші хижаки на зброї.',
      pick: () => spread(all.filter(s => noKnives(s) && kw('Beast', 'Wolf', 'Tiger', 'Lion', 'Koi', 'Snake', 'Shark', 'Cobra', 'Serpent', 'Monkey', 'Bear', 'Fox', 'Raven', 'Hawk', 'Hydra', 'Dragon', 'Panther', 'Spider', 'Scorpion', 'Wasp', 'Hound', 'Owl', 'Kraken', 'Medusa')(s)), 24), alpha: 0.95 },
    { id: 'pink', name: 'Рожевий вайб', maxPrice: 60, tag: 'СТИЛЬ', accent: '#f472b6', desc: 'Рожеві, квіткові та «цукеркові» скіни.',
      pick: () => spread(all.filter(s => noKnives(s) && kw('Pink', 'Rose', 'Bubblegum', 'Candy', 'Fuchsia', 'Sakura', 'Bloom', 'Flower', 'Lotus', 'Blossom', 'Orchid', 'Petal', 'Princess', 'Kawaii', 'Valentine')(s)), 22), alpha: 1 },
    { id: 'ak-arsenal', name: 'Арсенал AK-47', maxPrice: 300, tag: 'AK-47', accent: '#ef4444', desc: 'Тільки «калаш»: від Safari Mesh до Wild Lotus.',
      pick: () => spread(all.filter(s => s.weapon === 'AK-47'), 26), alpha: 0.9 },
    { id: 'm4-masters', name: 'M4 Майстри', maxPrice: 250, tag: 'M4A4 / M4A1-S', accent: '#60a5fa', desc: 'Обидві M4 в одному кейсі — включно з Howl.',
      pick: () => spread(all.filter(s => s.weapon === 'M4A4' || s.weapon === 'M4A1-S'), 26), alpha: 0.9 },
    { id: 'deagle', name: 'Пустельний орел', maxPrice: 120, tag: 'DEAGLE', accent: '#fbbf24', desc: 'Desert Eagle у всіх відомих забарвленнях, включно з Blaze.',
      pick: () => spread(all.filter(s => s.weapon === 'Desert Eagle'), 22), alpha: 0.9 },
    { id: 'awp-only', name: 'Снайперське гніздо', maxPrice: 350, tag: 'ТІЛЬКИ AWP', accent: '#22d3ee', desc: 'AWP від Safari Mesh до Dragon Lore. Один постріл — одна мрія.',
      pick: () => spread(all.filter(s => s.weapon === 'AWP'), 28), alpha: 0.9 },
    { id: 'gold-rush', name: 'Золота лихоманка', maxPrice: 200, tag: 'ЗОЛОТО', accent: '#facc15', desc: 'Золото, королівські мотиви та розкішні фарбування.',
      pick: () => [...byName('AK-47 | Gold Arabesque', 'AWP | The Prince', 'AK-47 | The Empress', 'M4A4 | The Emperor'), ...spread(all.filter(s => noKnives(s) && kw('Gold', 'Golden', 'Gilded', 'Midas', 'Royal', 'King', 'Queen', 'Emperor', 'Empress', 'Prince', 'Crown', 'Treasure', 'Coin', 'Yellow', 'Amber', 'Bronze', 'Brass')(s)), 20)], alpha: 0.95 },
    { id: 'dragon-fire', name: 'Драконяче полум’я', maxPrice: 600, tag: 'ЛЕГЕНДИ', accent: '#f97316', desc: 'Dragon Lore, Howl, Fire Serpent, Blaze і все, що палає.',
      pick: () => [...byName('AWP | Dragon Lore', 'M4A4 | Howl', 'AK-47 | Fire Serpent', 'Desert Eagle | Blaze', 'Glock-18 | Fade', 'AK-47 | Vulcan'), ...spread(all.filter(s => noKnives(s) && kw('Fire', 'Blaze', 'Dragon', 'Flame', 'Inferno', 'Ember', 'Heat', 'Lava', 'Magma', 'Burn', 'Phoenix', 'Firestarter', 'Scorch', 'Hell', 'Daybreak', 'Sun')(s)), 18)], alpha: 0.95 },
    { id: 'fade-gallery', name: 'Галерея градієнтів', maxPrice: 900, tag: 'FADE / DOPPLER', accent: '#c084fc', desc: 'Fade, Doppler, Marble Fade та Gamma Doppler — на зброї й ножах.',
      pick: () => [...spread(all.filter(s => noKnives(s) && kw('Fade', 'Doppler', 'Gradient', 'Amber Fade', 'Acid Fade')(s)), 20), ...spread(all.filter(s => s.type === 'knife' && noPhases(s) && kw('Fade', 'Doppler')(s)), 5)], alpha: 1 },
    { id: 'gloves', name: 'Рукавичний сезон', tag: '★ РУКАВИЦІ', accent: '#e4ae39', desc: 'Тільки рукавиці: Sport, Specialist, Driver, Moto та інші.',
      pick: () => spread(all.filter(s => s.type === 'gloves'), 26), alpha: 1 },
    { id: 'knife-paradise', name: 'Ножовий рай', tag: '★ ТІЛЬКИ НОЖІ', accent: '#eab308', desc: 'Гарантований ніж у кожному відкритті: від Navaja до Karambit Fade.',
      pick: () => spread(all.filter(s => s.type === 'knife' && noPhases(s)), 30), alpha: 1.05 },
    { id: 'jackpot', name: 'Джекпот 1%', tag: 'ВИСОКИЙ РИЗИК', accent: '#f43f5e', desc: 'Майже завжди дешевий дроп — але раз на сотню випадає легенда.',
      pick: () => [...spread(all.filter(s => noKnives(s) && ['milspec', 'restricted'].includes(s.tier)), 10), ...byName('AK-47 | Fire Serpent', 'Glock-18 | Fade', 'M4A1-S | Hot Rod', 'Desert Eagle | Blaze', 'AWP | Lightning Strike', 'AWP | Dragon Lore')], bands: n => [[n - 6, 99], [5, 0.98], [1, 0.02]] }
  ];

  for (const def of CUSTOM) {
    const picked = def.pick();
    const list = [...new Map(picked.map(s => [s.id, s])).values()];
    if (list.length < 6) { console.warn(`⚠ Кейс ${def.id}: лише ${list.length} предметів — пропущено`); continue; }
    let items = bandWeights(list, def.bands);
    if (def.maxPrice) items = fitToPrice(items, skins, def.maxPrice * 100 * 0.88);
    cases.push(finishCase({
      id: `custom-${def.id}`, name: def.name, group: 'custom', tag: def.tag, description: def.desc,
      image: null, cover: `/cases/${def.id}.png`, accent: def.accent, items
    }, skins, def.id === 'jackpot' ? 0.85 : 0.88));
  }

  // ---------- збираємо лише потрібні скіни + всі скіни для апгрейду ----------
  const used = new Set();
  cases.forEach(c => c.items.forEach(i => used.add(i.skinId)));
  const skinList = [...skins.values()].map(({ finishBase, ...s }) => s);

  const catalog = {
    generatedAt: new Date().toISOString(),
    source: 'https://github.com/ByMykel/CSGO-API',
    cases,
    skins: Object.fromEntries(skinList.map(s => [s.id, s]))
  };
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(catalog));
  const kb = (fs.statSync(OUT_FILE).size / 1024).toFixed(0);
  console.log(`✔ Каталог: ${cases.length} кейсів (${cases.filter(c => c.group === 'custom').length} авторських), ${skinList.length} скінів, ${kb} КБ`);
  for (const c of cases) console.log(`  ${c.group === 'custom' ? '✦' : '•'} ${c.name.padEnd(32)} ${String(c.items.length).padStart(3)} предм.  ${(c.price / 100).toFixed(0).padStart(6)} ₴`);
}

/**
 * Розподіл шансів для авторських кейсів: предмети сортуються за ціною й діляться
 * на «смуги» (як рідкості в справжніх кейсах). Кожна смуга отримує офіційний шанс CS2,
 * який рівномірно ділиться між її предметами.
 * bands — масив [кількість предметів, шанс у %]; за замовчуванням ~45/25/15/9/6 % предметів.
 */
function bandWeights(list, bands) {
  const sorted = [...list].sort((a, b) => a.price - b.price);
  const n = sorted.length;
  if (typeof bands === 'function') bands = bands(n);
  if (!bands) {
    const top = Math.max(1, Math.round(n * 0.06));
    const covert = Math.max(1, Math.round(n * 0.09));
    const classified = Math.max(1, Math.round(n * 0.15));
    const restricted = Math.max(1, Math.round(n * 0.25));
    const milspec = n - top - covert - classified - restricted;
    bands = [[milspec, CASE_ODDS.milspec], [restricted, CASE_ODDS.restricted], [classified, CASE_ODDS.classified], [covert, CASE_ODDS.covert], [top, CASE_ODDS.rare]];
  }
  const items = [];
  let idx = 0;
  for (const [count, odds] of bands) {
    const slice = sorted.slice(idx, idx + count);
    idx += count;
    slice.forEach(s => items.push({ skinId: s.id, weight: odds / slice.length }));
  }
  return items;
}

/**
 * Якщо очікувана вартість дропу (EV) завелика, пропорційно зменшуємо шанси дорогих
 * смуг і віддаємо різницю найдешевшим предметам — доки EV не вкладеться в бюджет.
 */
function fitToPrice(items, skins, targetEV) {
  const ev = list => {
    const total = list.reduce((s, i) => s + i.weight, 0);
    return list.reduce((s, i) => s + (i.weight / total) * expectedPrice(skins.get(i.skinId)), 0);
  };
  if (ev(items) <= targetEV) return items;
  const sorted = [...items].sort((a, b) => skins.get(a.skinId).price - skins.get(b.skinId).price);
  const cheapCount = Math.max(1, Math.round(sorted.length * 0.45));
  const scaled = f => {
    const out = sorted.map((i, idx) => ({ ...i, weight: idx < cheapCount ? i.weight : i.weight * f }));
    const total = sorted.reduce((s, i) => s + i.weight, 0);
    const rest = out.slice(cheapCount).reduce((s, i) => s + i.weight, 0);
    const cheapOrig = sorted.slice(0, cheapCount).reduce((s, i) => s + i.weight, 0);
    const k = (total - rest) / cheapOrig;
    return out.map((i, idx) => (idx < cheapCount ? { ...i, weight: i.weight * k } : i));
  };
  let lo = 0, hi = 1;
  for (let step = 0; step < 40; step++) {
    const mid = (lo + hi) / 2;
    if (ev(scaled(mid)) > targetEV) hi = mid; else lo = mid;
  }
  return scaled(lo);
}

/** Нормалізує шанси до 100% і рахує ціну кейса з урахуванням RTP. */
function finishCase(c, skins, rtp) {
  const total = c.items.reduce((s, i) => s + i.weight, 0);
  c.items = c.items
    .map(i => ({ skinId: i.skinId, chance: Number(((i.weight / total) * 100).toFixed(5)) }))
    .sort((a, b) => skins.get(a.skinId).price - skins.get(b.skinId).price);
  const ev = c.items.reduce((s, i) => s + (i.chance / 100) * expectedPrice(skins.get(i.skinId)), 0);
  c.price = nicePrice(ev / rtp);
  c.rtp = rtp;
  return c;
}

const [skinsRaw, cratesRaw] = await Promise.all([loadRaw('skins'), loadRaw('crates')]);
main(skinsRaw, cratesRaw);
