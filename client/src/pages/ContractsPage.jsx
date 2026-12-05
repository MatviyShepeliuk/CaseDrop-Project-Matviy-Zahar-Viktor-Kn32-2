// =====================================================================
//  КОНТРАКТИ ОБМІНУ (Trade-Up) (Студент 2 — ігрові механіки)
//  10 предметів однієї рідкості → 1 предмет наступної рідкості
//  з тих самих колекцій. Float результату залежить від float входів.
// =====================================================================
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store.jsx';
import { api } from '../api.js';
import ItemCard from '../components/ItemCard.jsx';
import SkinImage from '../components/SkinImage.jsx';
import WinModal from '../game/WinModal.jsx';
import { sound } from '../game/sounds.js';
import { celebrate, flash } from '../game/effects.js';
import { uah } from '../utils.js';

const ELIGIBLE = ['consumer', 'industrial', 'milspec', 'restricted', 'classified'];

export default function ContractsPage() {
  const { catalog, user, setUser, view, toast } = useApp();
  const [slots, setSlots] = useState([]); // uid[]
  const [tierFilter, setTierFilter] = useState('all');
  const [busy, setBusy] = useState(false);
  const [signing, setSigning] = useState(false);
  const [result, setResult] = useState(null);

  const inventory = useMemo(() => user.inventory.map(view).filter(i => ELIGIBLE.includes(i.skin.tier)), [user.inventory, view]);
  const chosen = slots.map(uid => inventory.find(i => i.uid === uid)).filter(Boolean);
  const tier = chosen[0]?.skin.tier;
  const st = chosen[0]?.stattrak;
  const value = chosen.reduce((s, i) => s + i.price, 0);
  const nextTier = tier && Object.keys(catalog.tiers).find(t => catalog.tiers[t].order === catalog.tiers[tier].order + 1);

  // Можливі результати: предмети наступної рідкості з тих самих колекцій
  const outcomes = useMemo(() => {
    if (!nextTier) return [];
    const sets = new Set(chosen.flatMap(i => i.skin.sets || []));
    const res = Object.values(catalog.skins).filter(s => s.tier === nextTier && s.type !== 'knife' && s.type !== 'gloves' && (s.sets || []).some(x => sets.has(x)));
    return res.sort((a, b) => b.price - a.price);
  }, [chosen, nextTier, catalog]);

  const avgFloat = chosen.length ? chosen.reduce((s, i) => s + (i.float ?? 0.5), 0) / chosen.length : null;

  function canAdd(item) {
    if (slots.includes(item.uid)) return true;
    if (slots.length >= 10) return false;
    if (tier && item.skin.tier !== tier) return false;
    if (chosen.length && item.stattrak !== st) return false;
    return true;
  }

  function toggle(item) {
    if (busy) return;
    if (slots.includes(item.uid)) return setSlots(s => s.filter(x => x !== item.uid));
    if (!canAdd(item)) return toast(slots.length >= 10 ? 'Усі 10 слотів заповнені' : 'Потрібні предмети однієї рідкості й однакового типу (StatTrak™ / звичайні)', 'error');
    sound.click();
    setSlots(s => [...s, item.uid]);
  }

  /** Автозаповнення: 10 найдешевших предметів найпоширенішої рідкості. */
  function autofill() {
    const groups = {};
    for (const i of inventory) (groups[`${i.skin.tier}|${i.stattrak}`] ||= []).push(i);
    const best = Object.values(groups).filter(g => g.length >= 10).sort((a, b) => b.length - a.length)[0];
    if (!best) return toast('Немає 10 предметів однієї рідкості. Відкрийте дешеві кейси, напр. «Перший крок».', 'error');
    setSlots(best.sort((a, b) => a.price - b.price).slice(0, 10).map(i => i.uid));
    sound.click();
  }

  async function sign() {
    if (slots.length !== 10 || busy) return;
    setBusy(true);
    setSigning(true);
    sound.whoosh();
    try {
      const r = await api.contract(slots);
      setTimeout(() => {
        const tierOut = catalog.skins[r.item.skinId].tier;
        flash('rgba(56,189,248,.45)');
        sound.win(tierOut);
        celebrate(tierOut, catalog.tiers[tierOut].color);
        setUser(r.user);
        setSlots([]);
        setSigning(false);
        setBusy(false);
        setResult(r);
        if (r.rankUp) toast(`Новий ранг: ${r.rankUp.name}!`, 'rank');
      }, 1900);
    } catch (e) {
      toast(e.message, 'error');
      setSigning(false);
      setBusy(false);
    }
  }

  const list = inventory
    .filter(i => tierFilter === 'all' || i.skin.tier === tierFilter)
    .sort((a, b) => catalog.tiers[a.skin.tier].order - catalog.tiers[b.skin.tier].order || a.price - b.price);

  return (
    <div className="page contracts-page game-page" style={{ '--accent': '#38bdf8' }}>
      <div className="game-hero">
        <span className="eyebrow"><i /> TRADE-UP CONTRACT</span>
        <h1>Контракти <span className="grad">обміну</span></h1>
        <p>Поклади 10 скінів однієї рідкості — отримай 1 скін наступної рідкості з тих самих колекцій. Чим нижчий float входів, тим кращий результат.</p>
      </div>

      <section className={`contract ${signing ? 'is-signing' : ''}`}>
        <div className="contract__slots">
          {Array.from({ length: 10 }, (_, i) => {
            const it = chosen[i];
            return it ? (
              <button key={it.uid} className="contract-slot is-filled" style={{ '--c': it.color, '--i': i }} onClick={() => toggle(it)} title="Прибрати">
                <SkinImage skin={it.skin} size={128} />
                <span>{uah(it.price)}</span>
              </button>
            ) : <div key={i} className="contract-slot" style={{ '--i': i }}><span>{i + 1}</span></div>;
          })}
        </div>
        <aside className="contract__summary">
          <h3>Умови контракту</h3>
          <dl>
            <div><dt>Заповнено</dt><dd>{slots.length} / 10</dd></div>
            <div><dt>Вартість входу</dt><dd>{uah(value)}</dd></div>
            <div><dt>Рідкість результату</dt><dd style={{ color: nextTier ? catalog.tiers[nextTier].color : undefined }}>{nextTier ? catalog.tiers[nextTier].name : '—'}</dd></div>
            <div><dt>Середній float</dt><dd>{avgFloat !== null ? avgFloat.toFixed(4) : '—'}</dd></div>
            {outcomes.length > 0 && <div><dt>Можливий результат</dt><dd>{uah(Math.round(outcomes.at(-1).price * 0.44), { short: true })} – {uah(outcomes[0].price, { short: true })}</dd></div>}
          </dl>
          <div className="contract__actions">
            <button className="btn btn--ghost" onClick={autofill} disabled={busy}>⚡ Автозаповнення</button>
            <button className="btn btn--ghost" onClick={() => setSlots([])} disabled={busy || !slots.length}>Очистити</button>
            <button className="btn btn--primary btn--lg" onClick={sign} disabled={slots.length !== 10 || busy}>{signing ? 'Підписуємо…' : '✍️ Підписати контракт'}</button>
          </div>
        </aside>
      </section>

      {outcomes.length > 0 && (
        <section className="panel">
          <div className="panel__head"><h3>Можливі результати <small>({outcomes.length})</small></h3></div>
          <div className="outcomes">
            {outcomes.slice(0, 14).map(s => (
              <div key={s.id} className="outcome" style={{ '--c': catalog.tiers[s.tier].color }} title={s.name}>
                <SkinImage skin={s} size={128} /><span>{s.name}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="panel">
        <div className="panel__head">
          <h3>Предмети для контракту <small>({inventory.length})</small></h3>
          <div className="chips">
            <button className={`chip ${tierFilter === 'all' ? 'is-active' : ''}`} onClick={() => setTierFilter('all')}>Усі</button>
            {ELIGIBLE.map(t => (
              <button key={t} className={`chip ${tierFilter === t ? 'is-active' : ''}`} style={{ '--c': catalog.tiers[t].color }} onClick={() => setTierFilter(t)}>{catalog.tiers[t].name}</button>
            ))}
          </div>
        </div>
        {inventory.length === 0 ? (
          <p className="placeholder">Немає підходящих предметів. Відкрийте дешеві кейси — напр. <Link to="/case/custom-starter">«Перший крок»</Link>.</p>
        ) : (
          <div className="item-grid item-grid--small scroll-box">
            {list.map(i => (
              <ItemCard key={i.uid} compact skin={i.skin} color={i.color} price={i.price} wear={i.wear} float={i.float} stattrak={i.stattrak}
                selected={slots.includes(i.uid)} disabled={!canAdd(i)} onClick={() => toggle(i)} />
            ))}
          </div>
        )}
      </section>

      {result && <WinModal drops={[result.item]} title={`Контракт виконано! Вхід: ${uah(result.inputValue)}`} onClose={() => setResult(null)} />}
    </div>
  );
}
