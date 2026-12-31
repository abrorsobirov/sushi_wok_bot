import { useState } from 'react';
import { api, money } from '../api.js';
import { askLocation, askPhone, canAskLocation, canAskPhone, telegram } from '../telegram.js';

export default function Cart({ data, cart, onChange, onBrowse, onReload, onDone }) {
  const [phone, setPhone] = useState(data.me.phone ?? '');
  const [address, setAddress] = useState('');
  const [point, setPoint] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const lines = data.products.filter((p) => cart[p.id]).map((p) => ({ ...p, qty: cart[p.id] }));
  const upsell = data.products.find((p) => p.id === data.upsellId);
  const total = lines.reduce((sum, p) => sum + p.newPrice * p.qty, 0);

  if (!lines.length) {
    return (
      <div className="center">
        <p>Savatcha bo'sh.</p>
        <button className="button" onClick={onBrowse}>Katalogni ochish</button>
      </div>
    );
  }

  const fillPhone = async () => {
    const number = await askPhone();
    if (number) setPhone(number.startsWith('+') ? number : `+${number}`);
  };
  const fillLocation = async () => {
    const found = await askLocation();
    setPoint(found);
    setError(found ? '' : "Joylashuvni olib bo'lmadi. Manzilni yozing.");
  };

  const submit = async (event) => {
    event.preventDefault();
    setSending(true);
    setError('');
    try {
      const items = lines.map((p) => ({ id: p.id, qty: p.qty }));
      await api('/orders', { items, phone, address, ...point });
      onDone(phone);
      telegram?.close();
    } catch (e) {
      setError(e.message);
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <h1>Savatcha</h1>
      {lines.map((p) => (
        <div className="line" key={p.id}>
          <img src={p.imageUrl} alt="" />
          <div>
            <h2>{p.name}</h2>
            <p>{money(p.newPrice * p.qty)}</p>
          </div>
          <div className="stepper">
            <button type="button" aria-label={`${p.name}: kamaytirish`} onClick={() => onChange(p.id, -1)}>−</button>
            <b>{p.qty}</b>
            <button type="button" aria-label={`${p.name}: ko'paytirish`} onClick={() => onChange(p.id, 1)}>+</button>
          </div>
        </div>
      ))}

      {upsell && (
        <label className="upsell">
          <span>
            Bunga qo'shimcha ravishda {upsell.name}ni atigi {money(upsell.newPrice)}ga qo'shasizmi?
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={Boolean(cart[upsell.id])}
            onChange={(e) => onChange(upsell.id, e.target.checked ? 1 : -cart[upsell.id])}
          />
        </label>
      )}

      <label className="field">
        Telefon raqami
        <input
          type="tel" autoComplete="tel" required placeholder="+998901234567"
          value={phone} onChange={(e) => setPhone(e.target.value)}
        />
      </label>
      {canAskPhone && (
        <button type="button" className="link" onClick={fillPhone}>📱 Raqamni Telegramdan olish</button>
      )}
      <label className="field">
        Manzil
        <input
          type="text" autoComplete="street-address" maxLength={300} required={!point}
          placeholder="Ko'cha, uy, xonadon"
          value={address} onChange={(e) => setAddress(e.target.value)}
        />
      </label>
      {canAskLocation && (
        <button type="button" className="link" onClick={fillLocation}>
          {point ? '✅ Joylashuv olindi' : '📍 Joylashuvni yuborish'}
        </button>
      )}

      <p className="total">Jami <b>{money(total)}</b></p>
      {error && (
        <p className="error" role="alert">
          {error} <button type="button" className="link" onClick={onReload}>Menyuni yangilash</button>
        </p>
      )}
      <button className="button wide" disabled={sending}>
        {sending ? 'Yuborilmoqda…' : 'Buyurtmani tasdiqlash'}
      </button>
    </form>
  );
}
