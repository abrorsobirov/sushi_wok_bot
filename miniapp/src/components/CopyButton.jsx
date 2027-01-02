import { useEffect, useState } from 'react';
import { t } from '../i18n.js';

/** Copies at once, without the permission that Telegram's built-in browsers refuse or never answer. */
function copyAtOnce(text) {
  const before = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true; // No keyboard on phones.
  field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.append(field);
  field.focus({ preventScroll: true });
  field.select();
  field.setSelectionRange(0, text.length);
  let done = false;
  try {
    done = document.execCommand('copy');
  } catch {
    // The caller tries the newer way.
  }
  field.remove();
  before?.focus({ preventScroll: true });
  return done;
}

async function copyText(text) {
  if (copyAtOnce(text)) return true;
  const late = new Promise((resolve) => { setTimeout(resolve, 1500, false); });
  const written = Promise.resolve()
    .then(() => navigator.clipboard.writeText(text))
    .then(() => true, () => false);
  return Promise.race([written, late]);
}

export default function CopyButton({ text, label, light = false }) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!result) return undefined;
    const timer = setTimeout(setResult, 2500, null);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    setResult(await copyText(text) ? 'copied' : 'failed');
  };
  return (
    <button type="button" className={`button wide${light ? ' light' : ''}`} onClick={copy}>
      {result === 'copied' && t('Nusxalandi')}
      {result === 'failed' && t("Bo'lmadi, raqamni bosib turib nusxalang")}
      {!result && label}
    </button>
  );
}
