// Картка кейса в каталозі (Студент 1 — Frontend)
import { Link } from 'react-router-dom';
import CaseArt from './CaseArt.jsx';
import { uah } from '../utils.js';

export default function CaseCard({ caseObj, affordable = true }) {
  return (
    <Link to={`/case/${caseObj.id}`} className={`case-card ${affordable ? '' : 'is-expensive'}`} style={{ '--accent': caseObj.accent }}>
      {caseObj.group === 'custom' && <span className="case-card__tag">{caseObj.tag}</span>}
      <CaseArt caseObj={caseObj} />
      <span className="case-card__name">{caseObj.name}</span>
      <span className="case-card__meta">{caseObj.items.length} предметів</span>
      <span className="case-card__price">{uah(caseObj.price, { short: true })}</span>
    </Link>
  );
}
