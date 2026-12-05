// =====================================================================
//  КАРТКА ПРЕДМЕТА (Студент 1 — Frontend)
//  Універсальна картка скіна: інвентар, вміст кейса, апгрейд, контракти.
// =====================================================================
import SkinImage from './SkinImage.jsx';
import { uah } from '../utils.js';

export default function ItemCard({
  skin, color, price, priceText, wear, float, stattrak, chance, badge,
  selected = false, disabled = false, onClick, children, compact = false, className = ''
}) {
  if (!skin) return null;
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className={`item-card ${compact ? 'item-card--compact' : ''} ${selected ? 'is-selected' : ''} ${disabled ? 'is-disabled' : ''} ${className}`}
      style={{ '--c': color }}
      onClick={disabled ? undefined : onClick}
      disabled={onClick ? disabled : undefined}
      title={skin.name}
    >
      <div className="item-card__top">
        <span className="item-card__tags">
          {stattrak && <span className="tag tag--st">ST™</span>}
          {wear && <span className="tag">{wear}</span>}
          {badge && <span className="tag tag--accent">{badge}</span>}
        </span>
        {chance !== undefined && <span className="item-card__chance">{formatChance(chance)}</span>}
      </div>
      <div className="item-card__art">
        <SkinImage skin={skin} size={compact ? 192 : 256} />
      </div>
      <div className="item-card__body">
        <span className="item-card__weapon">{skin.type === 'knife' || skin.type === 'gloves' ? '★ ' : ''}{skin.weapon}</span>
        <span className="item-card__name">{skin.finish}</span>
        {float !== undefined && float !== null && <span className="item-card__float">float {float.toFixed(4)}</span>}
        <span className="item-card__price">{priceText || uah(price)}</span>
      </div>
      {children}
    </Tag>
  );
}

export function formatChance(c) {
  if (c >= 10) return `${c.toFixed(1)}%`;
  if (c >= 1) return `${c.toFixed(2)}%`;
  if (c >= 0.01) return `${c.toFixed(3)}%`;
  return `${c.toFixed(4)}%`;
}
