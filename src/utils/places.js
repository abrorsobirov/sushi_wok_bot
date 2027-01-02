import config from '../config/default.js';

const ANDIJAN = { lat: 40.7821, lon: 72.3442 };
const LAT_SPAN = 0.12; // About 13 km each way.
const LON_SPAN = 0.16;
const TIMEOUT_MS = 5000;

const LATIN = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '',
  ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h',
};
const latin = (text) => text.toLowerCase().replace(/[а-яёўқғҳ]/g, (letter) => LATIN[letter]);
// Words that any address may have, so they say nothing about the street.
const GENERAL = /^(andi[jz]|ko.?cha|kuch|uli[tc]|street|prosp|shoh|shox|dom$|uy$|kvart|xona|mahal|massiv|mikro|shah|sha[xh]r)/;

/** The street's name must be in the address: a search may answer with another street's house of the same number. */
function namesStreet(text, road) {
  const name = latin(road).replace(/[^a-z]/g, '');
  return latin(text).split(/[^a-z'‘’ʻ`]+/).map((word) => word.replace(/[^a-z]/g, ''))
    .some((word) => word.length > 3 && !GENERAL.test(word) && name.includes(word.slice(0, 6)));
}

/** The address as written, then only its street and house: flats and entrances confuse the search. */
export function searches(text) {
  const spaced = text.replace(/\s+/g, ' ').trim();
  // The map's street names are in Latin letters.
  const clean = /[а-яё]/i.test(spaced) ? latin(spaced.replace(/(^|[\s,])(улица|ул\.?|г\.|город)(?=[\s,])/gi, '$1')).replace(/\s+/g, ' ').trim() : spaced;
  const house = clean.match(/^(.*?\p{L}{3}.*?[\s,]+\d+\p{L}?)(?=[\s,]|$)/u)?.[1];
  return [...new Set([clean, house])].filter((s) => s?.length > 2);
}

async function getJson(url, params, headers) {
  const response = await fetch(`${url}?${new URLSearchParams(params)}`, {
    headers, signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Manzil qidiruvi ${response.status} qaytardi`);
  return response.json();
}

/** Google's answer as a place, or null unless it found the very house. */
export function googlePlace({ results: [found] = [] }) {
  const exact = ['ROOFTOP', 'RANGE_INTERPOLATED'].includes(found?.geometry.location_type) && !found.partial_match;
  if (!exact) return null;
  const { lat, lng: lon } = found.geometry.location;
  return { lat, lon, name: found.formatted_address.split(', ').slice(0, 2).join(', '), source: 'Google Maps' };
}

/** OpenStreetMap's answer as a place, or null unless it found the very house. */
export function openPlace([found], text) {
  const { house_number: house, road } = found?.address ?? {};
  // It may answer with another house on the way, or with a shop named after the street.
  if (!house || !road || !namesStreet(text, road)) return null;
  if (!new RegExp(`(^|\\D)${house.match(/^\d*/)[0] || 'x'}(\\D|$)`).test(text)) return null;
  return { lat: Number(found.lat), lon: Number(found.lon), name: `${road}, ${house}`, source: '© OpenStreetMap' };
}

async function askGoogle(text, middle) {
  const data = await getJson('https://maps.googleapis.com/maps/api/geocode/json', {
    address: `${text}, Andijon`,
    components: 'country:UZ',
    bounds: `${middle.lat - LAT_SPAN},${middle.lon - LON_SPAN}|${middle.lat + LAT_SPAN},${middle.lon + LON_SPAN}`,
    language: 'uz',
    key: config.googleMapsKey,
  });
  if (!['OK', 'ZERO_RESULTS'].includes(data.status)) throw new Error(`Google: ${data.status}`);
  return googlePlace(data);
}

/** Free, for light use: https://operations.osmfoundation.org/policies/nominatim/ */
async function askOpenStreetMap(text, middle) {
  const box = [middle.lon - LON_SPAN, middle.lat + LAT_SPAN, middle.lon + LON_SPAN, middle.lat - LAT_SPAN];
  for (const [i, q] of searches(text).entries()) {
    if (i) await new Promise((resolve) => setTimeout(resolve, 1000)); // They allow one search a second.
    const place = openPlace(await getJson('https://nominatim.openstreetmap.org/search', {
      q, format: 'jsonv2', addressdetails: 1, limit: 1, countrycodes: 'uz',
      viewbox: box.join(','), bounded: 1, 'accept-language': 'uz',
    }, { 'User-Agent': 'restaurant-delivery-app/1.0' }), q);
    if (place) return place;
  }
  return null;
}

/**
 * Finds a typed address in the city: { lat, lon, name, source }, or null if the very house isn't found,
 * since a price for the wrong place is worse than none. Only the address is sent, never who asks.
 */
export async function findPlace(text, { lat, lon }) {
  if (!/\d/.test(text)) return null; // Without a house there is no exact place.
  const middle = lat === null ? ANDIJAN : { lat, lon };
  const place = await (config.googleMapsKey ? askGoogle : askOpenStreetMap)(text, middle);
  const inCity = place && Math.abs(place.lat - middle.lat) < LAT_SPAN && Math.abs(place.lon - middle.lon) < LON_SPAN;
  return inCity ? place : null;
}
