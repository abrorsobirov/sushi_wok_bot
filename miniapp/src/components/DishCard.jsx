import Icon from './Icon.jsx';
import Price from './Price.jsx';

export default function DishCard({ product, qty, onOpen, onAdd }) {
  return (
    <article className="card">
      <button className="card-open" onClick={() => onOpen(product)}>
        <img src={product.imageUrl} alt="" loading="lazy" />
        <h3>{product.name}</h3>
        <p className="desc">{product.description}</p>
        <Price product={product} />
      </button>
      <button
        className="add"
        aria-label={`${product.name}: savatchaga qo'shish`}
        onClick={() => onAdd(product.id)}
      >
        {qty ?? <Icon name="plus" />}
      </button>
    </article>
  );
}
