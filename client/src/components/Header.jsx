// =====================================================================
//  ШАПКА САЙТУ (Студент 1 — Frontend)
//  Логотип, навігація, анімований баланс, ранг, звук, меню акаунта.
// =====================================================================
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../store.jsx';
import { uah } from '../utils.js';

const NAV = [
  { to: '/', label: 'Кейси', icon: '📦', end: true },
  { to: '/battles', label: 'Битви', icon: '⚔️' },
  { to: '/upgrade', label: 'Апгрейд', icon: '⬆️' },
  { to: '/contracts', label: 'Контракти', icon: '📜' },
  { to: '/bonus', label: 'Бонус', icon: '🎁' },
  { to: '/top', label: 'Топ', icon: '🏆' }
];

/** Плавна зміна числа (баланс «перелічується»). */
function useAnimatedNumber(value, duration = 600) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf;
    const step = now => {
      const k = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(a + (value - a) * eased));
      if (k < 1) raf = requestAnimationFrame(step);
      else from.current = value;
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); from.current = value; };
  }, [value, duration]);
  return shown;
}

export default function Header() {
  const { user, rankInfo, soundOn, toggleSound, logout, config } = useApp();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const balance = useAnimatedNumber(user.balance);
  const { current } = rankInfo(user.xp);
  const prevBalance = useRef(user.balance);
  const [pulse, setPulse] = useState('');

  useEffect(() => {
    if (user.balance !== prevBalance.current) {
      setPulse(user.balance > prevBalance.current ? 'up' : 'down');
      prevBalance.current = user.balance;
      const t = setTimeout(() => setPulse(''), 700);
      return () => clearTimeout(t);
    }
  }, [user.balance]);

  const bonusReady = Date.now() > user.bonusAt + (config?.bonus.cooldown || 0);
  const initials = user.name.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() || 'CS';

  return (
    <header className="header">
      <div className="header__inner">
        <button className="header__burger" aria-label="Меню" onClick={() => setMobileNav(v => !v)}>☰</button>
        <Link to="/" className="logo" aria-label="На головну">
          <span className="logo__badge">CS2</span>
          <span className="logo__text">CASE<b>DROP</b></span>
        </Link>

        <nav className={`nav ${mobileNav ? 'nav--open' : ''}`} onClick={() => setMobileNav(false)}>
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `nav__link ${isActive ? 'is-active' : ''}`}>
              <span aria-hidden="true">{n.icon}</span> {n.label}
              {n.to === '/bonus' && bonusReady && <i className="nav__dot" title="Бонус доступний" />}
            </NavLink>
          ))}
        </nav>

        <div className="header__right">
          <button className="icon-btn" onClick={toggleSound} title={soundOn ? 'Вимкнути звук' : 'Увімкнути звук'} aria-label="Звук">
            {soundOn ? '🔊' : '🔇'}
          </button>

          <Link to="/bonus" className={`balance balance--${pulse}`} title="Демо-рахунок (віртуальні гроші)">
            <span className="balance__label">ДЕМО-РАХУНОК</span>
            <span className="balance__value">{uah(balance)}</span>
          </Link>

          <div className="account">
            <button className="account__btn" onClick={() => setMenu(v => !v)} aria-expanded={menu}>
              <span className="avatar" style={{ '--rank': current.color }}>{initials}</span>
              <span className="account__info">
                <b>{user.name}</b>
                <small style={{ color: current.color }}>{current.name}</small>
              </span>
            </button>
            {menu && (
              <div className="account__menu" onMouseLeave={() => setMenu(false)}>
                <button onClick={() => { navigate('/profile'); setMenu(false); }}>🎒 Профіль та інвентар</button>
                {user.guest && <button onClick={() => { navigate('/login?mode=register'); setMenu(false); }}>💾 Зберегти прогрес</button>}
                {user.guest
                  ? <button onClick={() => { navigate('/login'); setMenu(false); }}>🔑 Увійти в акаунт</button>
                  : <button onClick={() => { logout(); setMenu(false); }}>🚪 Вийти</button>}
                <button onClick={() => { navigate('/about'); setMenu(false); }}>ℹ️ Про проєкт</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
