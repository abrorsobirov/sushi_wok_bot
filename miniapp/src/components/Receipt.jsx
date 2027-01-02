import { useState } from 'react';
import { api } from '../api.js';
import { t } from '../i18n.js';

const MAX_SIDE = 1800;
const MAX_BYTES = 4.3 * 1024 * 1024;

/** A phone's photo is too heavy to send as it is, and some phones take it in a format others can't open. */
async function prepare(file) {
  if (file.type === 'application/pdf') return file;
  let picture;
  try {
    picture = await createImageBitmap(file);
  } catch {
    throw new Error(t('Chekning rasmini yoki PDF faylini tanlang.'));
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff'; // A JPEG has no transparency.
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error(t('Chekning rasmini yoki PDF faylini tanlang.')))), 'image/jpeg', 0.88);
  });
}

/** Sends the receipt of a card transfer to the cashier. */
export default function Receipt({ order, onSent }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const send = async (event) => {
    const [file] = event.target.files;
    event.target.value = ''; // The same file may be chosen again after an error.
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const receipt = await prepare(file);
      if (receipt.size > MAX_BYTES) throw new Error(t('Fayl juda katta. Chekni rasmga olib yuboring.'));
      await api(`/orders/${order.id}/receipt`, receipt);
      await onSent();
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };

  return (
    <div className="receipt">
      <p className={order.receiptId ? undefined : 'muted'} role="status">
        {order.receiptId
          ? `🧾 ${t('Chek yuborildi, kassir tekshiryapti')}`
          : t("O'tkazgach, chekni yuboring: rasm yoki PDF.")}
      </p>
      <label className={`button wide${order.receiptId ? ' light' : ''}`}>
        {busy ? `${t('Yuborilmoqda')}…` : order.receiptId ? t('Boshqa chek yuborish') : t('Chekni yuborish')}
        <input type="file" accept="image/*,application/pdf" disabled={busy} onChange={send} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
