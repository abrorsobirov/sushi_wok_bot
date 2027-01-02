import addresses from '../data/addresses.json' with { type: 'json' };
import { distanceKm, pointOf } from './distance.js';

// How far off a price may be when only the street is known, not the house.
const MAX_SPREAD_KM = 2;
const SAME_HOUSE_KM = 0.3;
const GAP_KM = 1.5;
const NEAR_NUMBERS = 20;
const MAX_STREETS = 5;

const LATIN = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '',
  ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h',
};
const latin = (text) => text.toLowerCase().replace(/[а-яёўқғҳ]/g, (letter) => LATIN[letter]).replace(/[‘’ʻʼ`´']/g, '');

// Words that any address may have, so they say nothing about the street.
const GENERAL = new RegExp(`^(${[
  'k[ou]cha(si)?', 'kuch', 'ul', 'ulitsa', 'ulisa', 'street', 'st', 'prosp\\w*', 'pr', 'shoh\\w*', 'shox\\w*', 'sh', 'dom', 'd', 'uy', 'uyi',
  'kv', 'kvartira', 'xonadon', 'xona', 'andi[jz]\\w*', 'g', 'gorod', 'shah[ae]r\\w*', 'viloyati?', 'oblast', 'mahalla(si)?', 'mfy', 'massiv\\w*', 'daha(si)?',
  'im', 'imeni', 'y', 'ya', 'chi', 'nomli', 'uzb\\w*', 'ozb\\w*',
].join('|')})$`);
/** One spelling for the ways people write the same name: Navoiy, Навои; Muqimiy, Мукими. */
const fold = (word) => word
  .replace(/^severn\w*$/, 'shimoliy').replace(/^(\w{4,})sho[hx]$/, '$1')
  .replace(/dj/g, 'j').replace(/ts/g, 's').replace(/q/g, 'k').replace(/x/g, 'h').replace(/[ua]/g, 'o')
  .replace(/iy|yi|y/g, 'i').replace(/(.)\1+/g, '$1');

/** The words of a text with the place where each begins. */
const tokensAt = (text) => [...text.matchAll(/\p{L}[\p{L}‘’ʻʼ`´']*|\d+(?:[\s-]?(?![kmyкмйя])\p{L}(?!\p{L}))?/giu)]
  .map((m) => ({ word: latin(m[0]).replace(/[\s-]/g, ''), at: m.index }))
  // The names of a microdistrict: mikrorayon, kichik daha.
  .filter(({ word }, i, all) => !(/^(da[hx]a|hudud|nohiya)/.test(word) && all[i - 1]?.word === 'kichik'))
  .map((token) => (/^(mikrorayon\w*|mikr|mkr|mkrn|microdistrict|kichik)$/.test(token.word) ? { ...token, word: 'mkr' } : token));
const isNumber = (word) => /^\d/.test(word);
const wordsOf = (name) => tokensAt(name).filter(({ word }) => !GENERAL.test(word)).map(({ word }) => fold(word));

/** "30-uy", "12А" and "12 a" are "30", "12a" and "12a". */
const houseOf = (text) => latin(text).replace(/\s*-?\s*(uy|dom)$/, '').replace(/[\s-]+(?=\p{L}$)/u, '').trim();

const isNear = (a, b, km) => distanceKm({ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] }) <= km;
const areNear = (points, km) => points.every((point) => isNear(points[0], point, km));
const median = (numbers) => numbers.sort((a, b) => a - b)[Math.floor(numbers.length / 2)];

/** False if the points make separate streets that only share a name. */
function isOneStreet(points) {
  const reached = new Set(points.slice(0, 1));
  for (const from of reached) for (const to of points) if (isNear(from, to, GAP_KM)) reached.add(to);
  return reached.size === new Set(points).size;
}

/** The same street in several spellings becomes one: { name, words, houses: Map, points }. */
export function readStreets(list) {
  const streets = new Map();
  for (const { name, houses, points } of list) {
    const words = wordsOf(name);
    if (!words.some((word) => word.length > 1)) continue;
    const key = [...words].sort().join(' ');
    if (!streets.has(key)) streets.set(key, { name, words, houses: new Map(), points: [], known: 0 });
    const street = streets.get(key);
    // The most used spelling is shown.
    if (houses.length + points.length > street.known) {
      street.known = houses.length + points.length;
      street.name = name.replace(/\s+/g, ' ').trim();
    }
    street.points.push(...points, ...houses.map(([, lat, lon]) => [lat, lon]));
    for (const [number, lat, lon] of houses) {
      const house = houseOf(number);
      street.houses.set(house, [...(street.houses.get(house) ?? []), [lat, lon]]);
    }
  }
  for (const street of streets.values()) street.isOne = isOneStreet(street.points);
  return [...streets.values()];
}
const STREETS = readStreets(addresses);

function oneLetterApart(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  const [rest, other] = [a.slice(i), b.slice(i)];
  return rest.slice(1) === other.slice(1) || rest.slice(1) === other || rest === other.slice(1);
}

const isSame = (word, typed) => word === typed || (!isNumber(word) && typed.length > 2 && (
  word.startsWith(typed) || (word.length > 4 && (typed.startsWith(word) || oneLetterApart(word, typed)))));

/** How well a street fits the typed words: { street, used, size, rest, sure }, or null. */
function fit(street, typed) {
  const used = new Set();
  let size = 0;
  let rest = 0;
  let sure = true;
  street.words.forEach((word, k) => {
    // In "4-mikrorayon 12" only the number in front is the street's.
    const isBeside = (i) => (street.words[k + 1]
      ? typed[i + 1] && isSame(street.words[k + 1], typed[i + 1].fold)
      : !k || (i > 0 && isSame(street.words[k - 1], typed[i - 1].fold)));
    const at = typed.findIndex((t, i) => !used.has(i) && isSame(word, t.fold) && (!isNumber(word) || isBeside(i)));
    if (at < 0) {
      rest += word.length;
      if (isNumber(word)) sure = false;
    } else {
      used.add(at);
      size += word === typed[at].fold ? word.length + 1 : Math.min(word.length, typed[at].fold.length) * (word.startsWith(typed[at].fold) ? 1 : 0.6);
    }
  });
  // A number alone names no street.
  const named = [...used].some((i) => !isNumber(typed[i].fold) && typed[i].fold.length > 2);
  // A few first letters are enough to suggest a street, not to price it.
  const whole = street.words.some((word) => !isNumber(word)
    && [...used].some((i) => isSame(word, typed[i].fold) && typed[i].fold.length >= word.length * 0.7));
  return named ? { street, used, size, rest, sure: sure && whole } : null;
}

const middleOf = (points) => {
  const middle = [median(points.map((p) => p[0])), median(points.map((p) => p[1]))];
  return points.every((point) => isNear(middle, point, MAX_SPREAD_KM)) ? middle : null;
};

/** The point to measure to: the very house, the next houses, or the middle of a short street. */
function pointIn({ houses, points, isOne }, house) {
  const number = Number.parseInt(house, 10);
  const same = houses.get(house) ?? houses.get(String(number));
  // The map may have one number in several parts of a street.
  if (same) {
    const exact = isOne && houses.has(house) && areNear(same, SAME_HOUSE_KM);
    return { point: exact ? same[0] : middleOf(same), exact };
  }
  if (!isOne) return { point: null };
  const near = [...houses].filter(([, at]) => areNear(at, SAME_HOUSE_KM))
    .map(([h, [point]]) => ({ point, gap: Math.abs(Number.parseInt(h, 10) - number) }))
    .filter(({ gap }) => gap <= NEAR_NUMBERS).sort((a, b) => a.gap - b.gap)[0];
  return { point: near?.point ?? middleOf(points), exact: false };
}

// Addresses are known for Andijan alone. Another town has streets of the same names: "Namangan, Navoiy 5".
const OTHER_TOWN = new RegExp(`(?<!\\b(ul|ulisa|street)\\W+)\\b(${[
  'namangan', 'f[ae]rg[ao]na', 't[ao]shkent', 'samar[qk]and', 'bu[xh][ao]r[ao]', '[qk]o[qk][ao]nd?', 'margi?l[ao]n', 'jizz?ax', 'sirdaryo', 'guliston',
  'qarshi', 'termiz', 'urgench', 'xiva', 'nukus', 'asaka', 'sh[ao]hrixon', 'xon[ao]bod', 'marhamat', 'qorasuv', 'paxtaobod', 'chust', 'pop',
].join('|')})(?!\\w*\\W+(k[ou]ch|ul|street|tor|shoh|prosp))\\w*`);

/**
 * Finds a typed address: { place, streets, house }.
 * place is { lat, lon, name, exact } or null; with exact false it is near the house, not at it.
 * streets are the names to choose from when it isn't clear which one is meant; house is the rest of the address.
 */
export function findPlace(text, streets = STREETS) {
  if (OTHER_TOWN.test(latin(text))) return { place: null, streets: [], house: '' };
  const typed = tokensAt(text).filter(({ word }) => !GENERAL.test(word)).map((token) => ({ ...token, fold: fold(token.word) }));
  const fits = streets.map((street) => fit(street, typed)).filter(Boolean)
    .sort((a, b) => b.size - a.size || a.rest - b.rest || b.street.points.length - a.street.points.length);
  if (!fits.length) return { place: null, streets: [], house: '' };
  const names = fits.filter(({ size }) => size > fits[0].size * 0.7).slice(0, MAX_STREETS).map(({ street }) => street.name);
  const houseIn = ({ used }) => typed.find(({ fold: f }, i) => !used.has(i) && isNumber(f));
  const unclear = { place: null, streets: names, house: text.slice(houseIn(fits[0])?.at ?? text.length) };
  // A short name may be a street of its own or a part of a longer one: Fitrat, Abdurauf Fitrat.
  const best = fits.filter(({ size, sure }) => sure && size === fits[0].size);
  if (!best.length || !houseIn(best[0])) return unclear;
  const withHouse = best.filter((f) => f.street.houses.get(houseIn(f).word));
  const chosen = [withHouse.filter(({ rest }) => !rest), withHouse, best.filter(({ rest }) => !rest), best]
    .find((list) => list.length === 1)?.[0];
  if (!chosen) return unclear;
  const house = houseIn(chosen).word;
  const found = pointIn(chosen.street, house);
  if (!found.point) return { place: null, streets: [], house: '' };
  const [lat, lon] = found.point;
  return { place: { lat, lon, name: `${chosen.street.name}, ${house}`, exact: found.exact }, streets: [], house: '' };
}

/** True if an order's point was taken from its street, since the map doesn't have the house. */
export function isRoughPlace(location) {
  const point = pointOf(location);
  const { place } = point ? findPlace(location.slice(0, location.lastIndexOf(' '))) : {};
  return Boolean(place && !place.exact && place.lat === point.lat && place.lon === point.lon);
}
