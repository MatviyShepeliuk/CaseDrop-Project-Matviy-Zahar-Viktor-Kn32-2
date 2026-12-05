// =====================================================================
//  ПРОФІЛЬ ТА ІНВЕНТАР (Студент 1 — Frontend)
//  Ранг і прогрес, статистика, найкращий дроп, інвентар з пошуком,
//  фільтрами, сортуванням, масовим продажем; таблиця 35 рангів.
// =====================================================================
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../store.jsx';
import { api } from '../api.js';
import ItemCard from '../components/ItemCard.jsx';
import SkinImage from '../components/SkinImage.jsx';
import Modal from '../components/Modal.jsx';
import { sound } from '../game/sounds.js';
import { num, uah } from '../utils.js';

const SORTS = {
  new: ['Спочатку нові', (a, b) => b.obtainedAt - a.obtainedAt],
  'price-desc': ['Спочатку дорогі', (a, b) => b.price - a.price],
  'price-asc': ['Спочатку дешеві', (a, b) => a.price - b.price],
  rarity: ['За рідкістю', (a, b) => b.tier.order - a.tier.order || b.price - a.price]
};

export default function ProfilePage() {
  const { user, setUser, view, rankInfo, catalog, toast } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState('all');
  const [sort, setSort] = useState('new');
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState([]);
  const [confirm, setConfirm] = useState(null);
  const [showRanks, setShowRanks] = useState(false);
  const [busy, setBusy] = useState(false);

  const { current, next, progress, all } = rankInfo(user.xp);
  const items = useMemo(() => user.inventory.map(view), [user.inventory, view]);
  const invValue = items.reduce((s, i) => s + i.price, 0);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(i => (tier === 'all' || i.skin.tier === tier) && (!q || i.skin.name.toLowerCase().includes(q))).sort(SORTS[sort][1]);
  }, [items, query, tier, sort]);
  const selectedValue = items.filter(i => selected.includes(i.uid)).reduce((s, i) => s + i.price, 0);
  const best = user.stats.bestDrop && catalog.skins[user.stats.bestDrop.skinId];
  const profit = user.stats.won - user.stats.spent;

  async function sell(uids, all = false) {
    setBusy(true);
    try {
      const r = all ? await api.sellAll() : await api.sell(uids);
      setUser(r.user);
      sound.coin();
      toast(`Продано ${r.sold} шт. на ${uah(r.total)}`, 'success');
      setSelected([]);
      setConfirm(null);
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  const toggle = uid => setSelected(s => (s.includes(uid) ? s.filter(x => x !== uid) : [...s, uid]));
  const initials = user.name.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase();

  return (
    <div className="page profile-page">
      <section className="profile-card" style={{ '--rank': current.color }}>
        <div className="profile-card__user">
          <div className="avatar avatar--xl">{initials}</div>
          <div>
            <div className="profile-card__badges">
              <span className="rank-badge">РАНГ {current.level} · {current.league}</span>
              {user.guest && <span className="tag tag--accent">ГІСТЬ</span>}
            </div>
            <h1>{user.name}</h1>
            <p className="muted">{current.name} · {num(user.xp)} XP · на сайті з {new Date(user.createdAt).toLocaleDateString('uk-UA')}</p>
            <div className="xp">
              <div className="xp__labels"><span>{next ? `До «${next.name}»` : 'Максимальний ранг!'}</span><span>{next ? `${num(user.xp - current.xp)} / ${num(next.xp - current.xp)} XP` : ''}</span></div>
              <div className="xp__bar"><i style={{ width: `${progress * 100}%` }} /></div>
            </div>
            {user.guest && (
              <div className="notice notice--inline">💾 Гостьовий прогрес може загубитися. <Link to="/login?mode=register">Створіть акаунт</Link> — інвентар збережеться.</div>
            )}
          </div>
        </div>
        <div className="stat-grid">
          <Stat icon="💰" label="Баланс" value={uah(user.balance, { short: true })} />
          <Stat icon="🎒" label="Вартість інвентаря" value={uah(invValue, { short: true })} />
          <Stat icon="📦" label="Відкрито кейсів" value={num(user.stats.casesOpened)} />
          <Stat icon="📈" label="Виграно / витрачено" value={<span className={profit >= 0 ? 'pos' : 'neg'}>{profit >= 0 ? '+' : ''}{uah(profit, { short: true })}</span>} />
          <Stat icon="⚔️" label="Битви (перемоги)" value={`${user.stats.battlesWon} / ${user.stats.battlesPlayed}`} />
          <Stat icon="⬆️" label="Апгрейди (успіх)" value={`${user.stats.upgradesWon} / ${user.stats.upgradesWon + user.stats.upgradesLost}`} />
        </div>
        {best && (
          <div className="best-drop" style={{ '--c': catalog.tiers[best.tier].color }}>
            <span className="muted">Найкращий дроп</span>
            <SkinImage skin={best} size={256} />
            <b>{best.name}</b>
            <span>{user.stats.bestDrop.wear} · {uah(user.stats.bestDrop.price)}</span>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel__head panel__head--wrap">
          <h2>🎒 Інвентар <small>({items.length} шт. · {uah(invValue, { short: true })})</small></h2>
          <div className="toolbar__right">
            <input className="input" type="search" placeholder="Пошук предмета…" value={query} onChange={e => setQuery(e.target.value)} />
            <select className="input" value={tier} onChange={e => setTier(e.target.value)} aria-label="Рідкість">
              <option value="all">Усі рідкості</option>
              {Object.entries(catalog.tiers).map(([k, t]) => <option key={k} value={k}>{t.name}</option>)}
            </select>
            <select className="input" value={sort} onChange={e => setSort(e.target.value)} aria-label="Сортування">
              {Object.entries(SORTS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <button className={`btn btn--ghost ${selectMode ? 'is-active' : ''}`} onClick={() => { setSelectMode(v => !v); setSelected([]); }}>☑ Вибрати</button>
            <button className="btn btn--green" disabled={!items.length || busy} onClick={() => setConfirm('all')}>💰 Продати все</button>
          </div>
        </div>

        {selectMode && (
          <div className="select-bar">
            Вибрано: <b>{selected.length}</b> на суму <b>{uah(selectedValue)}</b>
            <button className="btn btn--sm btn--ghost" onClick={() => setSelected(list.map(i => i.uid))}>Вибрати всі видимі</button>
            <button className="btn btn--sm btn--green" disabled={!selected.length || busy} onClick={() => sell(selected)}>Продати вибрані</button>
          </div>
        )}

        {items.length === 0 ? (
          <div className="empty">
            <span>📦</span>
            <b>Інвентар порожній</b>
            <p>Відкрийте перший кейс — усі предмети з’являться тут.</p>
            <Link to="/" className="btn btn--primary">До кейсів</Link>
          </div>
        ) : (
          <div className="item-grid">
            {list.map(i => (
              <ItemCard key={i.uid} skin={i.skin} color={i.color} price={i.price} wear={i.wear} float={i.float} stattrak={i.stattrak}
                selected={selected.includes(i.uid)} onClick={selectMode ? () => toggle(i.uid) : undefined}>
                {!selectMode && (
                  <div className="item-card__actions">
                    <button className="btn btn--sm btn--green" disabled={busy} onClick={() => sell([i.uid])}>Продати</button>
                    <button className="btn btn--sm btn--ghost" onClick={() => navigate(`/upgrade?uid=${i.uid}`)}>⬆</button>
                  </div>
                )}
              </ItemCard>
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel__head">
          <h2>🎖 Система рангів <small>(35 рангів · 7 ліг)</small></h2>
          <button className="btn btn--ghost btn--sm" onClick={() => setShowRanks(v => !v)}>{showRanks ? 'Сховати' : 'Показати всі'}</button>
        </div>
        <div className="leagues">
          {[...new Set(all.map(r => r.league))].map(league => {
            const rs = all.filter(r => r.league === league);
            const done = rs.filter(r => user.xp >= r.xp).length;
            return (
              <div key={league} className={`league ${rs.some(r => r.level === current.level) ? 'is-current' : ''}`} style={{ '--c': rs[0].color }}>
                <b>{league}</b><small>{done} / {rs.length}</small>
                <div className="league__bar"><i style={{ width: `${(done / rs.length) * 100}%` }} /></div>
              </div>
            );
          })}
        </div>
        {showRanks && (
          <div className="ranks-grid">
            {all.map(r => (
              <div key={r.level} className={`rank-card ${r.level === current.level ? 'is-current' : user.xp >= r.xp ? 'is-done' : ''}`} style={{ '--c': r.color }}>
                <span>#{r.level}</span><b>{r.name}</b><small>{num(r.xp)} XP</small>
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal open={confirm === 'all'} onClose={() => setConfirm(null)} title="Продати весь інвентар?">
        <p className="modal__text">{items.length} предметів буде продано за <b>{uah(invValue)}</b>. Цю дію не можна скасувати.</p>
        <div className="modal__actions">
          <button className="btn btn--ghost" onClick={() => setConfirm(null)}>Скасувати</button>
          <button className="btn btn--green" disabled={busy} onClick={() => sell(null, true)}>Продати все</button>
        </div>
      </Modal>
    </div>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="stat">
      <span className="stat__icon">{icon}</span>
      <span className="stat__label">{label}</span>
      <b className="stat__value">{value}</b>
    </div>
  );
}
