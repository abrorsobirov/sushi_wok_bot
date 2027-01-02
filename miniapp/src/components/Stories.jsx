import { useEffect, useState } from 'react';
import { money } from '../api.js';
import { t } from '../i18n.js';
import { small } from '../pictures.js';
import Icon from './Icon.jsx';

const STORY_MS = 5000;

export default function Stories({ dishes, onOpen }) {
  const [index, setIndex] = useState(null);
  const story = dishes[index];

  useEffect(() => {
    if (index === null) return;
    const timer = setTimeout(
      () => setIndex(index + 1 < dishes.length ? index + 1 : null),
      STORY_MS,
    );
    return () => clearTimeout(timer);
  }, [index, dishes.length]);

  return (
    <>
      <div className="stories">
        {dishes.map((p, i) => (
          <button key={p.key} onClick={() => setIndex(i)}>
            <span className="ring"><img src={small(p.imageUrl)} alt="" /></span>
            {p.name}
          </button>
        ))}
      </div>
      {story && (
        <div className="story" role="dialog" aria-modal="true" aria-label={story.name}>
          <div className="bars">
            {dishes.map((p, i) => (
              <i key={p.key} className={i < index ? 'done' : i === index ? 'now' : ''} />
            ))}
          </div>
          <button className="close" aria-label={t('Yopish')} onClick={() => setIndex(null)}><Icon name="close" /></button>
          <button
            className="story-side left" aria-label={t('Oldingi')}
            onClick={() => setIndex(Math.max(0, index - 1))}
          />
          <button
            className="story-side right" aria-label={t('Keyingi')}
            onClick={() => setIndex(index + 1 < dishes.length ? index + 1 : null)}
          />
          <img src={story.imageUrl} alt="" />
          <h2>{story.name}</h2>
          <p>{money(story.newPrice)}</p>
          <button
            className="button wide"
            onClick={() => {
              setIndex(null);
              onOpen(story);
            }}
          >
            {t('Batafsil')}
          </button>
        </div>
      )}
    </>
  );
}
