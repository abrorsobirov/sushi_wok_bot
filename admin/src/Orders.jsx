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

/** The price of delivery that staff add to the order. The customer then gets the whole sum in the bot. */
function Fee({ order, onSave }) {
  const [fee, setFee] = useState(order.feePending ? '' : String(order.deliveryFee));
  const save = (event) => {
    event.preventDefault();
    onSave({ fee: Number(fee), was: order.feePending ? null : order.deliveryFee });
  };
  return (
    <form className="fee" onSubmit={save}>
      <label>
        Yetkazish narxi, so'm
        <input type="number" inputMode="numeric" min="0" max="5000000" step="1" required placeholder="15000"
          value={fee} onChange={(e) => setFee(e.target.value)} />
      </label>
      <button className="button">Mijozga yuborish</button>
    </form>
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
      {order.feePending && <Fee order={order} onSave={act} />}
      {at === 0 && !order.feePending && <Times title="Necha daqiqada boradi?" onPick={(minutes) => act({ minutes })} />}
      {next && order.feeBy && !order.paidAt && (
        <details key={order.deliveryFee}>
          <summary>Yetkazish narxini o'zgartirish</summary>
          <Fee order={order} onSave={act} />
        </details>
      )}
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
      {!order.paymentId && !order.feePending && (
        <button className="small" onClick={() => onTransferred(!order.paidAt)}>
          {order.paidAt ? 'Bekor qilish' : "To'landi"}
        </button>
      )}
    </>
  );
}

/** Who ordered, their Telegram, and a message that the bot passes on. */
function Customer({ order }) {
  const { name, username, phone } = order.user;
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
      <div className="nowrap"><a href={`tel:${phone}`}>{phone}</a></div>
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
        <div className="scroll orders">
          <table>
            <thead>
              <tr><th>Zakaz</th><th>Mijoz</th><th>Nima oldi</th><th>Manzil</th><th>Jami</th><th>Holati</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="nowrap"><b>№{o.id}</b><div className="muted">{date.format(new Date(o.createdAt))}</div></td>
                  <td><Customer order={o} /></td>
                  <td>{o.items.map((i) => <div key={i.id}>{i.name} × {i.qty}</div>)}
                    {o.comment && <p className="comment">💬 {o.comment}</p>}
                  </td>
                  <td className="place">
                    <Location value={o.location} />
                    {o.km !== null && <div><b>≈ {km.format(o.km)} km</b>{o.isRough && <small title="Bu uy xaritada yo'q, masofa ko'chasi bo'yicha"> taxminiy</small>}</div>}
                  </td>
                  <td className="nowrap">
                    <b>{money(o.total)}</b>
                    {o.feePending && <div className="unpaid">+ yetkazish</div>}
                    {o.deliveryFee > 0 && <div className="muted">yetkazish {money(o.deliveryFee)}{o.feeBy && <><br />{o.feeBy} yozgan</>}</div>}
                    <div><Payment order={o} onTransferred={(paid) => change(o.id, { paid })} /></div>
                  </td>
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
