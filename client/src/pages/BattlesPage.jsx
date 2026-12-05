// =====================================================================
//  БИТВИ КЕЙСІВ (Студент 2 — ігрові механіки)
//  Гравець і боти відкривають однакові кейси; перемагає той, у кого
//  сумарна вартість дропу більша (в Underdog — менша).
//  Переможець забирає ВСІ предмети з битви.
// =====================================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../store.jsx';
import { api } from '../api.js';
import CaseArt from '../components/CaseArt.jsx';
import SkinImage from '../components/SkinImage.jsx';
import WinModal from '../game/WinModal.jsx';
import { sound } from '../game/sounds.js';
import { confetti, flash } from '../game/effects.js';
import { uah } from '../utils.js';

const MODES = [
  { id: '1v1', label: '1 × 1', hint: 'Класична дуель з ботом' },
  { id: 'underdog', label: '1 × 1 Underdog', hint: 'Перемагає НАЙДЕШЕВШИЙ дроп' },
  { id: '1v1v1', label: '1 × 1 × 1', hint: 'Троє гравців, переможець один' },
  { id: '2v2', label: '2 × 2', hint: 'Ти + бот-напарник проти двох ботів' }
];

/** Міні-барабан: швидко перебирає картинки й зупиняється на дропі. */
function Reel({ caseObj, drop, active, fast, withSound }) {
  const { catalog } = useApp();
  const [shown, setShown] = useState(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!active || !drop) return;
    setDone(false);
    let delay = 45;
    let total = 0;
    const limit = fast ? 600 : 1900;
    let t;
    const step = () => {
      const pick = caseObj.items[Math.floor(Math.random() * caseObj.items.length)].skinId;
      setShown(pick);
      if (withSound) sound.tick();
      total += delay;
      delay *= 1.12; // гальмування
      if (total < limit) t = setTimeout(step, delay);
      else t = setTimeout(() => { setShown(drop.skinId); setDone(true); }, delay);
    };
    step();
    return () => clearTimeout(t);
  }, [active, drop, caseObj, fast, withSound]);

  const skin = catalog.skins[shown || caseObj.items.at(-1).skinId];
  const color = catalog.tiers[skin.tier].color;
  return (
    <div className={`reel ${done ? 'is-done' : ''} ${active ? 'is-active' : ''}`} style={{ '--c': color }}>
      {active || done ? <SkinImage skin={skin} size={192} /> : <span className="reel__wait">?</span>}
      {done && <span className="reel__price">{uah(drop.price)}</span>}
    </div>
  );
}

