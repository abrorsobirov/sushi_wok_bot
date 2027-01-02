import { t } from '../i18n.js';
import { price } from '../api.js';

/** The price, or one price per size to choose from. */
export default function Options({ dish, chosen, cart, onChoose }) {
  if (dish.options.length === 1) {
    const { newPrice, oldPrice, size } = dish.options[0];
    return (
      <p className="price">
        <b className="pill">{price(newPrice)}</b>
        {size && <span>{size}</span>}
        {oldPrice > newPrice && <s>{price(oldPrice)}</s>}
      </p>
    );
  }
  return (
    <div className="options" role="group" aria-label={t("{name}: o'lchami", { name: dish.name })}>
      {dish.options.map((p) => (
        <button
          type="button" key={p.id} aria-pressed={p.id === chosen.id}
          className={`pill ${p.id === chosen.id ? 'on' : ''}`} onClick={() => onChoose(p)}
        >
          <span>{p.size}{p !== chosen && cart[p.id] > 0 && ` × ${cart[p.id]}`}</span>
          <b>{price(p.newPrice)}</b>
        </button>
      ))}
    </div>
  );
}
