import { useEffect } from 'react';
import { api, money, paymentName } from '../api.js';
import { itemName, t } from '../i18n.js';
import CardNumber from '../components/CardNumber.jsx';
import LanguageSwitch from '../components/LanguageSwitch.jsx';
import Receipt from '../components/Receipt.jsx';
import { Tracker } from '../components/Tracker.jsx';
import { isActive, stageName } from '../orders.js';
import { canPayOnline, openInvoice } from '../telegram.js';

const date = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short' });

export default function Profile({ data, history, onRepeat, onLanguage }) {
  const { orders, error, setError, load } = history;
  useEffect(() => {
    load();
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
      <div className="title-row">
        <h1>{t('Profil')}</h1>
        <LanguageSwitch onChange={onLanguage} />
      </div>
      <p><b>{data.me.name}</b></p>
      {data.me.phone && <p className="muted">{data.me.phone}</p>}
      <h2>{t('Mening buyurtmalarim')}</h2>
      {error && (
        <p className="error" role="alert">
          {error} <button className="link" onClick={load}>{t('Qayta urinish')}</button>
        </p>
      )}
      {!orders && !error && <div className="spinner" aria-label={t('Yuklanmoqda')} />}
      {orders?.length === 0 && <p className="empty">{t("Hali buyurtma yo'q.")}</p>}
      {orders?.map((order) => {
        const unpaid = order.payment !== 'naqd' && !order.paidAt;
        const available = order.items.filter((i) => onMenu.has(i.id));
        return (
          <article className="order" key={order.id}>
            <p className="order-top">
              <b>№{order.id}</b>
              <span className={`status ${order.status}`}>{stageName(order.status)}</span>
            </p>
            <p className="muted">{date.format(new Date(order.createdAt))}</p>
            {isActive(order) && <Tracker order={order} />}
            <ul>{order.items.map((i) => <li key={i.id}>{itemName(i)} × {i.qty}</li>)}</ul>
            {order.recipientPhone && (
              <p className="muted">{t('Oluvchi: {text}', { text: [order.recipientName, order.recipientPhone].filter(Boolean).join(', ') })}</p>
            )}
            {order.comment && <p className="muted comment">{t('Izoh: {text}', { text: order.comment })}</p>}
            {order.deliveryFee > 0 && <p className="muted">{t('Yetkazib berish')}: {money(order.deliveryFee)}</p>}
            <p className="total">{t('Jami')} <b>{money(order.total)}</b></p>
            <p className="muted">
              {paymentName(order.payment)}
              {order.payment !== 'naqd' && (unpaid ? `: ${order.receiptId ? t('chek yuborildi') : t("to'lanmagan")}` : `: ${t("to'langan")} ✅`)}
            </p>
            {unpaid && order.payment === 'karta' && data.card && (
              <CardNumber card={data.card} total={order.total} />
            )}
            {unpaid && order.payment === 'karta' && <Receipt order={order} onSent={load} />}
            {unpaid && order.payment !== 'karta' && canPayOnline && (
              <button className="button wide" onClick={() => pay(order.id)}>
                {t("{name} orqali to'lash", { name: paymentName(order.payment) })}
              </button>
            )}
            <button
              className="button light wide" disabled={!available.length}
              onClick={() => onRepeat(available)}
            >
              {available.length ? t('Yana shundan buyurtma qilish') : t("Bu taomlar endi menyuda yo'q")}
            </button>
          </article>
        );
      })}
    </>
  );
}
