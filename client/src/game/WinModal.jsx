// =====================================================================
//  ВІКНО ВИГРАШУ (Студент 2 — ігрові механіки)
//  Показує випалі предмети: продати одразу або залишити в інвентарі.
// =====================================================================
import { useState } from 'react';
import Modal from '../components/Modal.jsx';
import SkinImage from '../components/SkinImage.jsx';
import { useApp } from '../store.jsx';
import { api } from '../api.js';
import { sound } from './sounds.js';
import { uah } from '../utils.js';

export default function WinModal({ drops, onClose, onAgain, againLabel, title = 'Ваш дроп!' }) {
  const { view, setUser, toast } = useApp();
  const [sold, setSold] = useState(new Set());
  const [busy, setBusy] = useState(false);
  if (!drops?.length) return null;

  const items = drops.map(view);
  const left = items.filter(i => !sold.has(i.uid));
  const total = left.reduce((s, i) => s + i.price, 0);
  const best = items.reduce((a, b) => (b.price > a.price ? b : a));

  async function sell(uids) {
    if (!uids.length || busy) return;
    setBusy(true);
    try {
      const r = await api.sell(uids);
      setUser(r.user);
      sound.coin();
      toast(`Продано на ${uah(r.total)}`, 'success');
      const next = new Set([...sold, ...uids]);
      setSold(next);
      if (next.size === items.length) onClose();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} wide className="win-modal" >
      <div className="win-modal__glow" style={{ '--c': best.color }} />
      <h2 className="modal__title">{title}</h2>
      <div className={`win-grid win-grid--${Math.min(items.length, 5)}`}>
        {items.map((it, i) => (
          <div key={it.uid} className={`win-item ${sold.has(it.uid) ? 'is-sold' : ''}`} style={{ '--c': it.color, '--d': `${i * 90}ms` }}>
            <div className="win-item__rarity">{it.tier.name}</div>
            <SkinImage skin={it.skin} size={360} className="win-item__img" />
            <div className="win-item__name">
              <small>{it.stattrak && <b className="st">StatTrak™ </b>}{it.skin.weapon}</small>
              <span>{it.skin.finish}</span>
            </div>
            <div className="win-item__meta">
              {it.wear && <span>{it.wear}</span>}
              {it.float !== null && <span>float {it.float.toFixed(4)}</span>}
            </div>
            <div className="win-item__price">{uah(it.price)}</div>
            {sold.has(it.uid)
              ? <span className="win-item__sold">Продано</span>
              : <button className="btn btn--sm btn--ghost" disabled={busy} onClick={() => sell([it.uid])}>Продати</button>}
          </div>
        ))}
      </div>
      <div className="win-modal__actions">
        {left.length > 0 && (
          <button className="btn btn--green btn--lg" disabled={busy} onClick={() => sell(left.map(i => i.uid))}>
            💰 Продати {left.length > 1 ? 'все' : ''} за {uah(total)}
          </button>
        )}
        <button className="btn btn--ghost btn--lg" onClick={onClose}>🎒 Забрати в інвентар</button>
        {onAgain && <button className="btn btn--primary btn--lg" onClick={onAgain}>{againLabel || '↻ Ще раз'}</button>}
      </div>
    </Modal>
  );
}
