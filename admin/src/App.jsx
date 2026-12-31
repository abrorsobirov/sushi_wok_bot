import { useState } from 'react';
import Orders from './Orders.jsx';
import Products from './Products.jsx';

export default function App() {
  const [page, setPage] = useState('orders');
  return (
    <>
      <nav>
        <img src="/images/logo.svg" alt="Sushi Wok" />
        <button className={page === 'orders' ? 'on' : ''} onClick={() => setPage('orders')}>Buyurtmalar</button>
        <button className={page === 'products' ? 'on' : ''} onClick={() => setPage('products')}>Mahsulotlar</button>
      </nav>
      <main>{page === 'orders' ? <Orders /> : <Products />}</main>
    </>
  );
}
