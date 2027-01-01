import { useRef, useState } from 'react';
import { price } from '../api.js';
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

export function Dish({ dish, cart, onOpen, onAdd }) {
  const [chosen, setChosen] = useState(dish.options[0]);
  const photo = useRef(null);
  return (
    <article className="dish">
      <div className="photo">
        <button type="button" aria-label={`${dish.name}: batafsil`} onClick={() => onOpen(dish)}>
          <img ref={photo} src={dish.imageUrl} alt="" width="640" height="480" loading="lazy" />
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
      {dish.description && <p className="desc">{dish.description}</p>}
      <Options dish={dish} chosen={chosen} cart={cart} onChoose={setChosen} />
    </article>
  );
}

/** Drinks share one photo, so they are a list beside it. */
export function DishList({ dishes, cart, onAdd }) {
  return (
    <div className="list">
      <img src={dishes[0].imageUrl} alt="" width="640" height="480" loading="lazy" />
      <ul>
        {dishes.flatMap((d) => d.options).map((p) => (
          <li key={p.id}>
            <div>
              <p>{p.name}{p.size && <span>, {p.size}</span>}</p>
              <b className="pill">{price(p.newPrice)}</b>
            </div>
            <Picker product={p} qty={cart[p.id]} onAdd={onAdd} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export const sharePhoto = (dishes) =>
  dishes.length > 1 && dishes.every((d) => d.imageUrl === dishes[0].imageUrl);
