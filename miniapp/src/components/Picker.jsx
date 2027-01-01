import Icon from './Icon.jsx';

/** A plus that turns into − qty + once something is chosen. */
export default function Picker({ product, qty = 0, onAdd }) {
  const label = [product.name, product.size].filter(Boolean).join(', ');
  if (!qty) {
    return (
      <button type="button" className="plus" aria-label={`${label}: qo'shish`} onClick={() => onAdd(product.id)}>
        <Icon name="plus" />
      </button>
    );
  }
  return (
    <div className="stepper">
      <button type="button" aria-label={`${label}: kamaytirish`} onClick={() => onAdd(product.id, -1)}>
        <Icon name="minus" />
      </button>
      <b aria-live="polite">{qty}</b>
      <button type="button" aria-label={`${label}: ko'paytirish`} onClick={() => onAdd(product.id)}>
        <Icon name="plus" />
      </button>
    </div>
  );
}