export default function BattlesPage() {
  const { catalog, user, setUser, toast } = useApp();
  const [mode, setMode] = useState('1v1');
  const [queue, setQueue] = useState([]);
  const [query, setQuery] = useState('');
  const [fast, setFast] = useState(false);
  const [battle, setBattle] = useState(null);
  const [round, setRound] = useState(-1);
  const [finished, setFinished] = useState(false);
  const [prize, setPrize] = useState(null);
  const arenaRef = useRef(null);

  const cost = queue.reduce((s, id) => s + catalog.cases.find(c => c.id === id).price, 0);
  const running = battle && !finished;
  const pickable = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...catalog.cases].filter(c => c.price <= 100000 && (!q || c.name.toLowerCase().includes(q))).sort((a, b) => a.price - b.price);
  }, [catalog, query]);

  function add(id) {
    if (running) return;
    if (queue.length >= 5) return toast('Максимум 5 раундів', 'error');
    sound.click();
    setQueue(q => [...q, id]);
  }

  async function start() {
    if (!queue.length || running) return;
    if (user.balance < cost) return toast('Недостатньо коштів для входу', 'error');
    try {
      const r = await api.battle(queue, mode);
      sound.open();
      setUser({ ...r.user, inventory: user.inventory }); // інвентар оновимо після анімації
      setBattle(r);
      setFinished(false);
      setRound(0);
      setTimeout(() => arenaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  // Покрокове програвання раундів
  useEffect(() => {
    if (!battle || round < 0) return;
    const perRound = fast ? 1100 : 2700;
    const t = setTimeout(() => {
      if (round + 1 < battle.rounds.length) setRound(round + 1);
      else {
        setFinished(true);
        setUser(battle.user);
        if (battle.won) {
          sound.win('covert');
          flash('rgba(34,197,94,.4)');
          confetti({ colors: ['#22c55e', '#fbbf24', '#fff', '#86efac'] });
        } else sound.lose();
        if (battle.rankUp) toast(`Новий ранг: ${battle.rankUp.name}!`, 'rank');
      }
    }, perRound);
    return () => clearTimeout(t);
  }, [battle, round, fast]); // eslint-disable-line react-hooks/exhaustive-deps

  // Раунд показується у списку, коли його барабан уже зупинився
  const revealed = ri => finished || ri < round;
  const runningTotals = battle ? battle.players.map((_, p) => battle.rounds.reduce((s, rd, ri) => s + (ri < round || finished ? rd.drops[p].price : 0), 0)) : [];

  return (
    <div className="page battles-page game-page" style={{ '--accent': '#fb923c' }}>
      <div className="game-hero">
        <span className="eyebrow"><i /> BATTLE ARENA</span>
        <h1>Битви <span className="grad">кейсів</span></h1>
        <p>Обери режим і до 5 кейсів. Усі учасники відкривають ті самі кейси — переможець забирає весь дроп.</p>
      </div>

      <section className="battle-setup panel">
        <div className="battle-setup__row">
          <div className="modes">
            {MODES.map(m => (
              <button key={m.id} className={`mode ${mode === m.id ? 'is-active' : ''}`} disabled={running} onClick={() => { setMode(m.id); sound.click(); }}>
                <b>{m.label}</b><small>{m.hint}</small>
              </button>
            ))}
          </div>
          <div className="battle-setup__start">
            <span>Вхід: <b>{uah(cost)}</b></span>
            <label className="switch"><input type="checkbox" checked={fast} onChange={e => setFast(e.target.checked)} /><span className="switch__ui" /> ⚡ Швидко</label>
            <button className="btn btn--primary btn--lg" disabled={!queue.length || running || user.balance < cost} onClick={start}>⚔️ Почати битву</button>
          </div>
        </div>

        <div className="battle-queue">
          {queue.length === 0 && <span className="placeholder">Додайте кейси зі списку нижче (до 5)</span>}
          {queue.map((id, i) => {
            const c = catalog.cases.find(x => x.id === id);
            return (
              <button key={i} className="queue-chip" disabled={running} onClick={() => setQueue(q => q.filter((_, j) => j !== i))} title="Прибрати">
                <span>Р{i + 1}</span> {c.name} · {uah(c.price, { short: true })} ✕
              </button>
            );
          })}
        </div>

        <div className="panel__head">
          <h3>Кейси для битви</h3>
          <input className="input" placeholder="Пошук кейса…" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <div className="battle-picker scroll-box">
          {pickable.map(c => (
            <button key={c.id} className="picker-case" onClick={() => add(c.id)} disabled={running} style={{ '--accent': c.accent }}>
              <CaseArt caseObj={c} />
              <span>{c.name}</span>
              <b>{uah(c.price, { short: true })}</b>
            </button>
          ))}
        </div>
      </section>

      {battle && (
        <section className="arena panel" ref={arenaRef}>
          <div className="arena__head">
            <h3>{finished ? 'Битву завершено' : `Раунд ${round + 1} / ${battle.rounds.length}`}</h3>
            {finished && (
              <div className={`arena__result ${battle.won ? 'is-win' : 'is-lose'}`}>
                {battle.won ? <>🏆 Перемога! Виграш: <b>{uah(battle.prizeValue)}</b></> : <>💀 Поразка. Переміг: {battle.players.filter(p => p.team === battle.winnerTeam).map(p => p.name).join(' + ')}</>}
                {battle.won && <button className="btn btn--sm btn--green" onClick={() => setPrize(battle.rounds.flatMap(r => r.drops))}>Переглянути виграш</button>}
              </div>
            )}
          </div>
          <div className={`arena__cols arena__cols--${battle.players.length}`}>
            {battle.players.map((p, pi) => {
              const isWinner = finished && p.team === battle.winnerTeam;
              return (
                <div key={pi} className={`arena__col ${isWinner ? 'is-winner' : ''} ${finished && !isWinner ? 'is-loser' : ''} ${p.team === battle.players[0].team ? 'is-mine' : ''}`}>
                  <div className="arena__player">
                    <span className="avatar avatar--sm">{p.bot ? '🤖' : '👤'}</span>
                    <b>{p.name}</b>
                    {battle.players.length === 4 && <small>Команда {p.team + 1}</small>}
                    <span className="arena__total">{uah(runningTotals[pi])}</span>
                  </div>
                  {!finished && (
                    <Reel caseObj={catalog.cases.find(c => c.id === battle.rounds[round].caseId)} drop={battle.rounds[round].drops[pi]}
                      active key={`${round}-${pi}`} fast={fast} withSound={pi === 0} />
                  )}
                  <div className="arena__drops">
                    {battle.rounds.map((rd, ri) => {
                      if (!revealed(ri)) return null;
                      const d = rd.drops[pi];
                      const s = catalog.skins[d.skinId];
                      return (
                        <div key={ri} className="arena__drop" style={{ '--c': catalog.tiers[s.tier].color }}>
                          <SkinImage skin={s} size={128} />
                          <span>{s.weapon} | {s.finish}</span>
                          <b>{uah(d.price)}</b>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          {finished && (
            <div className="arena__again">
              <button className="btn btn--primary" onClick={() => { setBattle(null); setRound(-1); start(); }} disabled={user.balance < cost}>↻ Ще одна битва за {uah(cost)}</button>
              <button className="btn btn--ghost" onClick={() => { setBattle(null); setRound(-1); }}>Змінити налаштування</button>
            </div>
          )}
        </section>
      )}

      {prize && <WinModal drops={prize} title="Виграш у битві" onClose={() => setPrize(null)} />}
    </div>
  );
}
