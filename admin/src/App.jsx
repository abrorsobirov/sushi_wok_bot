import { useEffect, useState } from 'react';
import { api } from './api.js';
import Cashiers from './Cashiers.jsx';
import Login from './Login.jsx';
import Orders from './Orders.jsx';
import Products from './Products.jsx';

export default function App() {
  const [page, setPage] = useState('orders');
  const [role, setRole] = useState(null); // null until known, '' when signed out
  const [error, setError] = useState('');

  useEffect(() => {
    const onSignedOut = () => setRole('');
    api('/me').then((me) => setRole(me.role), (e) => setError(e.message));
    window.addEventListener('signed-out', onSignedOut);
    return () => window.removeEventListener('signed-out', onSignedOut);
  }, []);

  if (role === '') {
    return (
      <Login
        onDone={(signedInAs) => {
          setPage('orders');
          setRole(signedInAs);
        }}
      />
    );
  }
  if (!role) return error && <p className="error" role="alert">{error}</p>;
  const isAdmin = role === 'admin';

  return (
    <>
      <nav>
        <img src="/images/logo.svg" alt="Sushi Wok" />
        <button className={page === 'orders' ? 'on' : ''} onClick={() => setPage('orders')}>Buyurtmalar</button>
        {isAdmin && (
          <>
            <button className={page === 'products' ? 'on' : ''} onClick={() => setPage('products')}>Mahsulotlar</button>
            <button className={page === 'cashiers' ? 'on' : ''} onClick={() => setPage('cashiers')}>Kassirlar</button>
          </>
        )}
        <span className="role">Siz: {isAdmin ? 'admin' : 'kassir'}</span>
        <button className="logout" onClick={() => api('/logout', 'POST').then(() => setRole(''), () => {})}>
          Chiqish
        </button>
      </nav>
      <main>
        {page === 'orders' && <Orders isAdmin={isAdmin} />}
        {page === 'products' && <Products />}
        {page === 'cashiers' && <Cashiers />}
      </main>
    </>
  );
}
