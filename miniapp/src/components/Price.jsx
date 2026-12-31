import { money } from '../api.js';

export default function Price({ product }) {
  const discounted = product.oldPrice > product.newPrice;
  return (
    <p className="price">
      {discounted && <s>{money(product.oldPrice)}</s>}
      <strong className={discounted ? 'sale' : ''}>{money(product.newPrice)}</strong>
    </p>
  );
}
