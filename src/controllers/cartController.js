import config from '../config/default.js';
import { BadRequest } from '../middlewares/auth.middleware.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { deliveryType, Settings } from '../models/Settings.js';
import { User } from '../models/User.js';
import { distanceKm, pointOf } from '../utils/distance.js';
import { findPlace } from '../utils/places.js';
import { LANGUAGES, sizeIn } from '../utils/i18n.js';
import { changeLanguage, confirmOrder } from './botController.js';
import { invoiceLink } from './paymentController.js';
import { notifyStaff } from './staffController.js';

export async function getMe(req, res) {
  const user = await User.save(req.telegramUser.id, { name: req.telegramUser.name });
  res.json({ name: user.name, phone: user.phone, language: user.language });
}

export async function setLanguage(req, res) {
  const { language } = req.body ?? {};
  if (!LANGUAGES.includes(language)) throw new BadRequest("Noto'g'ri til.");
  // The choice may be the first thing a new customer does.
  await User.save(req.telegramUser.id, { name: req.telegramUser.name });
  await changeLanguage(req.telegramUser.id, language);
  res.json({ ok: true });
}

export async function getProducts(req, res) {
  const [products, settings] = await Promise.all([Product.all(), Settings.get()]);
  const upsell = products.find((p) => p.name === config.upsellName);
  res.json({
    products,
    upsellId: upsell?.id ?? null,
    delivery: {
      type: deliveryType(settings),
      perKm: settings.deliveryPerKm,
      restaurant: settings.lat === null ? null : { lat: settings.lat, lon: settings.lon },
    },
    payments: Object.keys(config.paymentTokens),
    card: settings.cardNumber
      ? { number: settings.cardNumber, holder: settings.cardHolder }
      : null,
  });
}

const MIN_KM = 1;

/** What delivery to this point costs: { km, fee }. Without a point or the restaurant's place, km is null. */
export function quoteDelivery(settings, point) {
  const type = deliveryType(settings);
  if (type === 'km' && !point) throw new BadRequest('Yetkazish narxini hisoblash uchun joylashuvni belgilang.');
  if (!point || settings.lat === null) return { km: null, fee: 0 };
  // The same rounding as staff see, so that the customer can check the price.
  const km = Number(distanceKm(settings, point).toFixed(1));
  if (km > settings.deliveryMaxKm) throw new BadRequest('Bu joyga yetkazib bera olmaymiz: juda uzoq.');
  const fee = type === 'km' ? Math.round((Math.max(km, MIN_KM) * settings.deliveryPerKm) / 100) * 100 : 0;
  return { km, fee };
}

const isPoint = (lat, lon) =>
  Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

export async function getDelivery(req, res) {
  const { lat, lon } = req.body ?? {};
  if (!isPoint(lat, lon)) throw new BadRequest('Yetkazish narxini hisoblash uchun joylashuvni belgilang.');
  res.json(quoteDelivery(await Settings.get(), { lat, lon }));
}

/** Where to open the map for a typed address. The customer confirms the place, so null is fine. */
export async function searchPlace(req, res) {
  const text = typeof req.body?.text === 'string' ? req.body.text.slice(0, 200) : '';
  let place = null;
  try {
    place = await findPlace(text, await Settings.get());
  } catch (error) {
    console.error('Manzil qidirilmadi:', error.message);
  }
  res.json({ place });
}

export async function getOrders(req, res) {
  res.json(await Order.ofUser(req.telegramUser.id));
}

function parsePhone(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 15) {
    throw new BadRequest("Telefon raqamini to'liq yozing, masalan +998901234567.");
  }
  return `+${digits}`;
}

export function parseOrder(body) {
  const { items, phone, address, comment, lat, lon, recipient, payment = 'naqd' } = body ?? {};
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
  if (!['naqd', 'karta'].includes(payment) && !Object.hasOwn(config.paymentTokens, payment)) {
    throw new BadRequest("Bu to'lov turi hozir ishlamayapti. Naqd to'lovni tanlang.");
  }
  const customerPhone = parsePhone(phone);
  const text = typeof address === 'string' ? address.trim().slice(0, 300) : '';
  const hasPoint = isPoint(lat, lon);
  if (!text && !hasPoint) throw new BadRequest('Manzilni yozing.');
  const point = hasPoint ? `https://maps.google.com/?q=${lat},${lon}` : '';
  return {
    quantities, payment, phone: customerPhone,
    recipientName: recipient && typeof recipient.name === 'string' ? recipient.name.trim().slice(0, 60) : '',
    recipientPhone: recipient ? parsePhone(recipient.phone) : '',
    location: [text, point].filter(Boolean).join(' '),
    comment: typeof comment === 'string' ? comment.trim().slice(0, 300) : '',
  };
}

const fullName = (name, size) => [name, size].filter(Boolean).join(', ');

export async function createOrder(req, res) {
  const { quantities, payment, phone, location, comment, recipientName, recipientPhone } = parseOrder(req.body);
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
  if (payment === 'karta' && !settings.cardNumber) {
    throw new BadRequest("Kartaga o'tkazma hozir ishlamayapti. Naqd to'lovni tanlang.");
  }
  const { fee } = quoteDelivery(settings, pointOf(location));
  const total = items.reduce((sum, i) => sum + i.price * i.qty, fee);
  // The customer must never pay a sum other than the one they saw.
  if (req.body.total !== total) {
    throw new BadRequest("Narxlar o'zgardi. Menyuni yangilab, jami summani tekshiring.");
  }
  const user = await User.save(req.telegramUser.id, { name: req.telegramUser.name, phone });
  const order = await Order.create({
    userId: user.id, items, total, location, comment, recipientName, recipientPhone, payment, deliveryFee: fee,
  });
  if (payment === 'naqd' || payment === 'karta') {
    await Promise.all([
      confirmOrder(user, payment === 'karta' && { order, settings }),
      notifyStaff(order, user),
    ]);
    return res.status(201).json({ id: order.id });
  }
  try {
    res.status(201).json({ id: order.id, invoiceUrl: await invoiceLink(order, user.language) });
  } catch (error) {
    await Order.remove(order.id);
    throw error;
  }
}
