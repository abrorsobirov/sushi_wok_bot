import Icon from './Icon.jsx';
import Price from './Price.jsx';

const NUDGE_MS = 320;

/** The chosen card sways a little. */
function nudge(event) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  event.currentTarget.closest('.card').animate(
    { transform: ['none', 'scale(0.96) rotate(-1.2deg)', 'scale(1.02) rotate(0.8deg)', 'none'] },
    { duration: NUDGE_MS, easing: 'ease-out' },
  );
}

export default function DishCard({ product, qty, onOpen, onAdd }) {
  return (
    <article className="card">
      <button
        className="card-open"
        onClick={(event) => {
          nudge(event);
          // Lets the movement be seen before the dish window covers the card.
          setTimeout(() => onOpen(product), NUDGE_MS / 2);
        }}
      >
        <img src={product.imageUrl} alt="" loading="lazy" />
        <h3>{product.name}</h3>
        <p className="desc">{product.description}</p>
        <Price product={product} />
      </button>
      <button
        className="add"
        aria-label={`${product.name}: savatchaga qo'shish`}
        onClick={(event) => {
          nudge(event);
          onAdd(product.id);
        }}
      >
        {qty ?? <Icon name="plus" />}
      </button>
    </article>
  );
}
