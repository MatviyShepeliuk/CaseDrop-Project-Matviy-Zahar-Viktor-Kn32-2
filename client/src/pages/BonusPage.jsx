// =====================================================================
//  БОНУСНЕ КОЛЕСО (Студент 2 — ігрові механіки)
//  Раз на 4 години — безкоштовний спін. Сервер повертає номер сектора,
//  а колесо (CSS conic-gradient) обертається так, щоб цей сектор
//  зупинився під стрілкою.
// =====================================================================
import { useEffect, useState } from 'react';
import { useApp } from '../store.jsx';
import { api } from '../api.js';
import { sound } from '../game/sounds.js';
import { confetti } from '../game/effects.js';
import Modal from '../components/Modal.jsx';
import { timeLeft, uah } from '../utils.js';

const COLORS = ['#1e293b', '#7e22ce', '#0f766e', '#b45309', '#1d4ed8', '#be123c', '#047857', '#ca8a04'];

export default function BonusPage() {
  const { user, setUser, config, toast } = useApp();
  const segments = config.bonus.segments;
  const seg = 360 / segments.length;
  const [now, setNow] = useState(Date.now());
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [won, setWon] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const readyAt = user.bonusAt + config.bonus.cooldown;
  const ready = now >= readyAt;

  async function spin() {
    if (!ready || spinning) return;
    setSpinning(true);
    setWon(null);
    try {
      const r = await api.bonus();
      // Центр сектора i має опинитись угорі (під стрілкою)
      const targetInSpin = 360 - (r.segment * seg + seg / 2);
      const jitter = (Math.random() - 0.5) * seg * 0.6;
      const base = rotation - (rotation % 360);
      setRotation(base + 360 * 7 + targetInSpin + jitter);
      sound.whoosh();
      // «клацання» під час обертання, що поступово сповільнюється
      let d = 40, t = 0;
      const tick = () => { sound.tick(); t += d; d *= 1.09; if (t < 5200) setTimeout(tick, d); };
      tick();
      setTimeout(() => {
        setUser(r.user);
        setSpinning(false);
        setWon(r.amount);
        sound.win(r.amount >= 50000 ? 'covert' : 'classified');
        confetti({ count: r.amount >= 50000 ? 220 : 90 });
      }, 6100);
    } catch (e) {
      toast(e.message, 'error');
      setSpinning(false);
    }
  }

  async function reset() {
    try {
      const r = await api.reset();
      setUser(r.user);
      setConfirmReset(false);
      sound.coin();
      toast('Демо-рахунок відновлено: 10 000 ₴', 'success');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  const gradient = `conic-gradient(${segments.map((_, i) => `${COLORS[i % COLORS.length]} ${i * seg}deg ${(i + 1) * seg}deg`).join(',')})`;

  return (
    <div className="page bonus-page game-page" style={{ '--accent': '#fbbf24' }}>
      <div className="game-hero">
        <span className="eyebrow"><i /> DAILY REWARDS</span>
        <h1>Бонусне <span className="grad">колесо</span></h1>
        <p>Безкоштовний спін кожні 4 години. Головний приз — 5 000 ₴ на демо-рахунок!</p>
      </div>

      <section className="bonus">
        <div className="wheel-wrap">
          <div className="wheel__pointer">▼</div>
          <div className="wheel" style={{ background: gradient, transform: `rotate(${rotation}deg)`, transition: spinning ? 'transform 6s cubic-bezier(0.12, 0.65, 0.08, 1)' : 'none' }}>
            {segments.map((s, i) => (
              <span key={i} className="wheel__label" style={{ transform: `rotate(${i * seg + seg / 2}deg)` }}>
                <b>{uah(s.amount, { short: true }).replace(',00', '')}</b>
              </span>
            ))}
            <span className="wheel__hub">🎁</span>
          </div>
        </div>

        <div className="bonus__info panel">
          {won !== null ? (
            <div className="bonus__won">Ви виграли <b>{uah(won)}</b> 🎉</div>
          ) : ready ? (
            <div className="bonus__ready">Бонус готовий!</div>
          ) : (
            <div className="bonus__timer"><span>Наступний спін через</span><b>{timeLeft(readyAt - now)}</b></div>
          )}
          <button className="btn btn--primary btn--xl" onClick={spin} disabled={!ready || spinning}>{spinning ? 'Крутиться…' : '🎡 Крутити колесо'}</button>
          <ul className="bonus__odds">
            {[...segments].sort((a, b) => a.amount - b.amount).map(s => (
              <li key={s.amount}><span>{uah(s.amount, { short: true })}</span><b>{s.weight}%</b></li>
            ))}
          </ul>
          <div className="bonus__reset">
            <p>Закінчились гроші? Можна будь-коли повернути демо-рахунок до <b>10 000 ₴</b> (інвентар буде очищено).</p>
            <button className="btn btn--ghost btn--sm" onClick={() => setConfirmReset(true)}>♻ Скинути демо-рахунок</button>
          </div>
        </div>
      </section>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="Скинути демо-рахунок?">
        <p className="modal__text">Баланс стане 10 000 ₴, а всі предмети з інвентаря буде видалено. Ранг і статистика збережуться.</p>
        <div className="modal__actions">
          <button className="btn btn--ghost" onClick={() => setConfirmReset(false)}>Скасувати</button>
          <button className="btn btn--danger" onClick={reset}>Так, скинути</button>
        </div>
      </Modal>
    </div>
  );
}
