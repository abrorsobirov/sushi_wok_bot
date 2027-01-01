import { useCallback, useEffect, useState } from 'react';
import { api, money } from './api.js';
import Delivery from './Delivery.jsx';

const REFRESH_MS = 5000;
const date = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short' });

const PAYMENTS = { naqd: 'Naqd', payme: 'Payme', click: 'Click' };
const km = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

function Payment({ order }) {
  if (order.payment === 'naqd') return 'Naqd';
  return (
    <>
      {PAYMENTS[order.payment]}{' '}
      <span className={order.paidAt ? 'paid' : 'unpaid'}>{order.paidAt ? "to'langan" : "to'lanmagan"}</span>
    </>
  );
}

function Location({ value }) {
  const link = value.match(/https:\/\/maps\.google\.com\/\?q=[\d.,-]+$/)?.[0];
  if (!link) return value;
  return <>{value.replace(link, '')}<a href={link} target="_blank" rel="noreferrer">Xaritada</a></>;
}

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setOrders(await api('/orders'));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const setStatus = async (id, status) => {
    try {
      await api(`/orders/${id}`, 'PATCH', { status });
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <>
      <h1>Buyurtmalar</h1>
      <Delivery onPlaced={load} />
      {error && <p className="error" role="alert">{error}</p>}
      {orders?.length === 0 && <p className="muted">Hali buyurtma yo'q. Yangilari shu yerda o'zi paydo bo'ladi.</p>}
      {orders?.length > 0 && (
        <div className="scroll">
          <table>
            <thead>
              <tr><th>№</th><th>Sana</th><th>Mijoz</th><th>Telefon</th><th>Nima oldi</th><th>Manzil</th><th>Masofa</th><th>Jami</th><th>To'lov</th><th>Holati</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>{o.id}</td>
                  <td className="nowrap">{date.format(new Date(o.createdAt))}</td>
                  <td>{o.user.name}</td>
                  <td className="nowrap"><a href={`tel:${o.user.phone}`}>{o.user.phone}</a></td>
                  <td>{o.items.map((i) => <div key={i.id}>{i.name} × {i.qty}</div>)}</td>
                  <td><Location value={o.location} /></td>
                  <td className="nowrap">{o.km !== null && <b>≈ {km.format(o.km)} km</b>}</td>
                  <td className="nowrap">
                    <b>{money(o.total)}</b>
                    {o.deliveryFee > 0 && <div className="muted">yetkazish {money(o.deliveryFee)}</div>}
                  </td>
                  <td><Payment order={o} /></td>
                  <td>
                    <select
                      className={o.status} value={o.status} aria-label={`№${o.id} holati`}
                      onChange={(e) => setStatus(o.id, e.target.value)}
                    >
                      <option value="kutilmoqda">Kutilmoqda</option>
                      <option value="yetkazildi">Yetkazildi</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
