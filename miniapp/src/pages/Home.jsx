import { TrackerBar } from '../components/Tracker.jsx';
import { toSections } from '../api.js';
import Brand from '../components/Brand.jsx';
import { Dish } from '../components/Dish.jsx';
import Icon from '../components/Icon.jsx';
import Stories from '../components/Stories.jsx';

const STEPS = [
  ['Tanlang', 'Yoqqan taom yonidagi plusni bosing.'],
  ['Buyurtma bering', 'Telefon va manzilingizni yozib, tasdiqlang.'],
  ['Rohatlaning', "Kuryer bog'lanadi va taomni olib keladi."],
];

export default function Home({ me, order, dishes, cart, onOpen, onAdd, onTab }) {
  const sections = toSections(dishes);
  const [first, favourites] = sections[0] ?? ['', []];
  const stories = sections[1]?.[1] ?? favourites;

  return (
    <div className="home">
      <header className="hero">
        {order && <TrackerBar order={order} onClick={() => onTab('profile')} />}
        <Brand />
        {favourites[0] && <img src={favourites[0].imageUrl} alt="" width="640" height="480" />}
        <h1>Sushi <span>san'ati</span></h1>
        <p>{me.name}, xush kelibsiz! Tanlang, biz tayyorlab, eshigingizgacha olib boramiz.</p>
        <button className="button wide" onClick={() => onTab('catalog')}>
          Menyuni ko'rish <Icon name="arrow" />
        </button>
      </header>

      <Stories dishes={stories} onOpen={onOpen} />

      <section>
        <h2>Bo'limlar</h2>
        <div className="tiles">
          {sections.map(([name, [dish]]) => (
            <button key={name} onClick={() => onTab('catalog', name)}>
              <img src={dish.imageUrl} alt="" width="640" height="480" loading="lazy" />
              {name}
            </button>
          ))}
        </div>
      </section>

      {favourites.length > 0 && (
        <section>
          <h2>{first}</h2>
          <div className="rail">
            {favourites.map((d) => <Dish key={d.key} dish={d} cart={cart} onOpen={onOpen} onAdd={onAdd} />)}
          </div>
        </section>
      )}

      <section className="how">
        <h2>Bu qanday ishlaydi?</h2>
        <ol className="steps">
          {STEPS.map(([title, text]) => <li key={title}><b>{title}.</b> {text}</li>)}
        </ol>
      </section>
    </div>
  );
}
