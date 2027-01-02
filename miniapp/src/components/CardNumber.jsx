import { t } from '../i18n.js';
import { cardDigits, som } from '../api.js';
import CopyButton from './CopyButton.jsx';

/** Where to transfer the money for an order. */
export default function CardNumber({ card, total }) {
  return (
    <div className="bank-card">
      <p>{t("{sum}ni shu kartaga o'tkazing:", { sum: som(total) })}</p>
      <p className="number">{cardDigits(card.number)}</p>
      <p>{card.holder}</p>
      <CopyButton text={card.number} label={t('Raqamni nusxalash')} />
    </div>
  );
}
