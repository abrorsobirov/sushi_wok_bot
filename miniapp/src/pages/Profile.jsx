import { useCallback, useEffect, useState } from 'react';
import { api, money, PAYMENTS } from '../api.js';
import CardNumber from '../components/CardNumber.jsx';
import { canPayOnline, openInvoice } from '../telegram.js';

const STATUS = { kutilmoqda: 'Kutilmoqda', tasdiqlandi: 'Tasdiqlandi', yetkazildi: 'Yetkazildi' };
const date = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short' });
const clock = new Intl.DateTimeFormat('ru-RU', { timeStyle: 'short' });
const REFRESH_MS = 20000;

export default function Profile({ data, onRepeat }) {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api('/orders').then(setOrders, (e) => setError(e.message));
  }, []);
  useEffect(() => {
    load();
    // The cashier may accept the order while the customer is looking.
    const timer = setInterval(() => {
      if (!document.hidden) api('/orders').then(setOrders, () => {});
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const pay = async (id) => {
    setError('');
    try {
      const { invoiceUrl } = await api(`/orders/${id}/pay`, {});
      await openInvoice(invoiceUrl);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const onMenu = new Set(data.products.map((p) => p.id));

  return (
    <>
      <h1>Profil</h1>
      <p><b>{data.me.name}</b></p>
      {data.me.phone && <p className="muted">{data.me.phone}</p>}
      <h2>Mening buyurtmalarim</h2>
      {error && (
        <p className="error" role="alert">
          {error} <button className="link" onClick={load}>Qayta urinish</button>
        </p>
      )}
      {!orders && !error && <div className="spinner" aria-label="Yuklanmoqda" />}
      {orders?.length === 0 && <p className="empty">Hali buyurtma yo'q.</p>}
      {orders?.map((order) => {
        const unpaid = order.payment !== 'naqd' && !order.paidAt;
        const available = order.items.filter((i) => onMenu.has(i.id));
        return (
          <article className="order" key={order.id}>
            <p className="order-top">
              <b>№{order.id}</b>
              <span className={`status ${order.status}`}>{STATUS[order.status]}</span>
            </p>
            <p className="muted">{date.format(new Date(order.createdAt))}</p>
            {order.status === 'tasdiqlandi' && (
              <p><b>Taxminan {clock.format(new Date(order.acceptedAt).getTime() + order.minutes * 60000)} gacha yetib boradi</b></p>
            )}
            <ul>{order.items.map((i) => <li key={i.id}>{i.name} × {i.qty}</li>)}</ul>
            {order.comment && <p className="muted comment">Izoh: {order.comment}</p>}
            {order.deliveryFee > 0 && <p className="muted">Yetkazib berish: {money(order.deliveryFee)}</p>}
            <p className="total">Jami <b>{money(order.total)}</b></p>
            <p className="muted">
              {PAYMENTS[order.payment]}{order.payment !== 'naqd' && (unpaid ? ": to'lanmagan" : ": to'langan ✅")}
            </p>
            {unpaid && order.payment === 'karta' && data.card && (
              <CardNumber card={data.card} total={order.total} />
            )}
            {unpaid && order.payment !== 'karta' && canPayOnline && (
              <button className="button wide" onClick={() => pay(order.id)}>
                {PAYMENTS[order.payment]} orqali to'lash
              </button>
            )}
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
