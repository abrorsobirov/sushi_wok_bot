import config from '../config/default.js';
import { BadRequest } from '../middlewares/auth.middleware.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { deliveryFee, Settings } from '../models/Settings.js';
import { User } from '../models/User.js';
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
    deliveryFee: deliveryFee(settings),
    payments: Object.keys(config.paymentTokens),
    card: settings.cardNumber
      ? { number: settings.cardNumber, holder: settings.cardHolder }
      : null,
  });
}

export async function getOrders(req, res) {
  res.json(await Order.ofUser(req.telegramUser.id));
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
  if (!['naqd', 'karta'].includes(payment) && !Object.hasOwn(config.paymentTokens, payment)) {
    throw new BadRequest("Bu to'lov turi hozir ishlamayapti. Naqd to'lovni tanlang.");
  }
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 15) {
    throw new BadRequest("Telefon raqamini to'liq yozing, masalan +998901234567.");
  }
  const text = typeof address === 'string' ? address.trim().slice(0, 300) : '';
  const hasPoint = Number.isFinite(lat) && Number.isFinite(lon);
  if (!text && !hasPoint) throw new BadRequest('Manzilni yozing.');
  const point = hasPoint ? `https://maps.google.com/?q=${lat},${lon}` : '';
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
  if (payment === 'karta' && !settings.cardNumber) {
    throw new BadRequest("Kartaga o'tkazma hozir ishlamayapti. Naqd to'lovni tanlang.");
  }
  const fee = deliveryFee(settings);
  const total = items.reduce((sum, i) => sum + i.price * i.qty, fee);
  // The customer must never pay a sum other than the one they saw.
  if (req.body.total !== total) {
    throw new BadRequest("Narxlar o'zgardi. Menyuni yangilab, jami summani tekshiring.");
  }
  const user = await User.save(req.telegramUser.id, { name: req.telegramUser.name, phone });
  const order = await Order.create({
    userId: user.id, items, total, location, comment, payment, deliveryFee: fee,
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
