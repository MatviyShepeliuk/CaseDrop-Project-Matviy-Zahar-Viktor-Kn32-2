// =====================================================================
//  КОРЕНЕВИЙ КОМПОНЕНТ І МАРШРУТИ (Студент 1 — Frontend)
//  React Router: кожна сторінка має власну адресу (/case/:id, /upgrade …)
// =====================================================================
import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { useApp } from './store.jsx';
import Header from './components/Header.jsx';
import LiveFeed from './components/LiveFeed.jsx';
import Footer from './components/Footer.jsx';
import Toasts from './components/Toasts.jsx';
import CasesPage from './pages/CasesPage.jsx';
import CasePage from './pages/CasePage.jsx';
import UpgradePage from './pages/UpgradePage.jsx';
import ContractsPage from './pages/ContractsPage.jsx';
import BattlesPage from './pages/BattlesPage.jsx';
import BonusPage from './pages/BonusPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import LeaderboardPage from './pages/LeaderboardPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

function Loader({ error }) {
  return (
    <div className="boot">
      <div className="boot__logo"><span>CS2</span> CASE DROP</div>
      {error ? (
        <>
          <p className="boot__error">⚠ {error}</p>
          <button className="btn btn--primary" onClick={() => location.reload()}>Спробувати ще раз</button>
        </>
      ) : (
        <>
          <div className="boot__bar"><i /></div>
          <p className="boot__hint">Завантажуємо скіни та кейси… (перший запуск безкоштовного сервера може тривати до хвилини)</p>
        </>
      )}
    </div>
  );
}

export default function App() {
  const { catalog, user, error } = useApp();
  const { pathname } = useLocation();

  // Фігурні дужки важливі: новіші браузери повертають з scrollTo() Promise,
  // а React сприйняв би його як функцію очищення ефекту.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  if (!catalog || !user) return <Loader error={error} />;

  return (
    <div className="app">
      <Header />
      <LiveFeed />
      <main className="main">
        <Routes>
          <Route path="/" element={<CasesPage />} />
          <Route path="/case/:id" element={<CasePage />} />
          <Route path="/battles" element={<BattlesPage />} />
          <Route path="/upgrade" element={<UpgradePage />} />
          <Route path="/contracts" element={<ContractsPage />} />
          <Route path="/bonus" element={<BonusPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/top" element={<LeaderboardPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
      <Toasts />
    </div>
  );
}
