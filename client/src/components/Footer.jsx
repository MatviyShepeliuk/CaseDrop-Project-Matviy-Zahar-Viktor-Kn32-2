// Підвал сайту (Студент 1 — Frontend)
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__brand">
          <Link to="/" className="logo"><span className="logo__badge">CS2</span><span className="logo__text">CASE<b>DROP</b></span></Link>
          <p>Навчальний проєкт: симулятор відкриття кейсів Counter-Strike 2 з демо-рахунком. Реальні гроші не використовуються, скіни не виводяться.</p>
        </div>
        <div className="footer__cols">
          <div>
            <h4>Гра</h4>
            <Link to="/">Кейси</Link><Link to="/battles">Битви</Link><Link to="/upgrade">Апгрейд</Link><Link to="/contracts">Контракти</Link>
          </div>
          <div>
            <h4>Спільнота</h4>
            <Link to="/top">Рейтинг гравців</Link><Link to="/bonus">Бонус</Link><Link to="/profile">Мій профіль</Link>
          </div>
          <div>
            <h4>Інформація</h4>
            <Link to="/about">Про проєкт і FAQ</Link>
            <a href="https://wiki.cs.money/ru" target="_blank" rel="noreferrer">Вікі скінів CS2</a>
          </div>
        </div>
      </div>
      <div className="footer__legal">
        © {new Date().getFullYear()} CS2 CASE DROP · React + Node.js · Counter-Strike 2 та зображення предметів належать Valve Corporation. Сайт не пов’язаний із Valve.
      </div>
    </footer>
  );
}
