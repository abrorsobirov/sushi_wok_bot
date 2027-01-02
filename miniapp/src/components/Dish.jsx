import { memo, useRef, useState } from 'react';
import { t } from '../i18n.js';
import { money } from '../api.js';
import { small } from '../pictures.js';
import Options from './Options.jsx';
import Picker from './Picker.jsx';

/** The chosen dish sways a little. */
function nudge(element) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  element.animate(
    { transform: ['none', 'scale(0.96) rotate(-1.2deg)', 'scale(1.02) rotate(0.8deg)', 'none'] },
    { duration: 320, easing: 'ease-out' },
  );
}

/** Redrawn only when its own dish or quantity changes: the menu has more than a hundred. */
export const Dish = memo(function Dish({ dish, cart, onOpen, onAdd }) {
  const [chosen, setChosen] = useState(dish.options[0]);
  const photo = useRef(null);
  return (
    <article className="dish">
      <div className="photo">
        <button type="button" aria-label={t('{name}: batafsil', { name: dish.name })} onClick={() => onOpen(dish)}>
          <img ref={photo} src={small(dish.imageUrl)} alt="" width="640" height="480" loading="lazy" />
        </button>
        <Picker
          product={chosen} qty={cart[chosen.id]}
          onAdd={(id, delta) => {
            nudge(photo.current);
            onAdd(id, delta);
          }}
        />
      </div>
      <h3>{dish.name}</h3>
      {dish.description && <p className="about">{dish.description}</p>}
      <Options dish={dish} chosen={chosen} cart={cart} onChoose={setChosen} />
    </article>
  );
}, (a, b) => a.dish === b.dish && a.onOpen === b.onOpen && a.onAdd === b.onAdd
  && a.dish.options.every(({ id }) => a.cart[id] === b.cart[id]));

/** Drinks are compact rows: a small photo level with the name and price. */
export function DishList({ dishes, cart, onAdd }) {
  return (
    <ul className="list">
      {dishes.flatMap((d) => d.options).map((p) => (
        <li key={p.id}>
          <img src={small(p.imageUrl)} alt="" width="640" height="480" loading="lazy" />
          <div>
            <p>{p.name}{p.size && <span>, {p.size}</span>}</p>
            <b className="pill">{money(p.newPrice)}</b>
          </div>
          <Picker product={p} qty={cart[p.id]} onAdd={onAdd} />
        </li>
      ))}
    </ul>
  );
}

const DRINKS = new Set(['Choylar', 'Limonadlar', 'Kokteyllar', 'Grafinda moxito', 'Gazli ichimlik va sharbat']);
export const isDrinks = (category) => DRINKS.has(category);
