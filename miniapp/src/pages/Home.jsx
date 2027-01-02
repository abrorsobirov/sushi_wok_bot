import { TrackerBar } from '../components/Tracker.jsx';
import { t } from '../i18n.js';
import { toSections } from '../api.js';
import { small } from '../pictures.js';
import Brand from '../components/Brand.jsx';
import { Dish } from '../components/Dish.jsx';
import LanguageSwitch from '../components/LanguageSwitch.jsx';
import Icon from '../components/Icon.jsx';
import Stories from '../components/Stories.jsx';

const steps = () => [
  [t('Tanlang'), t('Yoqqan taom yonidagi plusni bosing.')],
  [t('Buyurtma bering'), t('Telefon va manzilingizni yozib, tasdiqlang.')],
  [t('Rohatlaning'), t("Kuryer bog'lanadi va taomni olib keladi.")],
];

export default function Home({ me, order, dishes, cart, onOpen, onAdd, onTab, onLanguage }) {
  const sections = toSections(dishes);
  const [first, favourites] = sections[0] ?? ['', []];
  const stories = sections[1]?.[1] ?? favourites;

  return (
    <div className="home">
      <header className="hero">
        {order && <TrackerBar order={order} onClick={() => onTab('profile')} />}
        <div className="hero-top">
          <Brand />
          <LanguageSwitch onChange={onLanguage} />
        </div>
        {favourites[0] && <img src={favourites[0].imageUrl} alt="" width="640" height="480" />}
        <h1>{t('Sushi')} <span>{t("san'ati")}</span></h1>
        <p>{t('{name}, xush kelibsiz! Tanlang, biz tayyorlab, eshigingizgacha olib boramiz.', { name: me.name })}</p>
        <button className="button wide" onClick={() => onTab('catalog')}>
          {t("Menyuni ko'rish")} <Icon name="arrow" />
        </button>
      </header>

      <Stories dishes={stories} onOpen={onOpen} />

      <section>
        <h2>{t("Bo'limlar")}</h2>
        <div className="tiles">
          {sections.map(([name, [dish]]) => (
            <button key={name} onClick={() => onTab('catalog', name)}>
              <img src={small(dish.imageUrl)} alt="" width="640" height="480" loading="lazy" />
              {t(name)}
            </button>
          ))}
        </div>
      </section>

      {favourites.length > 0 && (
        <section>
          <h2>{t(first)}</h2>
          <div className="rail">
            {favourites.map((d) => <Dish key={d.key} dish={d} cart={cart} onOpen={onOpen} onAdd={onAdd} />)}
          </div>
        </section>
      )}

      <section className="how">
        <h2>{t('Bu qanday ishlaydi?')}</h2>
        <ol className="steps">
          {steps().map(([title, text]) => <li key={title}><b>{title}.</b> {text}</li>)}
        </ol>
      </section>
    </div>
  );
}
