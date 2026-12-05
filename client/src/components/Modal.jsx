// Модальне вікно (Студент 1 — Frontend). Закривається клавішею Esc або кліком по фону.
// Рендериться через портал прямо в <body>, щоб завжди бути по центру екрана.
import { useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function Modal({ open, onClose, title, children, wide = false, className = '' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = e => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="modal" onMouseDown={e => e.target === e.currentTarget && onClose?.()} role="dialog" aria-modal="true">
      <div className={`modal__card ${wide ? 'modal__card--wide' : ''} ${className}`}>
        {onClose && <button className="modal__close" onClick={onClose} aria-label="Закрити">✕</button>}
        {title && <h2 className="modal__title">{title}</h2>}
        {children}
      </div>
    </div>,
    document.body
  );
}
