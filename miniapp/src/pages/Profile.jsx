import { useCallback, useEffect, useState } from 'react';
import { api, money } from '../api.js';

const STATUS = { kutilmoqda: 'Kutilmoqda', yetkazildi: 'Yetkazildi' };
const date = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short' });

export default function Profile({ data, onRepeat }) {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api('/orders').then(setOrders, (e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const onMenu = new Set(data.products.map((p) => p.id));

  return (
    <>
      <h1>{data.me.name}</h1>
      {data.me.phone && <p className="muted">{data.me.phone}</p>}
      <h2 className="section">📜 Mening buyurtmalarim</h2>
      {error && (
        <p className="error" role="alert">
          {error} <button className="link" onClick={load}>Qayta urinish</button>
        </p>
      )}
      {!orders && !error && <div className="spinner" aria-label="Yuklanmoqda" />}
      {orders?.length === 0 && <p className="empty">Hali buyurtma yo'q.</p>}
      {orders?.map((order) => {
        const available = order.items.filter((i) => onMenu.has(i.id));
        return (
          <article className="order" key={order.id}>
            <p className="order-top">
              <b>№{order.id}</b>
              <span className={`status ${order.status}`}>{STATUS[order.status]}</span>
            </p>
            <p className="muted">{date.format(new Date(order.createdAt))}</p>
            <ul>{order.items.map((i) => <li key={i.id}>{i.name} × {i.qty}</li>)}</ul>
            <p className="total">Jami <b>{money(order.total)}</b></p>
            <button
              className="button light wide" disabled={!available.length}
              onClick={() => onRepeat(available)}
            >
              {available.length ? 'Yana shundan buyurtma qilish' : "Bu taomlar endi menyuda yo'q"}
            </button>
          </article>
        );
      })}
    </>
  );
}
