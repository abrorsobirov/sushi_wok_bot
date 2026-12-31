import { useState } from 'react';
import DishCard from '../components/DishCard.jsx';

export default function Catalog({ products, cart, onOpen, onAdd }) {
  const [category, setCategory] = useState(null);
  const categories = [...new Set(products.map((p) => p.category))];
  const shown = category ? products.filter((p) => p.category === category) : products;

  return (
    <div className="catalog">
      <h1>Katalog</h1>
      <div className="chips">
        {[null, ...categories].map((name) => (
          <button
            key={name ?? 'all'}
            className={name === category ? 'on' : ''}
            aria-pressed={name === category}
            onClick={() => setCategory(name)}
          >
            {name ?? 'Hammasi'}
          </button>
        ))}
      </div>
      {!shown.length && <p className="empty">Menyu hozircha bo'sh.</p>}
      <div className="grid">
        {shown.map((p) => (
          <DishCard key={p.id} product={p} qty={cart[p.id]} onOpen={onOpen} onAdd={onAdd} />
        ))}
      </div>
    </div>
  );
}
