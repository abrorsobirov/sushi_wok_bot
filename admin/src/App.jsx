import { useEffect, useState } from 'react';
import { api } from './api.js';
import Login from './Login.jsx';
import Orders from './Orders.jsx';
import Products from './Products.jsx';

export default function App() {
  const [page, setPage] = useState('orders');
  const [signedIn, setSignedIn] = useState(true);

  useEffect(() => {
    const onSignedOut = () => setSignedIn(false);
    window.addEventListener('signed-out', onSignedOut);
    return () => window.removeEventListener('signed-out', onSignedOut);
  }, []);

  if (!signedIn) return <Login onDone={() => setSignedIn(true)} />;

  return (
    <>
      <nav>
        <img src="/images/logo.svg" alt="Sushi Wok" />
        <button className={page === 'orders' ? 'on' : ''} onClick={() => setPage('orders')}>Buyurtmalar</button>
        <button className={page === 'products' ? 'on' : ''} onClick={() => setPage('products')}>Mahsulotlar</button>
        <button className="logout" onClick={() => api('/logout', 'POST').then(() => setSignedIn(false), () => {})}>
          Chiqish
        </button>
      </nav>
      <main>{page === 'orders' ? <Orders /> : <Products />}</main>
    </>
  );
}
