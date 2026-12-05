// =====================================================================
//  СТОРІНКА ВІДКРИТТЯ КЕЙСА (Студент 2 — ігрові механіки)
//  x1–x5 рулеток, швидке відкриття, вміст кейса з шансами.
// =====================================================================
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../store.jsx';
import { api } from '../api.js';
import CaseArt from '../components/CaseArt.jsx';
import ItemCard from '../components/ItemCard.jsx';
import Roulette from '../game/Roulette.jsx';
import WinModal from '../game/WinModal.jsx';
import { sound } from '../game/sounds.js';
import { celebrate } from '../game/effects.js';
import { uah } from '../utils.js';
import NotFoundPage from './NotFoundPage.jsx';

const WEAR_MIN = 0.44; // множник BS
const ST = 1.6;

export default function CasePage() {
  const { id } = useParams();
  const { caseById, catalog, user, setUser, toast } = useApp();
  const caseObj = caseById(id);
  const [count, setCount] = useState(1);
  const [fast, setFast] = useState(() => localStorage.getItem('cs2drop_fast') === '1');
  const [spinning, setSpinning] = useState(false);
  const [spinKey, setSpinKey] = useState(0);
  const [results, setResults] = useState([]);
  const [modal, setModal] = useState(null);
  const [pending, setPending] = useState(null);

  // Шанс кожної рідкості (сума шансів предметів)
  const tierStats = useMemo(() => {
    if (!caseObj) return [];
    const m = {};
    caseObj.items.forEach(i => {
      const t = catalog.skins[i.skinId].tier;
      m[t] = (m[t] || 0) + i.chance;
    });
    return Object.entries(m).sort((a, b) => catalog.tiers[a[0]].order - catalog.tiers[b[0]].order);
  }, [caseObj, catalog]);

  if (!caseObj) return <NotFoundPage />;
  const total = caseObj.price * count;
  const canAfford = user.balance >= total;
  const shownCount = results.length || count;

  async function open() {
    if (spinning) return;
    if (!canAfford) {
      toast('Недостатньо коштів. Продайте скіни або заберіть бонус 🎁', 'error');
      return;
    }
    setSpinning(true);
    try {
      const r = await api.openCase(caseObj.id, count);
      sound.open();
      setUser(r.user);
      setResults(r.drops);
      setPending(r);
      setSpinKey(k => k + 1);
    } catch (e) {
      toast(e.message, 'error');
      setSpinning(false);
    }
  }

  function finished() {
    setSpinning(false);
    const r = pending;
    if (!r) return;
    const best = r.drops.reduce((a, b) => (b.price > a.price ? b : a));
    const tier = catalog.skins[best.skinId].tier;
    sound.win(tier);
    celebrate(tier, catalog.tiers[tier].color);
    if (r.rankUp) {
      setTimeout(() => sound.levelUp(), 600);
      toast(`Новий ранг: ${r.rankUp.name}!`, 'rank');
    }
    setTimeout(() => setModal(r.drops), fast ? 250 : 700);
  }

  function again() {
    setModal(null);
    setResults([]);
    setTimeout(open, 50);
  }

  const sortedItems = [...caseObj.items].reverse();

  return (
    <div className="page case-page" style={{ '--accent': caseObj.accent }}>
      <div className="case-page__head">
        <Link to="/" className="btn btn--ghost btn--sm">← Усі кейси</Link>
        <span className="case-page__group">{caseObj.group === 'official' ? '🎖 Офіційний кейс CS2' : `✦ Авторський · ${caseObj.tag}`}</span>
      </div>

      <section className="case-hero">
        <div className="case-hero__art"><CaseArt caseObj={caseObj} big /></div>
        <div className="case-hero__info">
          <h1>{caseObj.name}</h1>
          {caseObj.description && <p>{caseObj.description}</p>}
          {caseObj.released && <p className="muted">Вийшов у продаж: {caseObj.released.replaceAll('/', '.')}</p>}
          <div className="tier-bars">
            {tierStats.map(([t, c]) => (
              <div key={t} className="tier-bar" style={{ '--c': catalog.tiers[t].color, '--w': `${Math.max(c, 1.5)}%` }}>
                <span>{catalog.tiers[t].name}</span><b>{c >= 1 ? c.toFixed(2) : c.toFixed(3)}%</b>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="opener">
        <div className={`roulettes roulettes--${shownCount}`}>
          {Array.from({ length: shownCount }, (_, i) => (
            <Roulette
              key={i}
              caseObj={caseObj}
              winner={results[i]}
              spinKey={`${spinKey}-${i}`}
              fast={fast}
              compact={shownCount > 2}
              withSound={i === 0}
              onDone={i === 0 ? finished : undefined}
            />
          ))}
        </div>

        <div className="opener__controls">
          <div className="segmented" role="group" aria-label="Кількість кейсів">
            {[1, 2, 3, 4, 5].map(n => (
              <button key={n} className={count === n ? 'is-active' : ''} disabled={spinning} onClick={() => { setCount(n); setResults([]); sound.click(); }}>x{n}</button>
            ))}
          </div>
          <button className={`btn btn--primary btn--xl open-btn ${spinning ? 'is-busy' : ''}`} onClick={open} disabled={spinning}>
            {spinning ? 'Відкриваємо…' : canAfford ? <>Відкрити {count > 1 ? `${count} шт. ` : ''}за <b>{uah(total)}</b></> : <>Не вистачає {uah(total - user.balance)}</>}
          </button>
          <label className="switch">
            <input type="checkbox" checked={fast} onChange={e => { setFast(e.target.checked); localStorage.setItem('cs2drop_fast', e.target.checked ? '1' : '0'); }} />
            <span className="switch__ui" /> ⚡ Швидке відкриття
          </label>
        </div>
        {!canAfford && <p className="opener__hint">Порада: продайте частину інвентаря в <Link to="/profile">профілі</Link> або заберіть безкоштовний <Link to="/bonus">бонус</Link>.</p>}
      </section>

      <section className="case-contents">
        <div className="section-head">
          <h2>Вміст кейса</h2>
          <p>{caseObj.items.length} предметів · ціни залежать від якості (float) та StatTrak™</p>
        </div>
        <div className="item-grid">
          {sortedItems.map(i => {
            const s = catalog.skins[i.skinId];
            const lo = s.minFloat < 0 ? s.price : Math.round(s.price * WEAR_MIN);
            const hi = Math.round(s.price * (s.stattrak ? ST : 1));
            return (
              <ItemCard key={i.skinId} skin={s} color={catalog.tiers[s.tier].color} chance={i.chance}
                priceText={lo === hi ? uah(lo, { short: true }) : `${uah(lo, { short: true })} – ${uah(hi, { short: true })}`} />
            );
          })}
        </div>
      </section>

      {modal && <WinModal drops={modal} onClose={() => setModal(null)} onAgain={canAfford ? again : undefined} againLabel={`↻ Ще раз за ${uah(total)}`} />}
    </div>
  );
}
