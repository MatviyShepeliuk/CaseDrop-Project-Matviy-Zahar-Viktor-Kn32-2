// =====================================================================
//  ГЛОБАЛЬНИЙ СТАН ДОДАТКУ (Студент 1 — Frontend)
//  React Context: каталог, поточний користувач, сповіщення (toast),
//  ранги. Будь-який компонент отримує їх через хук useApp().
// =====================================================================
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, getToken, setToken } from './api.js';
import { sound } from './game/sounds.js';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export function AppProvider({ children }) {
  const [catalog, setCatalog] = useState(null);
  const [config, setConfig] = useState(null);
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [soundOn, setSoundOn] = useState(sound.enabled);
  const toastId = useRef(0);

  const toast = useCallback((text, type = 'info') => {
    const id = ++toastId.current;
    setToasts(t => [...t.slice(-3), { id, text, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3800);
  }, []);

  // Початкове завантаження: каталог + налаштування + сесія (або новий гість).
  useEffect(() => {
    (async () => {
      try {
        const [cat, cfg] = await Promise.all([api.catalog(), api.config()]);
        setCatalog(cat);
        setConfig(cfg);
        let me = null;
        if (getToken()) me = await api.me().then(r => r.user).catch(() => null);
        if (!me) {
          const r = await api.guest();
          setToken(r.token);
          me = r.user;
        }
        setUser(me);
      } catch (e) {
        setError(e.message);
      }
    })();
  }, []);

  const login = useCallback(async (name, password) => {
    const r = await api.login(name, password);
    setToken(r.token);
    setUser(r.user);
  }, []);

  const register = useCallback(async (name, password) => {
    const r = await api.register(name, password);
    setToken(r.token);
    setUser(r.user);
  }, []);

  const logout = useCallback(async () => {
    await api.logout().catch(() => {});
    const r = await api.guest();
    setToken(r.token);
    setUser(r.user);
  }, []);

  const toggleSound = useCallback(() => {
    sound.setEnabled(!sound.enabled);
    setSoundOn(sound.enabled);
  }, []);

  /** Інформація про ранг за кількістю XP. */
  const rankInfo = useCallback(xp => {
    const ranks = config?.ranks || [];
    let idx = 0;
    ranks.forEach((r, i) => { if (xp >= r.xp) idx = i; });
    const current = ranks[idx];
    const next = ranks[idx + 1] || null;
    const progress = next ? (xp - current.xp) / (next.xp - current.xp) : 1;
    return { current, next, progress, all: ranks };
  }, [config]);

  /** Об'єднує предмет інвентаря з даними скіна з каталогу. */
  const view = useCallback(item => {
    const skin = catalog?.skins[item.skinId];
    const tier = catalog?.tiers[skin?.tier];
    return { ...item, skin, tier, color: tier?.color || '#4b69ff' };
  }, [catalog]);

  const value = useMemo(() => ({
    catalog, config, user, setUser, error, toast, toasts,
    login, register, logout, soundOn, toggleSound, rankInfo, view,
    skin: id => catalog?.skins[id],
    caseById: id => catalog?.cases.find(c => c.id === id)
  }), [catalog, config, user, error, toast, toasts, login, register, logout, soundOn, toggleSound, rankInfo, view]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
