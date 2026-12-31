import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import Cart from './pages/Cart.jsx';
import Catalog from './pages/Catalog.jsx';
import Home from './pages/Home.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Profile from './pages/Profile.jsx';
import Icon from './components/Icon.jsx';
import ProductSheet from './components/ProductSheet.jsx';
import { useStored } from './storage.js';
import { tapFeedback } from './telegram.js';

const TABS = [
  ['home', 'home', 'Bosh sahifa'],
  ['catalog', 'search', 'Katalog'],
  ['cart', 'bag', 'Savatcha'],
  ['profile', 'user', 'Profil'],
];
const MAX_QTY = 50;

export default function App() {
  const [onboarded, setOnboarded] = useStored('onboarded', false);
  const [cart, setCart] = useStored('cart', {});
  const [tab, setTab] = useState('home');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [opened, setOpened] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const [me, menu] = await Promise.all([api('/me'), api('/products')]);
      setData({ me, ...menu });
      // Forget cart items that were removed from the menu.
      const ids = new Set(menu.products.map((p) => String(p.id)));
      setCart((old) => Object.fromEntries(Object.entries(old).filter(([id]) => ids.has(id))));
    } catch (e) {
      setError(e.message);
    }
  }, [setCart]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const addToCart = (id, delta = 1) => {
    tapFeedback();
    setCart((old) => {
      const qty = Math.min(MAX_QTY, (old[id] ?? 0) + delta);
      const next = { ...old, [id]: qty };
      if (qty <= 0) delete next[id];
      return next;
    });
  };

  if (!onboarded) return <Onboarding onDone={() => setOnboarded(true)} />;
  if (error) {
    return (
      <div className="center">
        <p>{error}</p>
        <button className="button" onClick={load}>Qayta urinish</button>
      </div>
    );
  }
  if (!data) return <div className="center"><div className="spinner" aria-label="Yuklanmoqda" /></div>;

  const count = Object.values(cart).reduce((sum, qty) => sum + qty, 0);

  return (
    <>
      <main key={tab}>
        {tab === 'home' && (
          <Home
            data={data}
            cart={cart}
            onOpen={setOpened}
            onAdd={addToCart}
            onTab={setTab}
          />
        )}
        {tab === 'catalog' && (
          <Catalog products={data.products} cart={cart} onOpen={setOpened} onAdd={addToCart} />
        )}
        {tab === 'cart' && (
          <Cart
            data={data}
            cart={cart}
            onChange={addToCart}
            onBrowse={() => setTab('catalog')}
            onReload={load}
            onDone={(phone) => {
              setCart({});
              setData((old) => ({ ...old, me: { ...old.me, phone } }));
              setTab('profile');
            }}
          />
        )}
        {tab === 'profile' && (
          <Profile
            data={data}
            onRepeat={(items) => {
              setCart(Object.fromEntries(items.map((i) => [i.id, i.qty])));
              setTab('cart');
            }}
          />
        )}
      </main>
      <nav className="tabs">
        {TABS.map(([id, icon, label]) => (
          <button
            key={id}
            className={tab === id ? 'active' : ''}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setTab(id)}
          >
            <span className="icon">
              <Icon name={icon} />
              {id === 'cart' && count > 0 && <b className="badge">{count}</b>}
            </span>
            {label}
          </button>
        ))}
      </nav>
      {opened && (
        <ProductSheet
          product={opened}
          onClose={() => setOpened(null)}
          onAdd={() => {
            addToCart(opened.id);
            setOpened(null);
          }}
        />
      )}
    </>
  );
}
