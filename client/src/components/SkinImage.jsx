// =====================================================================
//  КАРТИНКА СКІНА (Студент 1 — Frontend)
//  Справжні зображення зі Steam CDN. Якщо картинка не завантажилась —
//  показуємо силует зброї кольору рідкості.
// =====================================================================
import { useState } from 'react';
import { steamImg } from '../utils.js';

const SILHOUETTE = {
  knife: 'M4 34 L40 22 L58 20 L60 24 L44 28 L20 38 Z M40 26 L44 34 L38 36 Z',
  gloves: 'M18 40 L18 22 Q18 16 23 16 L23 10 Q23 6 27 6 Q31 6 31 10 L31 8 Q31 4 35 4 Q39 4 39 8 L39 10 Q39 6 43 7 Q46 8 46 12 L46 30 Q46 42 34 44 L24 44 Z',
  pistol: 'M10 18 L52 18 L54 24 L30 24 L28 28 L22 44 L12 44 L16 28 L10 26 Z',
  default: 'M2 22 L44 20 L46 16 L60 16 L62 20 L58 24 L40 26 L36 30 L30 30 L28 40 L20 40 L22 30 L12 30 L8 26 L2 26 Z'
};

export default function SkinImage({ skin, size = 256, className = '', alt }) {
  const [failed, setFailed] = useState(false);
  if (!skin) return null;
  if (failed || !skin.image) {
    const d = SILHOUETTE[skin.type] || (skin.type === 'pistol' ? SILHOUETTE.pistol : SILHOUETTE.default);
    return (
      <svg className={`skin-img skin-img--fallback ${className}`} viewBox="0 0 64 48" role="img" aria-label={alt || skin.name}>
        <path d={d} fill="currentColor" />
      </svg>
    );
  }
  return (
    <img
      className={`skin-img ${className}`}
      src={steamImg(skin.image, size)}
      alt={alt || skin.name}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      draggable="false"
      onError={() => setFailed(true)}
    />
  );
}
