import { useEffect, useState } from 'react';
import { api } from './api.js';

const SIZE = 320;

/** The middle square of the chosen picture as a small JPEG. */
async function squareJpeg(file) {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  const paint = canvas.getContext('2d');
  paint.fillStyle = '#fff';
  paint.fillRect(0, 0, SIZE, SIZE);
  paint.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
}

export default function FounderPhoto() {
  const [url, setUrl] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/founder-photo').then((photo) => setUrl(photo.url), (e) => setError(e.message));
  }, []);

  const choose = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    let photo;
    try {
      photo = await squareJpeg(file);
    } catch {
      return setError('Bu rasm ochilmadi. JPG yoki PNG tanlang.');
    }
    try {
      setUrl((await api('/founder-photo', 'PUT', photo)).url);
    } catch (e) {
      setError(e.message);
    }
  };
  const remove = () => api('/founder-photo', 'DELETE').then(() => setUrl(''), (e) => setError(e.message));

  return (
    <div className="line">
      {url && <img className="founder-photo" src={url} alt="Asoschining rasmi" width="56" height="56" />}
      <label className="button file">
        {url ? 'Boshqa rasm' : 'Asoschining rasmini tanlash'}
        <input type="file" accept="image/*" onChange={choose} />
      </label>
      {url && <button type="button" onClick={remove}>Rasmni olib tashlash</button>}
      {!url && <span className="muted">Ismi yozilgandan keyin sahifada ko'rinadi. Rasmdagi odam rozi bo'lsin.</span>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
