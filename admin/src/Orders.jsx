import { useCallback, useEffect, useState } from 'react';
import { api, money } from './api.js';
import BotAlerts from './BotAlerts.jsx';
import Settings from './Settings.jsx';

const REFRESH_MS = 5000;
const date = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Tashkent', dateStyle: 'short', timeStyle: 'short' });

const PAYMENTS = { naqd: 'Naqd', payme: 'Payme', click: 'Click', karta: 'Kartaga' };
const km = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

const TIMES = [[30, '30 daqiqa'], [40, '40 daqiqa'], [60, '1 soat'], [90, '1,5 soat']];
const STAGES = [
  ['kutilmoqda', 'Yangi zakaz'],
  ['tasdiqlandi', 'Tayyorlanmoqda'],
  ['kuryer', 'Kuryer kutilmoqda', 'Tayyor, kuryer kutilmoqda'],
  ['yolda', "Kuryer yo'lda", "Kuryer yo'lga chiqdi"],
  ['yetkazildi', 'Yetkazildi', 'Yetkazildi'],
];
const clock = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Tashkent', timeStyle: 'short' });
const arrival = (o) => clock.format(new Date(o.acceptedAt).getTime() + o.minutes * 60000);

function Times({ title, onPick }) {
  return (
    <div className="times">
      <span>{title}</span>
      {TIMES.map(([minutes, text]) => <button key={minutes} onClick={() => onPick(minutes)}>{text}</button>)}
    </div>
  );
}

/** Where the order is, one button for what comes next, and a way back after a wrong click. */
function Stage({ order, onChange }) {
  const [busy, setBusy] = useState(false);
  const at = STAGES.findIndex(([status]) => status === order.status);
  const next = STAGES[at + 1];
  const act = async (changes) => {
    setBusy(true);
    await onChange(changes);
    setBusy(false);
  };
  const move = (status) => act({ from: order.status, status });
  const moving = at > 0 && next;
  return (
    <fieldset className="stage" disabled={busy}>
      <b className={`state ${order.status}`}>{STAGES[at][1]}</b>
      {moving && order.minutes && <div className="muted">≈ {arrival(order)} gacha</div>}
      {at === 0 && <Times title="Necha daqiqada boradi?" onPick={(minutes) => act({ minutes })} />}
      {moving && <button className="button" onClick={() => move(next[0])}>{next[2]}</button>}
      {moving && (
        <details key={order.acceptedAt}>
          <summary>Vaqtni o'zgartirish</summary>
          <Times title="Hozirdan boshlab:" onPick={(minutes) => act({ minutes, again: true })} />
        </details>
      )}
      {at > 0 && <button className="back" onClick={() => move(STAGES[at - 1][0])}>Orqaga qaytarish</button>}
    </fieldset>
  );
}

function Payment({ order, onTransferred }) {
  if (order.payment === 'naqd') return 'Naqd';
  return (
    <>
      {PAYMENTS[order.payment]}{' '}
      <span className={order.paidAt ? 'paid' : 'unpaid'}>{order.paidAt ? "to'langan" : "to'lanmagan"}</span>
      {order.receiptId && (
        <a className="receipt" href={`/api/admin/orders/${order.id}/receipt`} target="_blank" rel="noreferrer">
          🧾 Chekni ko'rish
        </a>
      )}
      {order.payment === 'karta' && (
        <button className="small" onClick={() => onTransferred(!order.paidAt)}>
          {order.paidAt ? 'Bekor qilish' : "To'landi"}
        </button>
      )}
    </>
  );
}

/** Who ordered, their Telegram, and a message that the bot passes on. */
function Customer({ order }) {
  const { name, username } = order.user;
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await api(`/orders/${order.id}/message`, 'POST', { text });
      setText('');
      setNote('✅ Yuborildi');
    } catch (e) {
      setNote(e.message);
    }
    setBusy(false);
  };
  return (
    <>
      {name}
      {username && <div><a href={`https://t.me/${username}`} target="_blank" rel="noreferrer">@{username}</a></div>}
      <details className="write">
        <summary>Yozish</summary>
        <form onSubmit={send}>
          <textarea aria-label="Mijozga xabar" rows="3" maxLength="1000" required value={text}
            onChange={(e) => { setText(e.target.value); setNote(''); }} />
          <button className="small" disabled={busy}>Yuborish</button>
          {note && <p role="status">{note}</p>}
        </form>
      </details>
    </>
  );
}

function Location({ value }) {
  const link = value.match(/https:\/\/maps\.google\.com\/\?q=[\d.,-]+$/)?.[0];
  if (!link) return value;
  return <>{value.replace(link, '')}<a href={link} target="_blank" rel="noreferrer">Xaritada</a></>;
}

export default function Orders({ isAdmin }) {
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

  const change = async (id, changes) => {
    try {
      await api(`/orders/${id}`, 'PATCH', changes);
      await load();
    } catch (e) {
      await load(); // Shows what another person changed.
      setError(e.message);
    }
  };

  return (
    <>
      <h1>Buyurtmalar</h1>
      <BotAlerts />
      {isAdmin && <Settings onPlaced={load} />}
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
                  <td><Customer order={o} /></td>
                  <td className="nowrap"><a href={`tel:${o.user.phone}`}>{o.user.phone}</a></td>
                  <td>{o.items.map((i) => <div key={i.id}>{i.name} × {i.qty}</div>)}
                    {o.comment && <p className="comment">💬 {o.comment}</p>}
                  </td>
                  <td><Location value={o.location} /></td>
                  <td className="nowrap">{o.km !== null && <b>≈ {km.format(o.km)} km</b>}{o.isRough && <small title="Bu uy xaritada yo'q, masofa ko'chasi bo'yicha"><br />taxminiy</small>}</td>
                  <td className="nowrap">
                    <b>{money(o.total)}</b>
                    {o.feeMissing && <div className="unpaid">+ yetkazish</div>}
                    {o.deliveryFee > 0 && <div className="muted">yetkazish {money(o.deliveryFee)}</div>}
                  </td>
                  <td><Payment order={o} onTransferred={(paid) => change(o.id, { paid })} /></td>
                  <td>
                    <Stage order={o} onChange={(changes) => change(o.id, changes)} />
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
