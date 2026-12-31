import { useEffect, useState } from 'react';
import Price from './Price.jsx';

const STORY_MS = 5000;

export default function Stories({ products, onOpen }) {
  const [index, setIndex] = useState(null);
  const story = products[index];

  useEffect(() => {
    if (index === null) return;
    const timer = setTimeout(
      () => setIndex(index + 1 < products.length ? index + 1 : null),
      STORY_MS,
    );
    return () => clearTimeout(timer);
  }, [index, products.length]);

  return (
    <>
      <div className="stories">
        {products.map((p, i) => (
          <button key={p.id} onClick={() => setIndex(i)}>
            <span className="ring"><img src={p.imageUrl} alt="" /></span>
            {p.name}
          </button>
        ))}
      </div>
      {story && (
        <div className="story" role="dialog" aria-modal="true" aria-label={story.name}>
          <div className="bars">
            {products.map((p, i) => (
              <i key={p.id} className={i < index ? 'done' : i === index ? 'now' : ''} />
            ))}
          </div>
          <button className="close" aria-label="Yopish" onClick={() => setIndex(null)}>✕</button>
          <button
            className="story-side left" aria-label="Oldingi"
            onClick={() => setIndex(Math.max(0, index - 1))}
          />
          <button
            className="story-side right" aria-label="Keyingi"
            onClick={() => setIndex(index + 1 < products.length ? index + 1 : null)}
          />
          <img src={story.imageUrl} alt="" />
          <h2>{story.name}</h2>
          <Price product={story} />
          <button
            className="button wide"
            onClick={() => {
              setIndex(null);
              onOpen(story);
            }}
          >
            Batafsil
          </button>
        </div>
      )}
    </>
  );
}
