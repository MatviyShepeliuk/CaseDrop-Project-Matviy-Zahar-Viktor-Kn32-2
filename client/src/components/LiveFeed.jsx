// =====================================================================
//  LIVE-СТРІЧКА (Студент 1 — Frontend)
//  Отримує нові дропи з сервера в реальному часі (SSE) і показує їх
//  у горизонтальній стрічці з анімацією появи.
// =====================================================================
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, subscribeLive } from '../api.js';
import { useApp } from '../store.jsx';
import SkinImage from './SkinImage.jsx';
import { uah } from '../utils.js';

const SOURCE = { upgrade: '⬆ апгрейд', contract: '📜 контракт', battle: '⚔ битва' };

export default function LiveFeed() {
  const { catalog } = useApp();
  const [drops, setDrops] = useState([]);
  const [paused, setPaused] = useState(false);
  const frozen = useRef([]);

  useEffect(() => {
    api.live().then(setDrops).catch(() => {});
    return subscribeLive(drop => setDrops(list => [drop, ...list.filter(d => d.id !== drop.id)].slice(0, 24)));
  }, []);

  // Під час наведення мишки стрічка «завмирає», щоб дроп можна було роздивитись.
  const shown = paused ? frozen.current : drops;

  return (
    <section className="live" onMouseEnter={() => { frozen.current = drops; setPaused(true); }} onMouseLeave={() => setPaused(false)}>
      <div className="live__label"><i className="live__dot" /> LIVE</div>
      <div className="live__track">
        {shown.map(d => {
          const skin = catalog.skins[d.skinId];
          if (!skin) return null;
          const color = catalog.tiers[skin.tier].color;
          return (
            <Link key={d.id} to={d.caseId ? `/case/${d.caseId}` : '/'} className="live__item" style={{ '--c': color }} title={`${skin.name} — ${uah(d.price)}`}>
              <SkinImage skin={skin} size={128} className="live__img" />
              <span className="live__text">
                <b>{skin.weapon}</b>
                <span>{skin.finish}</span>
                <small>{d.bot ? '🤖 ' : '👤 '}{d.user}{SOURCE[d.source] ? ` · ${SOURCE[d.source]}` : ''}</small>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
