import { paymentName, som } from '../api.js';
import { t } from '../i18n.js';
import { openPage } from '../telegram.js';
import CopyButton from './CopyButton.jsx';

/** Payme or Click through the restaurant's own link, which doesn't know the sum. */
export default function PaymentLink({ name, url, total }) {
  return (
    <div className="bank-card">
      <p>{t("{name}da shu summani to'lang:", { name: paymentName(name) })}</p>
      <p className="number">{som(total)}</p>
      <button type="button" className="button wide" onClick={() => openPage(url)}>
        {t("{name} orqali to'lash", { name: paymentName(name) })}
      </button>
      <CopyButton text={String(total)} label={t('Summani nusxalash')} light />
    </div>
  );
}
