import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { api } from '../api.js';
import { t } from '../i18n.js';
import Icon from './Icon.jsx';

const ANDIJAN = { lat: 40.7821, lon: 72.3442 };

/**
 * A full-screen map. The pin stays in the middle and the customer moves the map under it.
 * It opens at the typed address if that can be found.
 */
export default function MapPicker({ address, start, onPick, onClose }) {
  const box = useRef(null);
  const map = useRef(null);
  const [hint, setHint] = useState(t('Xaritani suring: belgi kerakli uy ustida tursin.'));

  useEffect(() => {
    const { lat, lon } = start ?? ANDIJAN;
    map.current = L.map(box.current, { zoomControl: false }).setView([lat, lon], start ? 15 : 13);
    map.current.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map.current);
    let closed = false;
    let moved = false;
    map.current.on('dragstart', () => { moved = true; });
    const search = async () => {
      setHint(t('Qidiryapmiz…'));
      const { place } = await api('/places', { text: address }).catch(() => ({ place: null }));
      if (closed) return;
      if (place && !moved) map.current.setView([place.lat, place.lon], 17);
      setHint(place && !moved
        ? t("Topildi: {name}. Belgi aniq uy ustida tursin, kerak bo'lsa xaritani suring.", { name: place.name })
        : moved
          ? t('Xaritani suring: belgi kerakli uy ustida tursin.')
          : t('Bu manzil topilmadi. Xaritani suring: belgi kerakli uy ustida tursin.'));
    };
    if (address.trim().length > 2) search();
    return () => {
      closed = true;
      map.current.remove();
    };
  }, []);

  const pick = () => {
    const { lat, lng } = map.current.getCenter().wrap();
    onPick({ lat: Number(lat.toFixed(6)), lon: Number(lng.toFixed(6)) });
  };

  return (
    <div className="map" role="dialog" aria-modal="true" aria-label={t('Manzilni xaritada topish')}>
      <div className="map-box" ref={box} />
      <svg className="map-pin" width="44" height="56" viewBox="0 0 44 56" aria-hidden="true">
        <path d="M22 55C22 55 42 34 42 21A20 20 0 1 0 2 21C2 34 22 55 22 55Z" fill="#111214" stroke="#e3b963" strokeWidth="2" />
        <circle cx="22" cy="21" r="7" fill="#e3b963" />
      </svg>
      <p className="map-hint" role="status">{hint}</p>
      <button type="button" className="close" aria-label={t('Yopish')} onClick={onClose}><Icon name="close" /></button>
      <button type="button" className="button map-done" onClick={pick}>{t('Shu yerga yetkazing')}</button>
    </div>
  );
}
