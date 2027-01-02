import { useEffect, useState } from 'react';
import { api, money } from './api.js';
import FounderPhoto from './FounderPhoto.jsx';

const digits = (text) => text.replace(/\D/g, '').slice(0, 16);
const groups = (text) => digits(text).replace(/(\d{4})(?=\d)/g, '$1 ');

const CONTACTS = [
  ['hours', 'Ish vaqti', 'Du 10:00–22:00, Se–Ya 10:00–23:00'],
  ['address', 'Manzil', "ko'cha, uy, mo'ljal"],
  ['phone', 'Telefon', '+998 90 123 45 67'],
  ['instagram', 'Instagram', '@sushiwok'],
  ['telegram', 'Telegram kanal', '@sushiwok'],
];
const LINKS = [['paymeLink', 'Payme', 'https://payme.uz/...'], ['clickLink', 'Click', 'https://my.click.uz/...']];
const contactsOf = (settings) => Object.fromEntries(CONTACTS.map(([key]) => [key, settings[key]]));

const NUMBERS = [
  ['foundedYear', 'Nechanchi yilda ochilgan', 2019],
  ['servedCount', 'Nechta kishiga xizmat qilingan', 1000],
  ['deliveredCount', 'Nechta kishiga yetkazilgan', 500],
  ['googleRating', 'Google xaritadagi baho', 4.2],
  ['googleCount', 'Google baholari soni', 15],
  ['googleFive', 'Shundan 5 yulduzlisi', 10],
];
const aboutOf = ({ halal, founder, reviews, ...settings }) => ({
  halal, founder, reviews, ...Object.fromEntries(NUMBERS.map(([key]) => [key, settings[key] || ''])),
});

