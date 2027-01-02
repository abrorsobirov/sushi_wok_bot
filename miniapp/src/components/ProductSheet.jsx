import { useEffect, useState } from 'react';
import { ingredients, money } from '../api.js';
import { t } from '../i18n.js';
import Icon from './Icon.jsx';
import Options from './Options.jsx';
import Picker from './Picker.jsx';

export default function ProductSheet({ dish, cart, onClose, onAdd }) {
  const [chosen, setChosen] = useState(dish.options[0]);
  const qty = cart[chosen.id] ?? 0;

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
        className="sheet" role="dialog" aria-modal="true" aria-label={dish.name}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="close" aria-label={t('Yopish')} onClick={onClose}><Icon name="close" /></button>
        <div className="sheet-body">
          <img src={dish.imageUrl} alt="" width="640" height="480" />
          <h2>{dish.name}</h2>
          <Options dish={dish} chosen={chosen} cart={cart} onChoose={setChosen} />
          {dish.description && (
            <ul>{ingredients(dish).map((name) => <li key={name}>{name}</li>)}</ul>
          )}
        </div>
        <div className="sheet-action">
          {qty ? (
            <>
              <Picker product={chosen} qty={qty} onAdd={onAdd} />
              <button className="button" onClick={onClose}>{t('Tayyor, {sum}', { sum: money(chosen.newPrice * qty) })}</button>
            </>
          ) : (
            <button className="button wide" onClick={() => onAdd(chosen.id)}>
              {t("Qo'shish, {sum}", { sum: money(chosen.newPrice) })}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
