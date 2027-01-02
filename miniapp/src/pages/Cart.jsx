import { useState } from 'react';
import { api, money, paymentName } from '../api.js';
import {
  askLocation, askPhone, canAskLocation, canAskPhone, canPayOnline, openInvoice, telegram,
} from '../telegram.js';
import { t } from '../i18n.js';
import Picker from '../components/Picker.jsx';

export default function Cart({ data, cart, onChange, onBrowse, onReload, onDone }) {
  const [phone, setPhone] = useState(data.me.phone ?? '');
  const [address, setAddress] = useState('');
  const [comment, setComment] = useState('');
  const [point, setPoint] = useState(null);
  const [payment, setPayment] = useState('naqd');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const lines = data.products.filter((p) => cart[p.id]).map((p) => ({ ...p, qty: cart[p.id] }));
  const upsell = data.products.find((p) => p.id === data.upsellId);
  const total = lines.reduce((sum, p) => sum + p.newPrice * p.qty, data.deliveryFee);
  const methods = ['naqd', ...(data.card ? ['karta'] : []), ...(canPayOnline ? data.payments : [])];
  const online = data.payments.includes(payment);

  if (!lines.length) {
    return (
      <div className="center">
        <p>{t("Savatcha bo'sh.")}</p>
        <button className="button" onClick={onBrowse}>{t("Menyuni ko'rish")}</button>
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
    setError(found ? '' : t("Joylashuvni olib bo'lmadi. Manzilni yozing."));
  };

  const submit = async (event) => {
    event.preventDefault();
    setSending(true);
    setError('');
    try {
      const items = lines.map((p) => ({ id: p.id, qty: p.qty }));
      const order = await api('/orders', { items, phone, address, comment, payment, total, ...point });
      if (order.invoiceUrl) await openInvoice(order.invoiceUrl);
      onDone(phone);
      // A transfer needs the card number, which the next page shows.
      if (payment === 'naqd') telegram?.close();
    } catch (e) {
      setError(e.message);
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <h1>{t('Savatcha')}</h1>
      {lines.map((p) => (
        <div className="line" key={p.id}>
          <img src={p.imageUrl} alt="" />
          <div>
            <h3>{p.name}</h3>
            <p>{p.size && `${p.size}, `}{money(p.newPrice * p.qty)}</p>
          </div>
          <Picker product={p} qty={p.qty} onAdd={onChange} />
        </div>
      ))}

      {upsell && (
        <label className="upsell">
          <span>
            {t("Bunga qo'shimcha ravishda {name}ni atigi {sum}ga qo'shasizmi?", {
              name: upsell.name, sum: money(upsell.newPrice),
            })}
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
        {t('Telefon raqami')}
        <input
          type="tel" autoComplete="tel" required placeholder="+998901234567"
          value={phone} onChange={(e) => setPhone(e.target.value)}
        />
      </label>
      {canAskPhone && (
        <button type="button" className="link" onClick={fillPhone}>📱 {t('Raqamni Telegramdan olish')}</button>
      )}
      <label className="field">
        {t('Manzil')}
        <input
          type="text" autoComplete="street-address" maxLength={300} required={!point}
          placeholder={t("Ko'cha, uy, xonadon")}
          value={address} onChange={(e) => setAddress(e.target.value)}
        />
      </label>
      {canAskLocation && (
        <button type="button" className="link" onClick={fillLocation}>
          {point ? `✅ ${t('Joylashuv olindi')}` : `📍 ${t('Joylashuvni yuborish')}`}
        </button>
      )}

      <label className="field">
        {t('Kassirga izoh (ixtiyoriy)')}
        <textarea
          rows={3} maxLength={300} placeholder={t("Masalan: achchiq bo'lmasin, eshik kodi 25")}
          value={comment} onChange={(e) => setComment(e.target.value)}
        />
      </label>

      {methods.length > 1 && (
        <fieldset className="pay">
          <legend>{t("To'lov turi")}</legend>
          {methods.map((id) => (
            <label key={id}>
              <input
                type="radio" name="payment" value={id}
                checked={payment === id} onChange={() => setPayment(id)}
              />
              {paymentName(id)}
            </label>
          ))}
        </fieldset>
      )}
      {payment === 'karta' && (
        <p className="hint">{t('Karta raqami buyurtmani tasdiqlaganingizdan keyin chiqadi.')}</p>
      )}

      <p className="total delivery">
        {t('Yetkazib berish')} <b>{data.deliveryFee ? money(data.deliveryFee) : t('Bepul')}</b>
      </p>
      <p className="total">{t('Jami')} <b>{money(total)}</b></p>
      {error && (
        <p className="error" role="alert">
          {error} <button type="button" className="link" onClick={onReload}>{t('Menyuni yangilash')}</button>
        </p>
      )}
      <button className="button wide" disabled={sending}>
        {sending && t('Yuborilmoqda…')}
        {!sending && (online ? t("{name} orqali to'lash", { name: paymentName(payment) }) : t('Buyurtmani tasdiqlash'))}
      </button>
    </form>
  );
}
