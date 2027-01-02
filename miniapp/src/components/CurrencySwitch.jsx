import { currentCurrency, hasDollars } from '../api.js';
import { t } from '../i18n.js';

/** Shows prices in so'm or dollars. The order itself is always in so'm. */
export default function CurrencySwitch({ onChange }) {
  if (!hasDollars()) return null;
  return (
    <div className="languages" role="group" aria-label={t('Valyuta')}>
      {[['uzs', t("so'm")], ['usd', '$']].map(([id, name]) => (
        <button type="button" key={id} aria-pressed={id === currentCurrency()} onClick={() => onChange(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}
