// =====================================================================
//  РУЛЕТКА ВІДКРИТТЯ КЕЙСА (Студент 2 — ігрові механіки)
//  Як це працює:
//   1. Сервер уже визначив виграш (winner).
//   2. Будуємо стрічку з ~60 випадкових предметів кейса, а виграшний
//      ставимо на позицію WIN_INDEX.
//   3. CSS-transition плавно зсуває стрічку (cubic-bezier = різкий старт
//      і довге гальмування), щоб виграшна картка зупинилась під вказівником.
//   4. requestAnimationFrame стежить за позицією й «клацає» звуком,
//      коли під вказівником проїжджає нова картка.
// =====================================================================
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../store.jsx';
import SkinImage from '../components/SkinImage.jsx';
import { sound } from './sounds.js';

export const TRACK_LENGTH = 60;
export const WIN_INDEX = 50;

/** Випадковий предмет для «декорації» стрічки (рідкісні трохи частіше — для інтриги). */
function decorPick(caseObj) {
  const weights = caseObj.items.map(i => Math.pow(i.chance, 0.7));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r < 0) return caseObj.items[i].skinId;
  }
  return caseObj.items[0].skinId;
}

export default function Roulette({ caseObj, winner, spinKey, fast, compact, withSound, onDone }) {
  const { catalog } = useApp();
  const trackRef = useRef(null);
  const viewRef = useRef(null);
  const [landed, setLanded] = useState(false);

  // Нова стрічка для кожного запуску (spinKey змінюється при кожному відкритті).
  const track = useMemo(() => {
    const ids = Array.from({ length: TRACK_LENGTH }, () => decorPick(caseObj));
    if (winner) ids[WIN_INDEX] = winner.skinId;
    return ids;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseObj.id, spinKey]);

  useLayoutEffect(() => {
    const el = trackRef.current;
    const view = viewRef.current;
    if (!el || !view) return;
    const card = el.children[0];
    const step = card.offsetWidth + parseFloat(getComputedStyle(el).columnGap || '0');
    const center = view.offsetWidth / 2;
    setLanded(false);

    if (!winner) {
      // Стан очікування: стрічка стоїть по центру.
      el.style.transition = 'none';
      el.style.transform = `translateX(${-(WIN_INDEX * step + step / 2 - center)}px)`;
      return;
    }

    const jitter = (Math.random() - 0.5) * (card.offsetWidth * 0.8);
    const target = -(WIN_INDEX * step + step / 2 - center + jitter);
    const duration = fast ? 1400 : 6800;

    el.style.transition = 'none';
    el.style.transform = `translateX(${-(8 * step)}px)`;
    void el.offsetWidth; // примусовий reflow, щоб браузер «запам'ятав» стартову позицію
    el.style.transition = `transform ${duration}ms cubic-bezier(0.08, 0.6, 0.12, 1)`;
    el.style.transform = `translateX(${target}px)`;

    // Звук «клацання» на кожній картці
    let raf;
    let last = -1;
    const watch = () => {
      const x = new DOMMatrixReadOnly(getComputedStyle(el).transform).m41;
      const idx = Math.floor((center - x) / step);
      if (idx !== last) {
        if (withSound && last !== -1) sound.tick();
        last = idx;
      }
      raf = requestAnimationFrame(watch);
    };
    raf = requestAnimationFrame(watch);

    const done = setTimeout(() => {
      cancelAnimationFrame(raf);
      // Доводимо картку точно до центру — гарний фінальний «доїзд»
      el.style.transition = 'transform 380ms ease-out';
      el.style.transform = `translateX(${-(WIN_INDEX * step + step / 2 - center)}px)`;
      setTimeout(() => {
        setLanded(true);
        onDone?.();
      }, 420);
    }, duration + 60);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(done);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinKey]);

  return (
    <div className={`roulette ${compact ? 'roulette--compact' : ''} ${landed ? 'is-landed' : ''}`}>
      <div className="roulette__pointer" />
      <div className="roulette__view" ref={viewRef}>
        <div className="roulette__track" ref={trackRef}>
          {track.map((id, i) => {
            const skin = catalog.skins[id];
            const color = catalog.tiers[skin.tier].color;
            const isWin = landed && i === WIN_INDEX;
            return (
              <div key={i} className={`roulette__item ${isWin ? 'is-win' : ''}`} style={{ '--c': color }}>
                <SkinImage skin={skin} size={192} />
                <span className="roulette__weapon">{skin.weapon}</span>
                <span className="roulette__name">{skin.finish}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
