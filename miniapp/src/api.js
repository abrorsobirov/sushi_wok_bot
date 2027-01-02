import { currentLanguage, t } from './i18n.js';
import { telegram } from './telegram.js';

export async function api(path, body) {
  // A file goes as it is.
  const isFile = body instanceof Blob;
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        'Content-Type': isFile ? body.type : 'application/json',
        'X-Telegram-Init-Data': telegram?.initData ?? '',
        'X-Language': currentLanguage(),
        'ngrok-skip-browser-warning': '1',
      },
      body: isFile ? body : body && JSON.stringify(body),
    });
  } catch {
    throw new Error(t("Internet aloqasi yo'q. Qayta urinib ko'ring."));
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(data?.error ?? t("Server javob bermadi. Qayta urinib ko'ring."));
  }
  return data;
}

export const paymentName = (id) =>
  ({ naqd: t('Naqd'), payme: 'Payme', click: 'Click', karta: t("Kartaga o'tkazma") })[id];

const digits = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
/** What is paid: the restaurant takes so'm. */
export const som = (n) => `${digits(n)} ${t("so'm")}`;

let currency = 'uzs';
let dollar = null;
/** Called before the app draws prices. rate is the so'm in a dollar, or null if it isn't known. */
export function setCurrency(next, rate) {
  currency = next;
  dollar = rate;
}
export const hasDollars = () => dollar !== null;
export const currentCurrency = () => (currency === 'usd' && hasDollars() ? 'usd' : 'uzs');
/** A price in the currency the customer chose. */
export const money = (n) => (currentCurrency() === 'usd' ? `$${(n / dollar).toFixed(2)}` : som(n));

export const cardDigits = (number) => number.replace(/(\d{4})(?=\d)/g, '$1 ');

/** Gathers the sizes of each dish: [{ key, name, category, options: [product, …] }, …]. */
export function toDishes(products) {
  const dishes = new Map();
  for (const p of products) {
    const key = `${p.category}|${p.name}`;
    if (!dishes.has(key)) dishes.set(key, { ...p, key, options: [] });
    dishes.get(key).options.push(p);
  }
  return [...dishes.values()];
}

/** [[category, dishes], …] in menu order. */
export function toSections(dishes) {
  const sections = new Map();
  for (const d of dishes) sections.set(d.category, [...(sections.get(d.category) ?? []), d]);
  return [...sections];
}

export const sectionId = (category) => `bolim-${category.toLowerCase().replace(/[^a-z]+/g, '-')}`;

export const ingredients = (product) =>
  product.description.split(',').map((s) => s.trim()).filter(Boolean);
