// Saves Andijan's streets and houses from OpenStreetMap to src/data/addresses.json.
// Run it when the map has grown: node scripts/addresses.js
// The data is © OpenStreetMap contributors, under the ODbL: https://www.openstreetmap.org/copyright
import { mkdirSync, writeFileSync } from 'node:fs';
import { distanceKm } from '../src/utils/distance.js';

const BOX = '40.70,72.24,40.86,72.45';
const QUERY = `[out:json][timeout:90];
(way["highway"]["name"](${BOX});nwr["addr:housenumber"](${BOX});
nwr["place"~"^(neighbourhood|suburb|quarter|village|hamlet)$"]["name"](${BOX}););
out tags geom;`;
const STEP_KM = 0.15;

const response = await fetch('https://overpass-api.de/api/interpreter', {
  method: 'POST', body: new URLSearchParams({ data: QUERY }),
  headers: { 'User-Agent': 'restaurant-delivery-app/1.0' },
});
if (!response.ok) throw new Error(`OpenStreetMap ${response.status} qaytardi`);
const { elements, remark } = await response.json();
if (remark) throw new Error(remark);

const point = ({ lat, lon }) => [Number(lat.toFixed(4)), Number(lon.toFixed(4))];
const middle = ({ lat, lon, bounds: b }) =>
  point(b ? { lat: (b.minlat + b.maxlat) / 2, lon: (b.minlon + b.maxlon) / 2 } : { lat, lon });
const isFar = (a) => (b) => distanceKm({ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] }) >= STEP_KM;

const places = new Map();
const placeOf = (name) => {
  if (!places.has(name)) places.set(name, { name, houses: [], points: [] });
  return places.get(name);
};
for (const element of elements) {
  const { tags } = element;
  const house = tags['addr:housenumber'];
  const street = tags['addr:street'] ?? tags['addr:place'] ?? tags['addr:neighbourhood'] ?? tags['addr:suburb'];
  if (house && street) placeOf(street).houses.push([house, ...middle(element)]);
  if (tags.place && tags.name) placeOf(tags.name).points.push(middle(element));
  if (tags.highway && tags.name) {
    const { points } = placeOf(tags.name);
    for (const node of element.geometry) {
      const next = point(node);
      if (points.every(isFar(next))) points.push(next);
    }
  }
}

const list = [...places.values()].sort((a, b) => (a.name < b.name ? -1 : 1));
const file = new URL('../src/data/addresses.json', import.meta.url);
mkdirSync(new URL('.', file), { recursive: true });
writeFileSync(file, `[\n${list.map((p) => JSON.stringify(p)).join(',\n')}\n]\n`);
console.log(`${list.length} ta nom, ${list.reduce((n, p) => n + p.houses.length, 0)} ta uy saqlandi.`);
