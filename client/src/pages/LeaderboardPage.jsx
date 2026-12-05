// Рейтинг гравців (Студент 1 — Frontend)
import { useEffect, useState } from 'react';
import { useApp } from '../store.jsx';
import { api } from '../api.js';
import SkinImage from '../components/SkinImage.jsx';
import { num, uah } from '../utils.js';

const TABS = [
  { id: 'netWorth', label: '💰 Статки', hint: 'Баланс + вартість інвентаря' },
  { id: 'bestDrop', label: '💎 Найкращий дроп', hint: 'Найдорожчий предмет за весь час' },
  { id: 'xp', label: '🎖 Досвід', hint: 'Найбільше XP та найвищі ранги' }
];

export default function LeaderboardPage() {
  const { user, catalog } = useApp();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('netWorth');
  const [error, setError] = useState(null);

  useEffect(() => {
    api.leaderboard().then(setData).catch(e => setError(e.message));
  }, []);

  const rows = data?.[tab] || [];
  return (
    <div className="page top-page">
      <div className="game-hero" style={{ '--accent': '#fbbf24' }}>
        <span className="eyebrow"><i /> LEADERBOARD</span>
        <h1>Рейтинг <span className="grad">гравців</span></h1>
        <p>{TABS.find(t => t.id === tab).hint}. Потрапити в таблицю може будь-хто, хто відкрив хоча б один кейс.</p>
      </div>
      <div className="chips">
        {TABS.map(t => <button key={t.id} className={`chip ${tab === t.id ? 'is-active' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>)}
      </div>
      {error && <div className="empty">⚠ {error}</div>}
      {!data && !error && <div className="empty">Завантаження…</div>}
      {data && (
        <div className="table-wrap panel">
          <table className="table">
            <thead><tr><th>#</th><th>Гравець</th><th>Ранг</th><th>Кейсів</th><th>{tab === 'bestDrop' ? 'Найкращий дроп' : tab === 'xp' ? 'XP' : 'Статки'}</th></tr></thead>
            <tbody>
              {rows.map((r, i) => {
                const drop = r.bestDrop && catalog.skins[r.bestDrop.skinId];
                return (
                  <tr key={r.name} className={r.name === user.name ? 'is-me' : ''}>
                    <td className="table__pos">{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td>
                    <td><b>{r.name}</b>{r.guest && <small className="muted"> гість</small>}</td>
                    <td style={{ color: r.rank.color }}>{r.rank.name}</td>
                    <td>{num(r.casesOpened)}</td>
                    <td>
                      {tab === 'netWorth' && <b className="pos">{uah(r.netWorth, { short: true })}</b>}
                      {tab === 'xp' && <b>{num(r.xp)} XP</b>}
                      {tab === 'bestDrop' && drop && (
                        <span className="table__drop" style={{ '--c': catalog.tiers[drop.tier].color }}>
                          <SkinImage skin={drop} size={128} /> {drop.name} · <b>{uah(r.bestDrop.price, { short: true })}</b>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan="5" className="muted">Поки що порожньо — станьте першим!</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
