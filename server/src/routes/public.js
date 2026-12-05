// =====================================================================
//  ПУБЛІЧНІ МАРШРУТИ API (Студент 3 — Backend)
//  Каталог, live-стрічка, рейтинг гравців, загальна статистика.
// =====================================================================
import { Router } from 'express';
import { db } from '../db.js';
import { catalogJson, catalogEtag, cases } from '../catalog.js';
import { liveHistory, liveStream, onlineCount } from '../live.js';
import { RANKS, rankOf } from '../ranks.js';
import { BONUS_COOLDOWN, BONUS_SEGMENTS, UPGRADE_EDGE, UPGRADE_MAX } from './game.js';

export const publicRouter = Router();

// Каталог ~1.3 МБ (стискається gzip до ~250 КБ). ETag дозволяє браузеру кешувати.
publicRouter.get('/catalog', (req, res) => {
  res.set('ETag', catalogEtag);
  res.set('Cache-Control', 'public, max-age=300');
  if (req.headers['if-none-match'] === catalogEtag) return res.status(304).end();
  res.type('json').send(catalogJson);
});

publicRouter.get('/config', (req, res) => {
  res.json({ ranks: RANKS, bonus: { cooldown: BONUS_COOLDOWN, segments: BONUS_SEGMENTS }, upgrade: { edge: UPGRADE_EDGE, max: UPGRADE_MAX } });
});

publicRouter.get('/live', (req, res) => res.json(liveHistory()));
publicRouter.get('/live/stream', liveStream);

publicRouter.get('/stats', (req, res) => {
  res.json({
    users: Object.keys(db.users).length,
    casesOpened: db.globalStats.casesOpened,
    totalWon: db.globalStats.totalWon,
    online: onlineCount(),
    cases: cases.length
  });
});

publicRouter.get('/leaderboard', (req, res) => {
  const rows = Object.values(db.users)
    .filter(u => u.stats.casesOpened > 0)
    .map(u => ({
      name: u.name,
      guest: u.guest,
      rank: rankOf(u.xp),
      xp: u.xp,
      netWorth: u.balance + u.inventory.reduce((s, i) => s + i.price, 0),
      casesOpened: u.stats.casesOpened,
      bestDrop: u.stats.bestDrop
    }));
  const top = (key, fn) => [...rows].sort((a, b) => fn(b) - fn(a)).slice(0, 20);
  res.json({
    netWorth: top('netWorth', r => r.netWorth),
    bestDrop: top('bestDrop', r => r.bestDrop?.price || 0),
    xp: top('xp', r => r.xp)
  });
});
