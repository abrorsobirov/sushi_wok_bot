import { currentLanguage, LANGUAGES, t } from '../i18n.js';

export default function LanguageSwitch({ onChange }) {
  return (
    <div className="languages" role="group" aria-label={t('Til')}>
      {LANGUAGES.map(([id, short, name]) => (
        <button
          type="button" key={id} lang={id} aria-label={name} aria-pressed={id === currentLanguage()}
          onClick={() => onChange(id)}
        >
          {short}
        </button>
      ))}
    </div>
  );
}
