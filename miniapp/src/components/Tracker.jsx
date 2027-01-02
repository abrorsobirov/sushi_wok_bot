import { t } from '../i18n.js';
import { paymentName } from '../api.js';
import { arrival, STAGES, stageName } from '../orders.js';
import Icon from './Icon.jsx';

function paymentLine(order) {
  if (order.payment === 'naqd') return ['naqd', t("To'lov: naqd, yetkazilganda")];
  if (order.paidAt) return ['done', t("To'lov qabul qilindi")];
  return order.receiptId
    ? ['now', t('Chek yuborildi, kassir tekshiryapti')]
    : ['', t("To'lov kutilmoqda: {name}", { name: paymentName(order.payment) })];
}

/** Every stage of one order, as in a delivery app. */
export function Tracker({ order }) {
  const now = STAGES.indexOf(order.status);
  const time = arrival(order);
  const [paid, payment] = paymentLine(order);
  const steps = STAGES.map((status, i) => {
    // The first stage is done the moment the order is placed.
    const state = i < now || i === 0 ? 'done' : i === now ? 'now' : '';
    return [status, state, stageName(status)];
  });
  steps.splice(1, 0, ['tolov', paid, payment]);
  return (
    <>
      <p className="arrival">
        <b>{time ? t('Taxminan {time} gacha yetib boradi', { time }) : t('Kassir tasdiqlashini kutyapmiz')}</b>
      </p>
      <ol className="track">
        {steps.map(([key, state, name]) => (
          <li key={key} className={state} aria-current={state === 'now' ? 'step' : undefined}>{name}</li>
        ))}
      </ol>
    </>
  );
}

/** The same in two lines, for the home page. */
export function TrackerBar({ order, onClick }) {
  const now = STAGES.indexOf(order.status);
  const time = arrival(order);
  return (
    <button className="track-bar" onClick={onClick}>
      <span className="track-top">
        <span><b>{stageName(order.status)}</b> <small>№{order.id}</small></span>
        <span>{time ? t('≈ {time} gacha', { time }) : t('Tasdiqlanmoqda')} <Icon name="arrow" /></span>
      </span>
      <span className="track-dots" aria-hidden="true">
        {STAGES.map((status, i) => <i key={status} className={i < now ? 'done' : i === now ? 'now' : ''} />)}
      </span>
    </button>
  );
}
