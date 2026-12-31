import { useEffect } from 'react';
import { ingredients, money } from '../api.js';

export default function ProductSheet({ product, onClose, onAdd }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div className="overlay" onClick={onClose}>
      <section
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="close" aria-label="Yopish" onClick={onClose}>✕</button>
        <div className="sheet-body">
          <img src={product.imageUrl} alt="" />
          <h2>{product.name}</h2>
          <h3>Tarkibi</h3>
          <ul>{ingredients(product).map((name) => <li key={name}>{name}</li>)}</ul>
        </div>
        <div className="sheet-action">
          <button className="button wide" onClick={onAdd}>
            Savatchaga qo'shish — {money(product.newPrice)}
          </button>
        </div>
      </section>
    </div>
  );
}
