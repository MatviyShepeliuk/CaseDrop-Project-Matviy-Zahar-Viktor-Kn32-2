// =====================================================================
//  КАТАЛОГ (Студент 3 — Backend)
//  Завантажує data/catalog.json у пам'ять і дає зручні функції доступу.
// =====================================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { TIERS, WEARS, weightedPick } from './economy.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.join(__dirname, '..', 'data', 'catalog.json');

if (!fs.existsSync(FILE)) {
  console.error('❌ Немає data/catalog.json. Запустіть: npm run catalog');
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));

export const skins = raw.skins;
export const cases = raw.cases;
const caseMap = new Map(cases.map(c => [c.id, c]));

/** Готова JSON-відповідь для клієнта (рахується один раз). */
export const catalogJson = JSON.stringify({ tiers: TIERS, wears: WEARS, cases, skins });
export const catalogEtag = '"' + crypto.createHash('md5').update(catalogJson).digest('hex') + '"';

export const getCase = id => caseMap.get(id) || null;
export const getSkin = id => skins[id] || null;

/** Випадковий предмет з кейса згідно з його шансами. */
export function rollCase(caseObj) {
  return getSkin(weightedPick(caseObj.items, i => i.chance).skinId);
}

/** Індекс «колекція → скіни за рідкістю» для контрактів обміну. */
export const setIndex = (() => {
  const idx = {};
  for (const s of Object.values(skins)) {
    if (s.type === 'knife' || s.type === 'gloves') continue;
    for (const set of s.sets || []) ((idx[set] ||= {})[s.tier] ||= []).push(s);
  }
  return idx;
})();
