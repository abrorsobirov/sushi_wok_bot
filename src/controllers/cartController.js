import config from '../config/default.js';
import { BadRequest } from '../middlewares/auth.middleware.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { deliveryType, Settings } from '../models/Settings.js';
import { User } from '../models/User.js';
import { distanceKm, pointOf } from '../utils/distance.js';
import { findPlace } from '../utils/places.js';
import { dollarRate } from '../utils/rate.js';
import { isManual, isOffered, paymentLinks } from '../utils/payments.js';
import { LANGUAGES, sizeIn } from '../utils/i18n.js';
import { changeLanguage, confirmOrder } from './botController.js';
import { invoiceLink } from './paymentController.js';
import { notifyStaff } from './staffController.js';

export async function getMe(req, res) {
  const user = await User.save(req.telegramUser.id, { name: req.telegramUser.name, username: req.telegramUser.username });
  res.json({ name: user.name, phone: user.phone, language: user.language });
}

export async function setLanguage(req, res) {
  const { language } = req.body ?? {};
  if (!LANGUAGES.includes(language)) throw new BadRequest("Noto'g'ri til.");
  // The choice may be the first thing a new customer does.
  await User.save(req.telegramUser.id, { name: req.telegramUser.name, username: req.telegramUser.username });
  await changeLanguage(req.telegramUser.id, language);
  res.json({ ok: true });
}

export async function getProducts(req, res) {
  const [products, settings, dollar] = await Promise.all([Product.all(), Settings.get(), dollarRate()]);
  const upsell = products.find((p) => p.name === config.upsellName);
  res.json({
    products,
    dollar,
    upsellId: upsell?.id ?? null,
    delivery: {
      type: deliveryType(settings),
      perKm: settings.deliveryPerKm,
      restaurant: settings.lat === null ? null : { lat: settings.lat, lon: settings.lon },
    },
    payments: Object.keys(config.paymentTokens),
    links: paymentLinks(settings),
    card: settings.cardNumber
      ? { number: settings.cardNumber, holder: settings.cardHolder }
      : null,
  });
}

const MIN_KM = 1;

/**
 * What delivery to this point costs: { km, fee }.
 * Without a point or the restaurant's place km is null, and then the cashier writes the price.
 */
export function quoteDelivery(settings, point) {
  const type = deliveryType(settings);
  if (!point || settings.lat === null) return { km: null, fee: 0 };
  // The same rounding as staff see, so that the customer can check the price.
  const km = Number(distanceKm(settings, point).toFixed(1));
  const fee = type === 'km' ? Math.round((Math.max(km, MIN_KM) * settings.deliveryPerKm) / 100) * 100 : 0;
  return { km, fee };
}

const isPoint = (lat, lon) =>
  Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

/**
 * Prices delivery to a shared point or to a typed address.
 * Answers { found: false, streets, house } if the address isn't known: the order can still be placed.
 */
export async function getDelivery(req, res) {
  const { lat, lon, text } = req.body ?? {};
  const settings = await Settings.get();
  const { place, ...choice } = isPoint(lat, lon)
    ? { place: { lat, lon, exact: true } }
    : findPlace(String(text ?? '').trim().slice(0, 300));
  if (!place) return res.json({ found: false, ...choice });
  res.json({ found: true, ...place, ...quoteDelivery(settings, place) });
}

export async function getOrders(req, res) {
  // Which member of staff wrote the price is not the customer's business.
  res.json((await Order.ofUser(req.telegramUser.id)).map(({ feeBy, ...order }) => order));
}

export function parseOrder(body) {
  const { items, phone, address, comment, lat, lon, payment = 'naqd' } = body ?? {};
  if (!Array.isArray(items) || !items.length || items.length > 50) {
    throw new BadRequest("Savatcha bo'sh.");
  }
  const quantities = new Map();
  for (const item of items) {
    const valid = Number.isInteger(item?.id) && Number.isInteger(item.qty) && item.qty > 0;
    if (!valid || item.qty > 50 || quantities.has(item.id)) {
      throw new BadRequest("Savatchada xatolik bor. Uni qayta to'ldiring.");
    }
    quantities.set(item.id, item.qty);
  }
  if (!['naqd', 'karta', 'payme', 'click'].includes(payment)) {
    throw new BadRequest("Bu to'lov turi hozir ishlamayapti. Naqd to'lovni tanlang.");
  }
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 15) {
    throw new BadRequest("Telefon raqamini to'liq yozing, masalan +998901234567.");
  }
  const text = typeof address === 'string' ? address.trim().slice(0, 300) : '';
  const hasPoint = isPoint(lat, lon);
  if (!text && !hasPoint) throw new BadRequest('Manzilni yozing.');
  const place = hasPoint ? { lat, lon } : findPlace(text).place;
  const point = place ? `https://maps.google.com/?q=${place.lat},${place.lon}` : '';
  return {
    quantities, payment, phone: `+${digits}`,
    location: [text, point].filter(Boolean).join(' '),
    comment: typeof comment === 'string' ? comment.trim().slice(0, 300) : '',
  };
}

const fullName = (name, size) => [name, size].filter(Boolean).join(', ');

export async function createOrder(req, res) {
  const { quantities, payment, phone, location, comment } = parseOrder(req.body);
  // Prices always come from the database, never from the app.
  const [products, settings] = await Promise.all([
    Product.byIds([...quantities.keys()]), Settings.get(),
  ]);
  if (products.length !== quantities.size) {
    throw new BadRequest("Ba'zi taomlar endi menyuda yo'q. Savatchani yangilang.");
  }
  const items = products.map((p) => ({
    id: p.id, name: fullName(p.name, p.size), price: p.newPrice, qty: quantities.get(p.id),
    names: {
      ru: fullName(p.nameRu || p.name, sizeIn('ru', p.size)), en: fullName(p.nameEn || p.name, sizeIn('en', p.size)),
    },
  }));
  if (!isOffered(payment, settings)) {
    throw new BadRequest("Bu to'lov turi hozir ishlamayapti. Naqd to'lovni tanlang.");
  }
  const { fee } = quoteDelivery(settings, pointOf(location));
  const feePending = deliveryType(settings) !== 'bepul' && !fee;
  const total = items.reduce((sum, i) => sum + i.price * i.qty, fee);
  // The customer must never pay a sum other than the one they saw.
  if (req.body.total !== total) {
    throw new BadRequest("Narxlar o'zgardi. Menyuni yangilab, jami summani tekshiring.");
  }
  const user = await User.save(req.telegramUser.id, { name: req.telegramUser.name, username: req.telegramUser.username, phone });
  const order = await Order.create({
    userId: user.id, items, total, location, comment, payment, deliveryFee: fee, feePending,
  });
  if (feePending || payment === 'naqd' || isManual(payment)) {
    await Promise.all([
      confirmOrder(user, { order, settings }),
      notifyStaff(order, user),
    ]);
    return res.status(201).json({ id: order.id, payUrl: feePending ? undefined : paymentLinks(settings)[payment] });
  }
  try {
    res.status(201).json({ id: order.id, invoiceUrl: await invoiceLink(order, user.language) });
  } catch (error) {
    await Order.remove(order.id);
    throw error;
  }
}
