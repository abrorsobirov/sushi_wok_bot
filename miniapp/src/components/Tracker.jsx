import { PAYMENTS } from '../api.js';
import { arrival, STAGES, stageName, stageOf } from '../orders.js';
import Icon from './Icon.jsx';

function paymentLine(order) {
  if (order.payment === 'naqd') return ['naqd', "To'lov: naqd, yetkazilganda"];
  return order.paidAt
    ? ['done', "To'lov qabul qilindi"]
    : ['', `To'lov kutilmoqda: ${PAYMENTS[order.payment]}`];
}

/** Every stage of one order, as in a delivery app. */
export function Tracker({ order }) {
  const now = stageOf(order);
  const time = arrival(order);
  const [paid, payment] = paymentLine(order);
  const steps = STAGES.map(([status, name], i) => {
    // The first stage is done the moment the order is placed.
    const state = i < now || i === 0 ? 'done' : i === now ? 'now' : '';
    return [status, state, name];
  });
  steps.splice(1, 0, ['tolov', paid, payment]);
  return (
    <>
      <p className="arrival">
        {time ? <>Taxminan <b>{time}</b> gacha yetib boradi</> : 'Kassir tasdiqlashini kutyapmiz'}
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
  const now = stageOf(order);
  const time = arrival(order);
  return (
    <button className="track-bar" onClick={onClick}>
      <span className="track-top">
        <span><b>{stageName(order)}</b> <small>№{order.id}</small></span>
        <span>{time ? `≈ ${time} gacha` : 'Tasdiqlanmoqda'} <Icon name="arrow" /></span>
      </span>
      <span className="track-dots" aria-hidden="true">
        {STAGES.map(([status], i) => <i key={status} className={i < now ? 'done' : i === now ? 'now' : ''} />)}
      </span>
    </button>
  );
}
