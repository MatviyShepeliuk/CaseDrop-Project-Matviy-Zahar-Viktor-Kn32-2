// =====================================================================
//  ГОЛОВНА: КАТАЛОГ КЕЙСІВ (Студент 1 — Frontend)
//  Банер, статистика сайту, фільтри, пошук, сортування, сітка кейсів.
// =====================================================================
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store.jsx';
import { api } from '../api.js';
import CaseCard from '../components/CaseCard.jsx';
import SkinImage from '../components/SkinImage.jsx';
import { num, plural, uah } from '../utils.js';

const FILTERS = [
  { id: 'all', label: 'Усі' },
  { id: 'custom', label: '✦ Авторські' },
  { id: 'official', label: '🎖 Офіційні CS2' },
  { id: 'cheap', label: 'До 50 ₴', test: c => c.price <= 5000 },
  { id: 'mid', label: '50 – 250 ₴', test: c => c.price > 5000 && c.price <= 25000 },
  { id: 'high', label: '250 ₴+', test: c => c.price > 25000 }
];

const SORTS = {
  default: { label: 'За замовчуванням', fn: null },
  'price-asc': { label: 'Спочатку дешеві', fn: (a, b) => a.price - b.price },
  'price-desc': { label: 'Спочатку дорогі', fn: (a, b) => b.price - a.price },
  name: { label: 'За назвою', fn: (a, b) => a.name.localeCompare(b.name) }
};

export default function CasesPage() {
  const { catalog, user } = useApp();
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('default');
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const load = () => api.stats().then(setStats).catch(() => {});
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, []);

  const list = useMemo(() => {
    const f = FILTERS.find(x => x.id === filter);
    const q = query.trim().toLowerCase();
    let res = catalog.cases.filter(c => {
      if (f.test && !f.test(c)) return false;
      if ((filter === 'custom' || filter === 'official') && c.group !== filter) return false;
      if (!q) return true;
      // пошук і за назвою кейса, і за предметами всередині
      return c.name.toLowerCase().includes(q) || c.items.some(i => catalog.skins[i.skinId].name.toLowerCase().includes(q));
    });
    if (SORTS[sort].fn) res = [...res].sort(SORTS[sort].fn);
    return res;
  }, [catalog, filter, query, sort]);

  const custom = list.filter(c => c.group === 'custom');
  const official = list.filter(c => c.group === 'official');
  const grouped = filter === 'all' && sort === 'default';

  // Найдорожчий предмет на сайті — для банера
  const heroSkins = ['AWP | Dragon Lore', 'M4A4 | Howl', '★ Karambit | Fade']
    .map(n => Object.values(catalog.skins).find(s => s.name === n)).filter(Boolean);

  return (
    <div className="page cases-page">
      <section className="hero">
        <div className="hero__copy">
          <span className="eyebrow"><i /> СИМУЛЯТОР КЕЙСІВ COUNTER-STRIKE 2</span>
          <h1>Відкривай кейси.<br /><span className="grad">Лови легендарний дроп.</span></h1>
          <p>
            {catalog.cases.length} кейсів, понад {num(Object.keys(catalog.skins).length)} справжніх скінів CS2 і демо-рахунок
            на <b>10 000 ₴</b>. Битви, апгрейди та контракти — усе як на справжніх сайтах, але без ризику для гаманця.
          </p>
          <div className="hero__actions">
            <a href="#catalog" className="btn btn--primary btn--lg">Обрати кейс</a>
            <Link to="/battles" className="btn btn--ghost btn--lg">⚔️ Битви кейсів</Link>
          </div>
          <div className="hero__stats">
            <div><b>{num(stats?.casesOpened ?? 0)}</b><span>кейсів відкрито</span></div>
            <div><b>{num(stats?.users ?? 0)}</b><span>гравців</span></div>
            <div><b><i className="live__dot" /> {num(stats?.online ?? 0)}</b><span>онлайн зараз</span></div>
          </div>
        </div>
        <div className="hero__visual" aria-hidden="true">
          <div className="hero__ring" />
          <div className="hero__ring hero__ring--2" />
          {heroSkins.map((s, i) => <SkinImage key={s.id} skin={s} size={512} className={`hero__skin hero__skin--${i}`} />)}
        </div>
      </section>

      {user.guest && user.stats.casesOpened > 0 && (
        <div className="notice">
          💾 Ви граєте як гість. <Link to="/login?mode=register">Зареєструйтесь</Link>, щоб зберегти інвентар і потрапити в рейтинг.
        </div>
      )}

      <div className="toolbar" id="catalog">
        <div className="chips">
          {FILTERS.map(f => (
            <button key={f.id} className={`chip ${filter === f.id ? 'is-active' : ''}`} onClick={() => setFilter(f.id)}>{f.label}</button>
          ))}
        </div>
        <div className="toolbar__right">
          <input className="input" type="search" placeholder="Пошук кейса або скіна…" value={query} onChange={e => setQuery(e.target.value)} />
          <select className="input" value={sort} onChange={e => setSort(e.target.value)} aria-label="Сортування">
            {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
      </div>

      {list.length === 0 && <div className="empty">😕 Нічого не знайдено за запитом «{query}»</div>}

      {grouped ? (
        <>
          <CaseSection title="Авторські кейси" subtitle="Тематичні колекції, зібрані спеціально для CASE DROP" list={custom} balance={user.balance} />
          <CaseSection title="Офіційні кейси CS2" subtitle="Справжній вміст і офіційні шанси випадіння Valve" list={official} balance={user.balance} />
        </>
      ) : (
        <CaseSection title={`Знайдено: ${list.length} ${plural(list.length, ['кейс', 'кейси', 'кейсів'])}`} list={list} balance={user.balance} />
      )}

      <section className="features">
        {[
          ['🎯', 'Чесні шанси', 'Результат визначає сервер криптографічним генератором. Шанс кожного предмета відкритий.'],
          ['⚔️', 'Битви з ботами', 'Режими 1×1, 1×1×1, 2×2 та Underdog — переможець забирає весь дроп.'],
          ['⬆️', 'Апгрейд і контракти', 'Перетворюй дешеві скіни на дорожчі або збирай контракт 10 → 1.'],
          ['🛡️', 'Без реальних грошей', 'Демо-рахунок 10 000 ₴. Скіни не виводяться — тільки гра та статистика.']
        ].map(([i, t, d]) => (
          <div className="feature" key={t}><span>{i}</span><b>{t}</b><p>{d}</p></div>
        ))}
      </section>
    </div>
  );
}

function CaseSection({ title, subtitle, list, balance }) {
  if (!list.length) return null;
  return (
    <section className="case-section">
      <div className="section-head">
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="case-grid">
        {list.map(c => <CaseCard key={c.id} caseObj={c} affordable={balance >= c.price} />)}
      </div>
    </section>
  );
}

