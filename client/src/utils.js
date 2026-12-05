// =====================================================================
//  ДОПОМІЖНІ ФУНКЦІЇ (Студент 1 — Frontend)
//  Форматування грошей, чисел, відмінювання слів, картинки Steam.
// =====================================================================
const money2 = new Intl.NumberFormat('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money0 = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 });

/** Копійки → «1 234,56 ₴». Для великих сум без копійок. */
export function uah(kop, { short = false } = {}) {
  const v = (kop || 0) / 100;
  if (short && Math.abs(v) >= 1000) return `${money0.format(v)} ₴`;
  return `${money2.format(v)} ₴`;
}

export const num = n => money0.format(n || 0);

/** Відмінювання: plural(5, ['кейс','кейси','кейсів']) → «кейсів». */
export function plural(n, [one, few, many]) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

/** Картинка зі Steam CDN потрібного розміру. */
export function steamImg(url, size = 256) {
  if (!url) return '';
  if (!url.includes('/economy/image/')) return url;
  return `${url}/${size}fx${size}f`;
}

export const WEAR_SHORT = { FN: 'FN', MW: 'MW', FT: 'FT', WW: 'WW', BS: 'BS' };

export const TYPE_NAMES = {
  rifle: 'Гвинтівки', pistol: 'Пістолети', smg: 'Пістолети-кулемети', heavy: 'Важка зброя', knife: 'Ножі', gloves: 'Рукавиці'
};

export function timeLeft(ms) {
  if (ms <= 0) return '00:00:00';
  const s = Math.floor(ms / 1000);
  const p = x => String(x).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
