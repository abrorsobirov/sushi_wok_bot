import { useState } from 'react';
import Price from '../components/Price.jsx';

export default function Catalog({ products, cart, onOpen, onAdd }) {
  const [category, setCategory] = useState(null);
  const categories = [...new Set(products.map((p) => p.category))];
  const shown = category ? products.filter((p) => p.category === category) : products;

  return (
    <>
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
          <article key={p.id} className="card">
            <button className="card-open" onClick={() => onOpen(p)}>
              <img src={p.imageUrl} alt="" loading="lazy" />
              <h2>{p.name}</h2>
              <Price product={p} />
            </button>
            <button className="add" aria-label={`${p.name}: savatchaga qo'shish`} onClick={() => onAdd(p.id)}>
              {cart[p.id] ?? '➕'}
            </button>
          </article>
        ))}
      </div>
    </>
  );
}
