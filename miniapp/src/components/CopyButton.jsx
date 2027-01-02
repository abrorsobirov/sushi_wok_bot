import { useState } from 'react';
import { t } from '../i18n.js';

export default function CopyButton({ text, label, light = false }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false); // What to copy stays on screen and can be selected by hand.
    }
  };
  return (
    <button type="button" className={`button wide${light ? ' light' : ''}`} onClick={copy}>
      {copied ? t('Nusxalandi') : label}
    </button>
  );
}
