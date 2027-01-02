import { useState } from 'react';
import { t } from '../i18n.js';
import { cardDigits, money } from '../api.js';

/** Where to transfer the money for an unpaid order. */
export default function CardNumber({ card, total }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(card.number);
      setCopied(true);
    } catch {
      setCopied(false); // The number stays on screen and can be selected by hand.
    }
  };

  return (
    <div className="bank-card">
      <p>{t("{sum}ni shu kartaga o'tkazing:", { sum: money(total) })}</p>
      <p className="number">{cardDigits(card.number)}</p>
      <p>{card.holder}</p>
      <button type="button" className="button wide" onClick={copy}>
        {copied ? t('Nusxalandi') : t('Raqamni nusxalash')}
      </button>
    </div>
  );
}
