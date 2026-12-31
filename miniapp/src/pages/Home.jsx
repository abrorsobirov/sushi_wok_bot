import Stories from '../components/Stories.jsx';

export default function Home({ data, onOrder, onOpen }) {
  const { me, products, upsellId } = data;
  const dishes = products.filter((p) => p.id !== upsellId);
  return (
    <>
      <Stories products={dishes} onOpen={onOpen} />
      <header>
        <h1>Salom, {me.name}!</h1>
        <p>Xush kelibsiz. Bugun nima yeymiz?</p>
      </header>
      <section className="hero">
        {dishes[0] && <img src={dishes[0].imageUrl} alt="" />}
        <h2>Yangi buyurtma berish</h2>
        <p>Sushi va wok, eshigingizgacha.</p>
        <button className="button wide" onClick={onOrder}>Menyuni ochish</button>
      </section>
    </>
  );
}
