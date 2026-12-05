// =====================================================================
//  АПГРЕЙД (Студент 2 — ігрові механіки)
//  Ставиш 1–6 своїх скінів → обираєш дорожчу ціль → крутиш колесо.
//  Шанс = вартість ставки / вартість цілі × 92% (максимум 80%).
//  Колесо: зелена дуга = шанс; стрілка зупиняється на числі roll,
//  яке згенерував сервер. Якщо roll < шанс — перемога.
// =====================================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../store.jsx';
import { api } from '../api.js';
import ItemCard from '../components/ItemCard.jsx';
import SkinImage from '../components/SkinImage.jsx';
import WinModal from '../game/WinModal.jsx';
import { sound } from '../game/sounds.js';
import { confetti, shake } from '../game/effects.js';
import { uah } from '../utils.js';

const R = 92;
const CIRC = 2 * Math.PI * R;
const MULTS = [1.5, 2, 3, 5, 10, 20];

export default function UpgradePage() {
  const { catalog, user, setUser, view, toast, config } = useApp();
  const [params] = useSearchParams();
  const [selected, setSelected] = useState(() => (params.get('uid') ? [params.get('uid')] : []));
  const [target, setTarget] = useState(null); // { skin, wear, price }
  const [invQuery, setInvQuery] = useState('');
  const [tQuery, setTQuery] = useState('');
  const [tType, setTType] = useState('all');
  const [spinning, setSpinning] = useState(false);
  const [angle, setAngle] = useState(0);
  const [animate, setAnimate] = useState(false);
  const [result, setResult] = useState(null); // 'win' | 'lose'
  const [winDrop, setWinDrop] = useState(null);
  const [lastChance, setLastChance] = useState(0); // шанс останнього спіну — щоб дуга лишалась після результату
  const wheelRef = useRef(null);

  const edge = config.upgrade.edge;
  const maxChance = config.upgrade.max;

  const inventory = useMemo(() => user.inventory.map(view), [user.inventory, view]);
  const chosen = inventory.filter(i => selected.includes(i.uid));
  const stake = chosen.reduce((s, i) => s + i.price, 0);

  // Усі можливі цілі: кожен скін × кожна доступна якість
  const allTargets = useMemo(() => {
    const out = [];
    for (const s of Object.values(catalog.skins)) {
      if (s.minFloat < 0) { out.push({ key: s.id, skin: s, wear: null, price: s.price }); continue; }
      for (const w of catalog.wears) {
        if (w.to <= s.minFloat || w.from >= s.maxFloat) continue;
        out.push({ key: `${s.id}:${w.code}`, skin: s, wear: w.code, price: Math.max(100, Math.round(s.price * w.mult)) });
      }
    }
    return out.sort((a, b) => a.price - b.price);
  }, [catalog]);

  const minTarget = stake * edge * 100 / maxChance;
  const maxTarget = stake * edge * 100 / 0.5;
  const targets = useMemo(() => {
    if (!stake) return [];
    const q = tQuery.trim().toLowerCase();
    return allTargets.filter(t => t.price >= minTarget && t.price <= maxTarget
      && (tType === 'all' || t.skin.type === tType)
      && (!q || t.skin.name.toLowerCase().includes(q))).slice(0, 90);
  }, [allTargets, stake, minTarget, maxTarget, tQuery, tType]);

  const chance = target && stake ? Math.min(100, (stake / target.price) * edge * 100) : 0;
  const valid = target && stake && chance <= maxChance && chance >= 0.5;
  const arcChance = result || spinning ? lastChance || chance : chance;

  // Якщо ціль стала недоступною (змінилась ставка) — скидаємо її
  useEffect(() => {
    if (target && stake && (target.price < minTarget || target.price > maxTarget)) setTarget(null);
  }, [stake]); // eslint-disable-line react-hooks/exhaustive-deps

  function toggle(uid) {
    if (spinning) return;
    sound.click();
    setResult(null);
    setAngle(0);
    setAnimate(false);
    setSelected(s => (s.includes(uid) ? s.filter(x => x !== uid) : s.length >= 6 ? s : [...s, uid]));
  }

  function pickByMult(m) {
    if (!stake) return toast('Спершу оберіть предмети для ставки', 'error');
    const want = stake * m;
    const best = allTargets.filter(t => t.price >= minTarget && t.price <= maxTarget)
      .reduce((a, b) => (!a || Math.abs(b.price - want) < Math.abs(a.price - want) ? b : a), null);
    if (best) { setTarget(best); setResult(null); sound.click(); }
  }

  async function spin() {
    if (!valid || spinning) return;
    setSpinning(true);
    setResult(null);
    wheelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    // Скидаємо стрілку в 0 без анімації
    setAnimate(false);
    setAngle(0);
    try {
      const r = await api.upgrade(selected, target.skin.id, target.wear);
      setLastChance(r.chance);
      sound.whoosh();
      requestAnimationFrame(() => requestAnimationFrame(() => {
        setAnimate(true);
        // 6 повних обертів + позиція roll (0–100 → 0–360°)
        setAngle(360 * 6 + (r.roll / 100) * 360);
      }));
      setTimeout(() => {
        setUser(r.user);
        setSelected([]);
        setSpinning(false);
        if (r.success) {
          setResult('win');
          sound.win('covert');
          confetti({ colors: ['#22c55e', '#86efac', '#fbbf24', '#fff'] });
          setTimeout(() => setWinDrop([r.item]), 900);
        } else {
          setResult('lose');
          sound.lose();
          shake(wheelRef.current);
        }
        if (r.rankUp) toast(`Новий ранг: ${r.rankUp.name}!`, 'rank');
      }, 5300);
    } catch (e) {
      toast(e.message, 'error');
      setSpinning(false);
    }
  }

  const invList = inventory.filter(i => !invQuery || i.skin.name.toLowerCase().includes(invQuery.toLowerCase()))
    .sort((a, b) => b.price - a.price);

  return (
    <div className="page upgrade-page game-page" style={{ '--accent': '#c084fc' }}>
      <div className="game-hero">
        <span className="eyebrow"><i /> UPGRADE STATION</span>
        <h1>Апгрейд <span className="grad">скінів</span></h1>
        <p>Постав до 6 предметів і спробуй отримати дорожчий скін. Шанс рахується чесно: вартість ставки ÷ вартість цілі × {Math.round(edge * 100)}%.</p>
      </div>

      <section className="upgrade-arena">
        <div className="upgrade-slot">
          <h3>Ваша ставка</h3>
          {chosen.length ? (
            <div className="upgrade-slot__items">
              {chosen.map(i => (
                <button key={i.uid} className="mini-item" style={{ '--c': i.color }} onClick={() => toggle(i.uid)} title="Прибрати">
                  <SkinImage skin={i.skin} size={128} /><span>{uah(i.price)}</span>
                </button>
              ))}
            </div>
          ) : <p className="placeholder">Оберіть предмети з інвентаря нижче</p>}
          <div className="upgrade-slot__sum">Сума: <b>{uah(stake)}</b></div>
        </div>

        <div className="upgrade-wheel-box">
          <div className={`upgrade-wheel ${result ? `is-${result}` : ''}`} ref={wheelRef}>
            <svg viewBox="0 0 220 220">
              <circle cx="110" cy="110" r={R} className="upgrade-wheel__track" />
              <circle cx="110" cy="110" r={R} className="upgrade-wheel__arc"
                strokeDasharray={`${(Math.min(arcChance, 100) / 100) * CIRC} ${CIRC}`} transform="rotate(-90 110 110)" />
            </svg>
            <div className="upgrade-wheel__needle" style={{ transform: `rotate(${angle}deg)`, transition: animate ? 'transform 5s cubic-bezier(0.15, 0.7, 0.1, 1)' : 'none' }}><i /></div>
            <div className="upgrade-wheel__center">
              {result === 'win' && <b className="win">УСПІХ!</b>}
              {result === 'lose' && <b className="lose">НЕВДАЧА</b>}
              {!result && <><b>{chance ? `${chance.toFixed(2)}%` : '—'}</b><span>шанс успіху</span></>}
            </div>
          </div>
          <div className="segmented segmented--small">
            {MULTS.map(m => <button key={m} disabled={spinning} onClick={() => pickByMult(m)}>x{m}</button>)}
          </div>
          <button className="btn btn--primary btn--xl" disabled={!valid || spinning} onClick={spin}>
            {spinning ? 'Крутимо…' : '⬆ Апгрейдити'}
          </button>
          {target && chance > maxChance && <p className="muted">Максимальний шанс — {maxChance}%. Оберіть дорожчу ціль.</p>}
        </div>

        <div className="upgrade-slot">
          <h3>Бажаний скін</h3>
          {target ? (
            <ItemCard skin={target.skin} color={catalog.tiers[target.skin.tier].color} price={target.price} wear={target.wear} badge={stake ? `x${(target.price / stake).toFixed(2)}` : null} />
          ) : <p className="placeholder">Оберіть ціль праворуч або натисніть x2, x5…</p>}
        </div>
      </section>

      <section className="two-cols">
        <div className="panel">
          <div className="panel__head">
            <h3>Ваш інвентар <small>({inventory.length})</small></h3>
            <input className="input" placeholder="Пошук…" value={invQuery} onChange={e => setInvQuery(e.target.value)} />
          </div>
          {inventory.length === 0 ? <p className="placeholder">Інвентар порожній — відкрийте кілька кейсів.</p> : (
            <div className="item-grid item-grid--small scroll-box">
              {invList.map(i => (
                <ItemCard key={i.uid} compact skin={i.skin} color={i.color} price={i.price} wear={i.wear} stattrak={i.stattrak}
                  selected={selected.includes(i.uid)} onClick={() => toggle(i.uid)} />
              ))}
            </div>
          )}
        </div>
        <div className="panel">
          <div className="panel__head">
            <h3>Ціль апгрейду</h3>
            <input className="input" placeholder="Напр. AWP" value={tQuery} onChange={e => setTQuery(e.target.value)} />
            <select className="input" value={tType} onChange={e => setTType(e.target.value)}>
              <option value="all">Усі типи</option><option value="rifle">Гвинтівки</option><option value="pistol">Пістолети</option>
              <option value="smg">ПП</option><option value="heavy">Важка</option><option value="knife">Ножі</option><option value="gloves">Рукавиці</option>
            </select>
          </div>
          {!stake ? <p className="placeholder">Спершу оберіть ставку — тут з’являться доступні цілі.</p> : (
            <div className="item-grid item-grid--small scroll-box">
              {targets.map(t => (
                <ItemCard key={t.key} compact skin={t.skin} color={catalog.tiers[t.skin.tier].color} price={t.price} wear={t.wear}
                  chance={(stake / t.price) * edge * 100} selected={target?.key === t.key} onClick={() => { setTarget(t); setResult(null); sound.click(); }} />
              ))}
              {!targets.length && <p className="placeholder">Немає цілей за цими фільтрами.</p>}
            </div>
          )}
        </div>
      </section>

      {winDrop && <WinModal drops={winDrop} title="Апгрейд успішний! 🎉" onClose={() => setWinDrop(null)} />}
    </div>
  );
}
