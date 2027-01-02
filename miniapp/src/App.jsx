import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, money, sectionId, setCurrency, toDishes } from './api.js';
import Cart from './pages/Cart.jsx';
import Catalog from './pages/Catalog.jsx';
import Home from './pages/Home.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Profile from './pages/Profile.jsx';
import Icon from './components/Icon.jsx';
import ProductSheet from './components/ProductSheet.jsx';
import { isFresh, useOrders } from './orders.js';
import { currentLanguage, localize, setLanguage, t } from './i18n.js';
import { useStored } from './storage.js';
import { fetchPictures } from './pictures.js';
import { tapFeedback } from './telegram.js';

const tabs = () => [
  ['home', 'home', t('Bosh sahifa')],
  ['catalog', 'search', t('Menyu')],
  ['cart', 'bag', t('Savatcha')],
  ['profile', 'user', t('Profil')],
];
const MAX_QTY = 50;

export default function App() {
  const [language, storeLanguage] = useStored('language', 'ru');
  if (language !== currentLanguage()) setLanguage(language);
  const [currency, storeCurrency] = useStored('currency', 'uzs');
  const chosen = useRef(false);
  const [onboarded, setOnboarded] = useStored('onboarded', false);
  const [cart, setCart] = useStored('cart', {});
  const [tab, setTab] = useState('home');
  const [section, setSection] = useState(null);
  const [loaded, setData] = useState(null);
  const [error, setError] = useState('');
  const [opened, setOpened] = useState(null);
  const history = useOrders(loaded !== null);

  const closeSheet = useCallback(() => setOpened(null), []);

  const load = useCallback(async () => {
    setError('');
    try {
      const [me, menu] = await Promise.all([api('/me'), api('/products')]);
      setData({ me, ...menu });
      // The bot can change the language too, so what the server knows wins over this phone.
      if (!chosen.current) storeLanguage(me.language);
      // Forget cart items that were removed from the menu.
      const ids = new Set(menu.products.map((p) => String(p.id)));
      setCart((old) => Object.fromEntries(Object.entries(old).filter(([id]) => ids.has(id))));
    } catch (e) {
      setError(e.message);
    }
  }, [setCart, storeLanguage]);

  setCurrency(currency, loaded?.dollar ?? null);
  const data = useMemo(
    () => loaded && { ...loaded, products: loaded.products.map(localize) },
    // localize() reads the language, and every price the currency.
    [loaded, language, currency],
  );
  const dishes = useMemo(() => toDishes(data?.products ?? []), [data]);

  const changeLanguage = (next) => {
    chosen.current = true;
    storeLanguage(next);
    // The bot writes in this language from now on. The app itself has already changed.
    api('/me/language', { language: next }).catch(() => {});
  };

  const openTab = (next, category = null) => {
    setTab(next);
    setSection(category);
  };

  useEffect(() => {
    const target = section && document.getElementById(sectionId(section));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [tab, section]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!loaded) return undefined;
    // What is on the screen comes first.
    const timer = setTimeout(() => fetchPictures(loaded.products.map((p) => p.imageUrl)), 1500);
    return () => clearTimeout(timer);
  }, [loaded === null]);

  const addToCart = useCallback((id, delta = 1) => {
    tapFeedback();
    setCart((old) => {
      const qty = Math.min(MAX_QTY, (old[id] ?? 0) + delta);
      const next = { ...old, [id]: qty };
      if (qty <= 0) delete next[id];
      return next;
    });
  }, [setCart]);

  if (!onboarded) return <Onboarding onDone={() => setOnboarded(true)} onLanguage={changeLanguage} />;
  if (error) {
    return (
      <div className="center">
        <p>{error}</p>
        <button className="button" onClick={load}>{t('Qayta urinish')}</button>
      </div>
    );
  }
  if (!data) return <div className="center"><div className="spinner" aria-label={t('Yuklanmoqda')} /></div>;

  const count = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  const sum = data.products.reduce((all, p) => all + p.newPrice * (cart[p.id] ?? 0), 0);
  const choosing = count > 0 && (tab === 'home' || tab === 'catalog');

  return (
    <>
      <main key={tab} className={choosing ? 'choosing' : ''}>
        {tab === 'home' && (
          <Home
            me={data.me}
            order={history.orders?.find(isFresh)}
            dishes={dishes}
            cart={cart}
            onOpen={setOpened}
            onAdd={addToCart}
            onTab={openTab}
            onLanguage={changeLanguage}
          />
        )}
        {tab === 'catalog' && (
          <Catalog dishes={dishes} cart={cart} onCurrency={storeCurrency} onOpen={setOpened} onAdd={addToCart} />
        )}
        {tab === 'cart' && (
          <Cart
            data={data}
            cart={cart}
            onChange={addToCart}
            onBrowse={() => openTab('catalog')}
            onCurrency={storeCurrency}
            onReload={load}
            onDone={(phone) => {
              setCart({});
              setData((old) => ({ ...old, me: { ...old.me, phone } }));
              history.load();
              setTab('profile');
            }}
          />
        )}
        {tab === 'profile' && (
          <Profile
            data={data}
            history={history}
            onLanguage={changeLanguage}
            onRepeat={(items) => {
              setCart(Object.fromEntries(items.map((i) => [i.id, i.qty])));
              setTab('cart');
            }}
          />
        )}
      </main>
      {choosing && (
        <button className="order-bar" onClick={() => setTab('cart')}>
          <span>{t('{n} ta', { n: count })} · <b>{money(sum)}</b></span>
          <span>{t('Buyurtma berish')} <Icon name="arrow" /></span>
        </button>
      )}
      <nav className="tabs">
        {tabs().map(([id, icon, label]) => (
          <button
            key={id}
            className={tab === id ? 'active' : ''}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => openTab(id)}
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
          dish={opened}
          cart={cart}
          onClose={closeSheet}
          onAdd={addToCart}
        />
      )}
    </>
  );
}
