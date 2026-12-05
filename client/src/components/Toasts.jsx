// Спливаючі сповіщення (Студент 1 — Frontend)
import { useApp } from '../store.jsx';

const ICON = { info: 'ℹ️', success: '✅', error: '⚠️', rank: '🎖️' };

export default function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map(t => (
        <div key={t.id} className={`toast toast--${t.type}`}>
          <span>{ICON[t.type] || ICON.info}</span> {t.text}
        </div>
      ))}
    </div>
  );
}
