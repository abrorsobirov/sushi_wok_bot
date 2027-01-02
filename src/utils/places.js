const ANDIJAN = { lat: 40.7821, lon: 72.3442 };
const TIMEOUT_MS = 5000;

/** The address as written, then the street with its house, then the street alone. Flats and entrances confuse the search. */
export function searches(text) {
  const clean = text.replace(/\s+/g, ' ').trim();
  const street = clean.split(',')[0].trim();
  const house = clean.match(/^(.*?\p{L}{3}.*?[\s,]+\d+\p{L}?)(?=[\s,]|$)/u)?.[1];
  return [...new Set([clean, house, street.replace(/[\s,]+\d.*$/, '')])].filter((s) => s?.length > 2);
}

/**
 * Finds an address near the restaurant in OpenStreetMap: { lat, lon, name }, or null.
 * Only the address is sent, never who asks. https://operations.osmfoundation.org/policies/nominatim/
 */
export async function findPlace(text, { lat, lon }) {
  const middle = lat === null ? ANDIJAN : { lat, lon };
  const box = [middle.lon - 0.16, middle.lat + 0.12, middle.lon + 0.16, middle.lat - 0.12].map((n) => n.toFixed(4)).join(',');
  for (const [i, q] of searches(text).entries()) {
    if (i) await new Promise((resolve) => setTimeout(resolve, 1000)); // They allow one search a second.
    const query = new URLSearchParams({
      q, format: 'jsonv2', limit: '1', countrycodes: 'uz', viewbox: box, bounded: '1', 'accept-language': 'uz',
    });
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${query}`, {
      headers: { 'User-Agent': 'restaurant-delivery-app/1.0' }, signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Qidiruv ${response.status} qaytardi`);
    const [found] = await response.json();
    if (found) {
      return { lat: Number(found.lat), lon: Number(found.lon), name: found.display_name.split(', ').slice(0, 2).join(', ') };
    }
  }
  return null;
}
