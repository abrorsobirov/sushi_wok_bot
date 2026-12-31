import DishCard from '../components/DishCard.jsx';
import Stories from '../components/Stories.jsx';

export default function Home({ data, cart, onOrder, onOpen, onAdd }) {
  const { me, products, upsellId } = data;
  const dishes = products.filter((p) => p.id !== upsellId);
  return (
    <>
      <div className="dark">
        <Stories products={dishes} onOpen={onOpen} />
        <header>
          <p>Xush kelibsiz</p>
          <h1>Salom, <em>{me.name}</em></h1>
        </header>
        <section className="hero">
          <h2>Yangi buyurtma berish</h2>
          <p>Sushi va wok, eshigingizgacha.</p>
          <button className="button wide" onClick={onOrder}>Menyuni ochish</button>
        </section>
      </div>
      <h2 className="section">Menyudan</h2>
      <div className="grid">
        {dishes.slice(0, 4).map((p) => (
          <DishCard key={p.id} product={p} qty={cart[p.id]} onOpen={onOpen} onAdd={onAdd} />
        ))}
      </div>
    </>
  );
}
