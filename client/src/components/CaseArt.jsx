// =====================================================================
//  ОБКЛАДИНКА КЕЙСА (Студент 1 — Frontend)
//  • Офіційний кейс — справжня картинка зі Steam.
//  • Авторський кейс — картинка з /public/cases/<id>.png (можна
//    згенерувати в Nano Banana). Якщо її немає — збираємо обкладинку
//    з трьох найдорожчих скінів кейса на фоні кольору кейса.
// =====================================================================
import { useState } from 'react';
import { useApp } from '../store.jsx';
import SkinImage from './SkinImage.jsx';
import { steamImg } from '../utils.js';

export default function CaseArt({ caseObj, big = false }) {
  const { catalog } = useApp();
  const [coverFailed, setCoverFailed] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  if (caseObj.image && !imgFailed) {
    return (
      <div className={`case-art ${big ? 'case-art--big' : ''}`} style={{ '--accent': caseObj.accent }}>
        <img src={steamImg(caseObj.image, big ? 512 : 360)} alt={caseObj.name} loading="lazy" referrerPolicy="no-referrer" onError={() => setImgFailed(true)} />
      </div>
    );
  }
  if (caseObj.cover && !coverFailed) {
    return (
      <div className={`case-art case-art--cover ${big ? 'case-art--big' : ''}`} style={{ '--accent': caseObj.accent }}>
        <img src={caseObj.cover} alt={caseObj.name} loading="lazy" onError={() => setCoverFailed(true)} />
      </div>
    );
  }
  // Запасний варіант: «віяло» з трьох найцінніших предметів.
  const top = [...caseObj.items].slice(-3).map(i => catalog.skins[i.skinId]);
  return (
    <div className={`case-art case-art--composite ${big ? 'case-art--big' : ''}`} style={{ '--accent': caseObj.accent }}>
      <div className="case-art__crate">
        <span className="case-art__lid" />
        <span className="case-art__tag">{caseObj.tag || 'CS2'}</span>
      </div>
      {top.map((s, i) => (
        <SkinImage key={s.id} skin={s} size={big ? 360 : 256} className={`case-art__skin case-art__skin--${i}`} />
      ))}
    </div>
  );
}
