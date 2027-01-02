import { useEffect, useRef, useState } from 'react';
import { api, currentCurrency, money, paymentName, som } from '../api.js';
import {
  askLocation, askPhone, askToWrite, canAskLocation, canAskPhone, canPayOnline, openInvoice, openPage, telegram,
} from '../telegram.js';
import { t } from '../i18n.js';
import { small } from '../pictures.js';
import CurrencySwitch from '../components/CurrencySwitch.jsx';
import CardNumber from '../components/CardNumber.jsx';
import Picker from '../components/Picker.jsx';

const TYPING_MS = 400;
const distance = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

export default function Cart({ data, cart, onChange, onBrowse, onCurrency, onReload, onDone }) {
  const [phone, setPhone] = useState(data.me.phone ?? '');
  const [address, setAddress] = useState('');
  const [comment, setComment] = useState('');
  // Where the order goes: null, { searching }, { found, lat, lon, km, fee, … } or { error }.
  const [place, setPlace] = useState(null);
  const lookup = useRef(0);
  const addressInput = useRef(null);
  const [payment, setPayment] = useState('naqd');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const lines = data.products.filter((p) => cart[p.id]).map((p) => ({ ...p, qty: cart[p.id] }));
  const upsell = data.products.find((p) => p.id === data.upsellId);
  const byDistance = data.delivery.type === 'km';
  // Then the cashier adds it to the sum and the customer pays after that.
  const isPricedLater = data.delivery.type === 'kassir' || (byDistance && !place?.found);
  const total = lines.reduce((sum, p) => sum + p.newPrice * p.qty, place?.fee ?? 0);
  const byCard = [
    ...(data.card ? ['karta'] : []),
    ...['payme', 'click'].filter((id) => data.links[id] || (canPayOnline && data.payments.includes(id))),
  ];
  const online = payment !== 'naqd' && payment !== 'karta' && !isPricedLater;

  const locate = async (where) => {
    const mine = ++lookup.current;
    setPlace({ searching: true });
    let found;
    try {
      found = await api('/delivery', where);
    } catch (e) {
      found = { error: e.message };
    }
    // The customer may have typed on since.
    if (mine === lookup.current) setPlace({ ...found, isMine: Boolean(where.lat) });
  };
  const isMine = place?.isMine ?? false;
  const measured = byDistance && !isMine;
  useEffect(() => {
    if (!measured) return undefined;
    lookup.current += 1;
    const text = address.trim();
    if (text.length < 4) {
      setPlace(null);
      return undefined;
    }
    setPlace({ searching: true });
    const timer = setTimeout(() => locate({ text }), TYPING_MS);
    return () => clearTimeout(timer);
  }, [address, measured]);

  if (!lines.length) {
    return (
      <div className="center">
        <p>{t("Savatcha bo'sh.")}</p>
        <button className="button" onClick={onBrowse}>{t("Menyuni ko'rish")}</button>
      </div>
    );
  }

  const deliveryText = () => {
    if (data.delivery.type === 'bepul') return t('Bepul');
    if (!byDistance) return t("Pullik, narxini kassir qo'shadi");
    if (place?.searching) return '…';
    if (place?.found) return money(place.fee);
    return place ? t("Pullik, narxini kassir qo'shadi") : t('Manzilni yozing');
  };
  const fillPhone = async () => {
    const number = await askPhone();
    if (number) setPhone(number.startsWith('+') ? number : `+${number}`);
  };
  const fillLocation = async () => {
    const found = await askLocation();
    if (found) await locate(found);
    else setError(t("Joylashuvni olib bo'lmadi. Manzilni yozing."));
  };

  const chooseStreet = (name) => {
    setAddress(`${name} ${place.house}`);
    addressInput.current.focus();
  };

  const submit = async (event) => {
    event.preventDefault();
    if (place?.searching) return; // The total is about to change.
    setSending(true);
    setError('');
    try {
      await askToWrite();
      const items = lines.map((p) => ({ id: p.id, qty: p.qty }));
      const order = await api('/orders', { items, phone, address, comment, payment, total, ...(isMine && { lat: place.lat, lon: place.lon }) });
      if (order.invoiceUrl) await openInvoice(order.invoiceUrl);
      if (order.payUrl) openPage(order.payUrl);
      onDone(phone);
      // The next page shows where to pay and takes the receipt.
      if (payment === 'naqd') telegram?.close();
    } catch (e) {
      setError(e.message);
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <div className="title">
        <h1>{t('Savatcha')}</h1>
        <CurrencySwitch onChange={onCurrency} />
      </div>
      {lines.map((p) => (
        <div className="line" key={p.id}>
          <img src={small(p.imageUrl)} alt="" />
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
      <p className="hint">{t("Kuryer shu raqamga qo'ng'iroq qiladi. Uyingizga buyurtma bersangiz, uydagilarning raqamini yozing.")}</p>
      {canAskPhone && (
        <button type="button" className="link" onClick={fillPhone}>📱 {t('Raqamni Telegramdan olish')}</button>
      )}
      <label className="field">
        {t('Manzil')}
        <input
          ref={addressInput} type="text" autoComplete="street-address" maxLength={300} required
          placeholder={t("Masalan: Navoiy ko'chasi 5, 12-xonadon")}
          value={address} onChange={(e) => setAddress(e.target.value)}
        />
      </label>
      <div role="status">
        {place?.searching && <p className="hint">{t('Manzilni qidiryapmiz…')}</p>}
        {place?.found && (
          <p className="hint">
            {place.exact ? '✅' : '≈'} {isMine ? t('Joylashuvingiz olindi') : place.name}
            {place.km !== null && `: ${t('{km} km', { km: distance.format(place.km) })}`}
            {!place.exact && <small>{t("Bu uy xaritada yo'q, shuning uchun masofa va narx ko'chasi bo'yicha, taxminiy.")}</small>}
            {!isMine && <small translate="no">© OpenStreetMap contributors</small>}
          </p>
        )}
        {place?.streets?.length > 0 && (
          <>
            <p className="hint">{place.house ? t("Qaysi ko'cha? Keraklisini tanlang.") : t("Ko'changizni tanlang va uy raqamini yozing.")}</p>
            <div className="streets" translate="no">
              {place.streets.map((name) => (
                <button type="button" key={name} onClick={() => chooseStreet(name)}>{name}</button>
              ))}
            </div>
          </>
        )}
        {place?.streets?.length === 0 && (
          <p className="hint">
            {t("Bu uyni aniq topa olmadik. Ko'cha va uy raqamini tekshiring. Shunday qoldirsangiz, yetkazish narxini kassir aytadi.")}
          </p>
        )}
        {place?.error && <p className="error">{place.error}</p>}
      </div>
      {isMine && (
        <button type="button" className="link" onClick={() => setPlace(null)}>{t("Yozilgan manzil bo'yicha hisoblash")}</button>
      )}
      {canAskLocation && !isMine && (
        <button type="button" className="link" onClick={fillLocation}>
          📍 {t('Men shu yerdaman, joylashuvimni yuborish')}
        </button>
      )}

      <label className="field">
        {t('Kassirga izoh (ixtiyoriy)')}
        <textarea
          rows={3} maxLength={300} placeholder={t("Masalan: achchiq bo'lmasin, eshik kodi 25")}
          value={comment} onChange={(e) => setComment(e.target.value)}
        />
      </label>

      <fieldset className="pay">
        <legend>{t("To'lov turi")}</legend>
        <label>
          <input type="radio" name="payment" checked={payment === 'naqd'} onChange={() => setPayment('naqd')} />
          {t('Naqd')}
        </label>
        {byCard.length > 0 && (
          <label>
            <input type="radio" name="payment" checked={payment !== 'naqd'} onChange={() => setPayment(byCard[0])} />
            {t('Karta orqali')}
          </label>
        )}
      </fieldset>
      {payment !== 'naqd' && (
        <fieldset className="pay">
          <legend>{t("Qanday to'laysiz?")}</legend>
          {byCard.map((id) => (
            <label key={id}>
              <input type="radio" name="card-payment" checked={payment === id} onChange={() => setPayment(id)} />
              {id === 'karta' ? t('Karta raqami') : paymentName(id)}
            </label>
          ))}
        </fieldset>
      )}
      {payment === 'karta' && !isPricedLater && <CardNumber card={data.card} total={total} />}
      {payment === 'karta' && !isPricedLater && <p className="hint">{t("Buyurtmani tasdiqlang, keyin o'tkazma chekini yuboring.")}</p>}
      {data.links[payment] && !isPricedLater && (
        <p className="hint">{t("Buyurtmani tasdiqlasangiz, {name} ochiladi. To'lagach, chekini yuboring.", { name: paymentName(payment) })}</p>
      )}

      <p className="total delivery">
        {t('Yetkazib berish')} <b>{deliveryText()}</b>
      </p>
      {byDistance && (
        <p className="hint">{t('1 km uchun {sum}', { sum: money(data.delivery.perKm) })}</p>
      )}
      <p className="total">{t('Jami')} <b>{money(total)}</b></p>
      {isPricedLater && !place?.searching && (
        <p className="hint">
          {t("Yetkazish puli bu summaga kirmagan. Kassir uni qo'shib, jami summani botga yozadi.")}
          {payment !== 'naqd' && ` ${t("Pulni shundan keyin to'laysiz.")}`}
        </p>
      )}
      {currentCurrency() === 'usd' && (
        <p className="hint">{t("To'lov so'mda: {sum}. Dollar narxi Markaziy bank kursi bo'yicha, taxminiy.", { sum: som(total) })}</p>
      )}
      {error && (
        <p className="error" role="alert">
          {error} <button type="button" className="link" onClick={onReload}>{t('Menyuni yangilash')}</button>
        </p>
      )}
      <button className="button wide" disabled={sending || Boolean(place?.searching || place?.error)}>
        {sending && t('Yuborilmoqda…')}
        {!sending && (online ? t("{name} orqali to'lash", { name: paymentName(payment) }) : t('Buyurtmani tasdiqlash'))}
      </button>
    </form>
  );
}
