import { useEffect, useRef, useState } from 'react';
import { sectionId, toSections } from '../api.js';
import { t } from '../i18n.js';
import CurrencySwitch from '../components/CurrencySwitch.jsx';
import { Dish, DishList, isDrinks } from '../components/Dish.jsx';

const plain = (text) => text.toLowerCase().replace(/['‘’ʻʼ`]/g, '').replace(/ё/g, 'е');

// Dishes with several sizes make tall cards: together in a row they leave no empty cards beside them.
const tallFirst = (items) => [...items].sort((a, b) => (b.options.length > 1) - (a.options.length > 1));

export default function Catalog({ dishes, cart, onOpen, onAdd, onCurrency }) {
  const [query, setQuery] = useState('');
  const [current, setCurrent] = useState(null);
  const chips = useRef(null);

  const wanted = plain(query.trim());
  const found = wanted
    ? dishes.filter((d) => plain(d.words).includes(wanted))
    : dishes;
  const sections = toSections(found);
  const names = sections.map(([name]) => name).join('|');

  // Marks the section that is being read.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const shown = entries.find((e) => e.isIntersecting);
        if (shown) setCurrent(shown.target.id);
      },
      { rootMargin: '-25% 0px -74% 0px' },
    );
    document.querySelectorAll('.section').forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [names]);

  useEffect(() => {
    const chip = chips.current.querySelector('.on');
    if (chip) chips.current.scrollTo({ left: chip.offsetLeft - 16, behavior: 'smooth' });
  }, [current]);

  return (
    <div className="catalog">
      <div className="title">
        <h1>{t('Menyu')}</h1>
        <CurrencySwitch onChange={onCurrency} />
      </div>
      <input
        type="search" className="search" placeholder={t('Taom yoki masalliq qidirish')} aria-label={t('Qidirish')}
        value={query} onChange={(e) => setQuery(e.target.value)}
      />
      <div className="chips" ref={chips}>
        {sections.map(([name]) => (
          <button
            key={name} className={sectionId(name) === current ? 'on' : ''}
            onClick={() => document.getElementById(sectionId(name)).scrollIntoView()}
          >
            {t(name)}
          </button>
        ))}
      </div>
      {!sections.length && (
        <p className="empty">{wanted ? t("Bunday taom topilmadi. Boshqa so'z yozib ko'ring.") : t("Menyu hozircha bo'sh.")}</p>
      )}
      {sections.map(([name, items]) => (
        <section className="section" key={name} id={sectionId(name)}>
          <h2>{t(name)}</h2>
          {isDrinks(name) ? (
            <DishList dishes={items} cart={cart} onAdd={onAdd} />
          ) : (
            <div className="grid">
              {tallFirst(items).map((d) => <Dish key={d.key} dish={d} cart={cart} onOpen={onOpen} onAdd={onAdd} />)}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