/** What only the admin may set: delivery price, card, the restaurant's place. */
export default function Settings({ onPlaced }) {
  const [settings, setSettings] = useState(null);
  const [delivery, setDelivery] = useState({ perKm: '', maxKm: '' });
  const [card, setCard] = useState({ cardNumber: '', cardHolder: '' });
  const [links, setLinks] = useState({ paymeLink: '', clickLink: '' });
  const [contacts, setContacts] = useState(null);
  const [about, setAbout] = useState(null);
  const [place, setPlace] = useState('');
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');

  const show = (saved) => {
    setSettings(saved);
    setDelivery({ perKm: saved.deliveryPerKm, maxKm: saved.deliveryMaxKm });
    setCard({ cardNumber: groups(saved.cardNumber), cardHolder: saved.cardHolder });
    setLinks({ paymeLink: saved.paymeLink, clickLink: saved.clickLink });
    setContacts(contactsOf(saved));
    setAbout(aboutOf(saved));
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
    if (!found) return setError('Koordinatani 40.7821, 72.3442 kabi yozing.');
    save({ lat: Number(found[1]), lon: Number(found[2]) });
  };

  const useHere = () =>
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => save({ lat: coords.latitude, lon: coords.longitude }),
      () => setError("Joylashuvni olib bo'lmadi. Brauzerda ruxsat bering yoki koordinatani yozing."),
      { enableHighAccuracy: true, timeout: 15000 },
    );

  if (!settings) return error && <p className="error" role="alert">{error}</p>;
  const { deliveryPaid, deliveryPerKm, deliveryMaxKm, lat, lon } = settings;
  const cardChanged =
    digits(card.cardNumber) !== settings.cardNumber || card.cardHolder !== settings.cardHolder;
  const linksChanged = LINKS.some(([key]) => links[key].trim() !== settings[key]);
  const contactsChanged = CONTACTS.some(([key]) => contacts[key].trim() !== settings[key]);
  const aboutTyped = {
    halal: about.halal, founder: about.founder.trim(), reviews: about.reviews.trim(),
    ...Object.fromEntries(NUMBERS.map(([key]) => [key, Number(about[key])])),
  };
  const aboutChanged = Object.keys(aboutTyped).some((key) => aboutTyped[key] !== settings[key]);
  const typed = { deliveryPerKm: Number(delivery.perKm), deliveryMaxKm: Number(delivery.maxKm) };

  return (
    <section className="panel delivery">
      <div className="line">
        <label className="switch">
          <input
            type="checkbox" role="switch" checked={deliveryPaid}
            onChange={() => save({ deliveryPaid: !deliveryPaid })}
          />
          <span>Yetkazib berish: <b>{deliveryPaid ? `1 km = ${money(deliveryPerKm)}` : 'bepul'}</b></span>
        </label>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save(typed);
          }}
        >
          <label>
            1 km narxi, so'm
            <input
              type="number" min="1" step="1" required
              value={delivery.perKm} onChange={(e) => setDelivery({ ...delivery, perKm: e.target.value })}
            />
          </label>
          <label>
            Eng uzog'i, km
            <input
              type="number" min="1" max="500" step="1" required
              value={delivery.maxKm} onChange={(e) => setDelivery({ ...delivery, maxKm: e.target.value })}
            />
          </label>
          {(typed.deliveryPerKm !== deliveryPerKm || typed.deliveryMaxKm !== deliveryMaxKm) && <button>Saqlash</button>}
        </form>
      </div>
      <form
        className="line"
        onSubmit={(event) => {
          event.preventDefault();
          save(card);
        }}
      >
        <span>
          Karta: <b>{settings.cardNumber ? "mijozga ko'rinadi" : "yo'q"}</b>
        </span>
        <input
          inputMode="numeric" placeholder="0000 0000 0000 0000" aria-label="Karta raqami" autoComplete="off"
          value={card.cardNumber} onChange={(e) => setCard({ ...card, cardNumber: groups(e.target.value) })}
        />
        <input
          placeholder="Karta egasi" aria-label="Karta egasi" autoComplete="off" maxLength={60}
          value={card.cardHolder} onChange={(e) => setCard({ ...card, cardHolder: e.target.value })}
        />
        {cardChanged && <button>Kartani saqlash</button>}
      </form>
      <form
        className="contacts links"
        onSubmit={(event) => {
          event.preventDefault();
          save(links);
        }}
      >
        <p>Payme va Click to'lov havolasi. Qo'yilsa, savatchada tugmasi chiqadi. Pul tushganini chek bo'yicha o'zingiz tekshirasiz.</p>
        {LINKS.map(([key, name, example]) => (
          <label key={key}>
            {name}: <b>{settings[key] ? "mijozga ko'rinadi" : "yo'q"}</b>
            <input
              type="url" placeholder={example} autoComplete="off" maxLength={500}
              value={links[key]} onChange={(e) => setLinks({ ...links, [key]: e.target.value })}
            />
          </label>
        ))}
        {linksChanged && <button>Havolani saqlash</button>}
      </form>
      <form
        className="contacts"
        onSubmit={(event) => {
          event.preventDefault();
          save(contacts);
        }}
      >
        <p>
          Bot mijozlarga shularni o'zi aytadi. Hammasi Instagram uchun{' '}
          <a href="/jump-link?til=uz" target="_blank" rel="noreferrer">havolalar sahifasida</a> ham ko'rinadi.
        </p>
        {CONTACTS.map(([key, label, example]) => (
          <label key={key}>
            {label}
            <input
              placeholder={`Masalan: ${example}`} maxLength={200}
              value={contacts[key]} onChange={(e) => setContacts({ ...contacts, [key]: e.target.value })}
            />
          </label>
        ))}
        {contactsChanged && <button>Saqlash</button>}
      </form>
      <form
        className="contacts"
        onSubmit={(event) => {
          event.preventDefault();
          save(aboutTyped);
        }}
      >
        <p>«Biz haqimizda»: havolalar sahifasida ko'rinadi. Faqat haqiqiy ma'lumotni yozing, bo'sh qolgani ko'rinmaydi.</p>
        <label>
          Asoschisi
          <input
            placeholder="Ismi" maxLength={60} autoComplete="off"
            value={about.founder} onChange={(e) => setAbout({ ...about, founder: e.target.value })}
          />
        </label>
        {NUMBERS.map(([key, label, example]) => (
          <label key={key}>
            {label}
            <input
              type="number" min="0" step={key === 'googleRating' ? 0.1 : 1} placeholder={`Masalan: ${example}`}
              value={about[key]} onChange={(e) => setAbout({ ...about, [key]: e.target.value })}
            />
          </label>
        ))}
        <label className="switch">
          <input
            type="checkbox" role="switch" checked={about.halal}
            onChange={(e) => setAbout({ ...about, halal: e.target.checked })}
          />
          Mahsulotlar halol
        </label>
        <label className="wide">
          Haqiqiy otzivlar, har biri alohida qatorda. 5 yulduzdan kam bo'lsa, ismidan keyin yozing: Ali (4). Yozgan odam rozi bo'lsin.
          <textarea
            rows={4} placeholder="Ismi: otziv matni va Google havolasi"
            value={about.reviews} onChange={(e) => setAbout({ ...about, reviews: e.target.value })}
          />
        </label>
        {aboutChanged && <button>Saqlash</button>}
      </form>
      <FounderPhoto />
      <div className="line">
        {lat === null ? (
          <b className="unpaid">Restoran joyini belgilang! Shungacha yetkazish narxi hisoblanmaydi.</b>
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
            placeholder="yoki 40.7821, 72.3442" aria-label="Koordinata"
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
