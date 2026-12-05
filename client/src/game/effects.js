// =====================================================================
//  ВІЗУАЛЬНІ ЕФЕКТИ (Студент 2 — ігрові механіки)
//  • confetti() — частинки на <canvas>, анімація через requestAnimationFrame
//  • flash()    — кольоровий спалах на весь екран
//  • shake()    — легке «трясіння» елемента
// =====================================================================

export function confetti({ colors = ['#fbbf24', '#f97316', '#eb4b4b', '#fde68a'], count = 160, duration = 3200 } = {}) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-canvas';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const resize = () => {
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  // Частинки вилітають «віялом» з двох нижніх кутів та зверху.
  const parts = Array.from({ length: count }, (_, i) => {
    const side = i % 3;
    const x = side === 0 ? 0 : side === 1 ? innerWidth : Math.random() * innerWidth;
    const y = side === 2 ? -20 : innerHeight * 0.75;
    const angle = side === 0 ? -Math.PI / 3 : side === 1 ? (-2 * Math.PI) / 3 : Math.PI / 2;
    const speed = side === 2 ? 2 + Math.random() * 3 : 11 + Math.random() * 9;
    return {
      x, y,
      vx: Math.cos(angle + (Math.random() - 0.5) * 0.7) * speed,
      vy: Math.sin(angle + (Math.random() - 0.5) * 0.7) * speed,
      size: 5 + Math.random() * 7,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      color: colors[i % colors.length],
      shape: Math.random() > 0.5 ? 'rect' : 'circle'
    };
  });

  const start = performance.now();
  function frame(now) {
    const t = now - start;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalAlpha = Math.max(0, 1 - t / duration);
    for (const p of parts) {
      p.vy += 0.25; // гравітація
      p.vx *= 0.99; // опір повітря
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      else { ctx.beginPath(); ctx.arc(0, 0, p.size / 3, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    if (t < duration) requestAnimationFrame(frame);
    else canvas.remove();
  }
  requestAnimationFrame(frame);
}

export function flash(color = 'rgba(251,191,36,.55)') {
  const el = document.createElement('div');
  el.className = 'fx-flash';
  el.style.setProperty('--flash', color);
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

export function shake(el) {
  if (!el) return;
  el.classList.remove('fx-shake');
  void el.offsetWidth; // перезапуск CSS-анімації
  el.classList.add('fx-shake');
}

/** Ефекти для дропу залежно від рідкості. */
export function celebrate(tier, color) {
  if (tier === 'rare' || tier === 'contraband') {
    flash('rgba(228,174,57,.6)');
    confetti({ count: 240, colors: ['#fde68a', '#fbbf24', '#e4ae39', '#fff7ed', '#f59e0b'] });
  } else if (tier === 'covert') {
    flash('rgba(235,75,75,.45)');
    confetti({ count: 150, colors: ['#eb4b4b', '#f87171', '#fbbf24', '#fff'] });
  } else if (tier === 'classified') {
    confetti({ count: 70, colors: [color, '#f0abfc', '#fff'], duration: 2200 });
  }
}
