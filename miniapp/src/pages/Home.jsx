import Brand from '../components/Brand.jsx';
import DishCard from '../components/DishCard.jsx';
import Heading from '../components/Heading.jsx';
import Icon from '../components/Icon.jsx';
import Stories from '../components/Stories.jsx';

const FEATURES = [
  ['leaf', 'Yangi masalliq', 'Har bir taom uchun'],
  ['bowl', 'Sushi va wok', 'Bitta menyuda'],
  ['clock', 'Tezkor yetkazish', 'Eshigingizgacha'],
  ['tap', 'Oson buyurtma', 'Telegramning o\'zida'],
];
const STEPS = [
  ['Tanlang', 'Katalogdan yoqqan taomni savatchaga qo\'shing.'],
  ['Buyurtma bering', 'Telefon va manzilingizni yozib, tasdiqlang.'],
  ['Rohatlaning', 'Kuryer bog\'lanadi va taomni olib keladi.'],
];

export default function Home({ data, cart, onOpen, onAdd, onTab }) {
  const { me, products, upsellId } = data;
  const dishes = products.filter((p) => p.id !== upsellId);
  const openMenu = () => onTab('catalog');

  return (
    <div className="home">
      <div className="topbar">
        <Brand />
        <button className="button small" onClick={() => onTab('cart')}>
          Savatcha <Icon name="bag" />
        </button>
      </div>
      <Stories products={dishes} onOpen={onOpen} />

      <section className="hero">
        <p className="eyebrow">Xush kelibsiz, {me.name}</p>
        <h1>Sushi <em>san'ati</em></h1>
        <p className="lead">Yapon oshxonasining sara taomlari, mehr bilan tayyorlanib, eshigingizgacha yetkaziladi.</p>
        <div className="actions">
          <button className="button" onClick={openMenu}>Yangi buyurtma berish <Icon name="bag" /></button>
          <button className="button outline" onClick={openMenu}>Menyu <Icon name="arrow" /></button>
        </div>
      </section>
      <ul className="features">
        {FEATURES.map(([icon, title, text]) => (
          <li key={title}>
            <Icon name={icon} />
            <p><b>{title}</b><span>{text}</span></p>
          </li>
        ))}
      </ul>

      <section className="light">
        <Heading eyebrow="Menyudan">Bizning taomlar</Heading>
        <div className="grid">
          {dishes.slice(0, 6).map((p) => (
            <DishCard key={p.id} product={p} qty={cart[p.id]} onOpen={onOpen} onAdd={onAdd} />
          ))}
        </div>
        <button className="button black" onClick={openMenu}>To'liq menyu <Icon name="arrow" /></button>
      </section>

      <img className="about-photo" src="/images/about.jpg" alt="" loading="lazy" />
      <section className="about">
        <span className="kanji" aria-hidden="true">寿</span>
        <p className="eyebrow">Biz haqimizda</p>
        <h2>An'ana va mahorat uyg'unligi</h2>
        <p className="lead">An'anaviy usullarni zamonaviy ta'm bilan birlashtiramiz. Har bir taom alohida e'tibor bilan tayyorlanadi.</p>
        <div className="stats">
          <p><b>{dishes.length}</b><span>xil taom</span></p>
          <p><b>10,000+</b><span>mijoz biz bilan</span></p>
        </div>
        <button className="button" onClick={openMenu}>Taomlarni ko'rish <Icon name="arrow" /></button>
      </section>

      <section className="light">
        <Heading eyebrow="Uch qadam">Bu qanday ishlaydi?</Heading>
        <ol className="steps">
          {STEPS.map(([title, text], i) => (
            <li key={title}><b>{i + 1}</b><div><h3>{title}</h3><p>{text}</p></div></li>
          ))}
        </ol>
      </section>

      <footer>
        <Brand />
        <nav aria-label="Sahifalar">
          <button onClick={openMenu}>Katalog</button>
          <button onClick={() => onTab('cart')}>Savatcha</button>
          <button onClick={() => onTab('profile')}>Buyurtmalarim</button>
        </nav>
      </footer>
    </div>
  );
}
