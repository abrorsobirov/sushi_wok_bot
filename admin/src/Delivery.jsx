import { useEffect, useState } from 'react';
import { api, money } from './api.js';

/** Delivery price and the restaurant's place, which distances are measured from. */
export default function Delivery({ onPlaced }) {
  const [settings, setSettings] = useState(null);
  const [fee, setFee] = useState('');
  const [place, setPlace] = useState('');
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');

  const show = (saved) => {
    setSettings(saved);
    setFee(saved.deliveryFee || '');
    setError('');
  };
  useEffect(() => {
    api('/settings').then(show, (e) => setError(e.message));
  }, []);

  const save = async (changes) => {
    try {
      show(await api('/settings', 'PATCH', changes));
      if ('lat' in changes) {
        setEditing(false);
        onPlaced();
      }
    } catch (e) {
      setError(e.message);
    }
  };

  const savePlace = (event) => {
    event.preventDefault();
    const found = place.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
    if (!found) return setError('Koordinatani 41.3111, 69.2797 kabi yozing.');
    save({ lat: Number(found[1]), lon: Number(found[2]) });
  };

  const useHere = () =>
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => save({ lat: coords.latitude, lon: coords.longitude }),
      () => setError("Joylashuvni olib bo'lmadi. Brauzerda ruxsat bering yoki koordinatani yozing."),
      { enableHighAccuracy: true, timeout: 15000 },
    );

  if (!settings) return error && <p className="error" role="alert">{error}</p>;
  const { deliveryPaid, deliveryFee, lat, lon } = settings;
  const typed = Number(fee || 0);

  return (
    <section className="delivery">
      <div className="line">
        <label className="switch">
          <input
            type="checkbox" role="switch" checked={deliveryPaid}
            onChange={() => save({ deliveryPaid: !deliveryPaid, ...(!deliveryPaid && { deliveryFee: typed }) })}
          />
          <span>Yetkazib berish: <b>{deliveryPaid ? `pullik, ${money(deliveryFee)}` : 'bepul'}</b></span>
        </label>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save({ deliveryFee: typed });
          }}
        >
          <input
            type="number" min="0" step="1" placeholder="Narxi, so'm" aria-label="Yetkazish narxi, so'm"
            value={fee} onChange={(e) => setFee(e.target.value)}
          />
          {typed !== deliveryFee && <button>Narxni saqlash</button>}
        </form>
      </div>
      <div className="line">
        {lat === null ? (
          <span>Restoran joyi belgilanmagan, shuning uchun masofa ko'rinmaydi.</span>
        ) : (
          <span>
            Restoran joyi:{' '}
            <a href={`https://maps.google.com/?q=${lat},${lon}`} target="_blank" rel="noreferrer">xaritada</a>
          </span>
        )}
        {!editing && <button onClick={() => setEditing(true)}>{lat === null ? 'Belgilash' : "O'zgartirish"}</button>}
      </div>
      {editing && (
        <form className="line" onSubmit={savePlace}>
          <button type="button" className="primary" onClick={useHere}>Men hozir restorandaman</button>
          <input
            placeholder="yoki 41.3111, 69.2797" aria-label="Koordinata"
            value={place} onChange={(e) => setPlace(e.target.value)}
          />
          <button>Saqlash</button>
          <button type="button" onClick={() => setEditing(false)}>Bekor qilish</button>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
