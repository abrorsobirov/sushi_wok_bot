import { setTimeout as sleep } from 'node:timers/promises';
import {
  BadRequest, createCashierSession, createSession, hashAddress, hashSiteCode, isAdminPassword, isPassword, parseId,
  setSession, siteCodeIn,
} from '../middlewares/auth.middleware.js';
import { Cashier } from '../models/Cashier.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { feeMissing, Settings } from '../models/Settings.js';
import { SiteCode, SiteTry } from '../models/SiteLogin.js';
import { SitePhoto } from '../models/SitePhoto.js';
import { distanceKm, pointOf } from '../utils/distance.js';
import { isPaymentLink } from '../utils/payments.js';
import { isRoughPlace } from '../utils/places.js';
import { socialLink } from '../utils/social.js';
import { acceptOrder, moveOrder } from './deliveryController.js';
import { setTransferred } from './receiptController.js';
import { ADMIN } from './staffController.js';

const MAX_PRICE = 100_000_000;

function parsePrice(value, label) {
  if (!Number.isInteger(value) || value < 0 || value > MAX_PRICE) {
    throw new BadRequest(`${label} butun son bo'lishi kerak.`);
  }
  return value;
}

export function parseProduct(body) {
  const text = (key, label) => {
    const value = typeof body?.[key] === 'string' ? body[key].trim() : '';
    if (!value) throw new BadRequest(`${label} maydonini to'ldiring.`);
    return value;
  };
  const optional = (key) => (typeof body?.[key] === 'string' ? body[key].trim() : '');
  const product = {
    name: text('name', 'Nomi'),
    size: optional('size'),
    category: text('category', 'Kategoriya'),
    description: optional('description'),
    nameRu: optional('nameRu'),
    nameEn: optional('nameEn'),
    descriptionRu: optional('descriptionRu'),
    descriptionEn: optional('descriptionEn'),
    imageUrl: text('imageUrl', 'Rasm manzili'),
    newPrice: parsePrice(body.newPrice, 'Yangi narx'),
    oldPrice: body.oldPrice == null ? null : parsePrice(body.oldPrice, 'Eski narx'),
  };
  if (!/^(https:\/\/|\/images\/)/.test(product.imageUrl)) {
    throw new BadRequest('Rasm manzili https:// bilan boshlanishi kerak.');
  }
  return product;
}

/** Whose password or one-time code this is: { role, cashier }, or null. */
async function findStaff(text) {
  const code = siteCodeIn(text);
  if (code) {
    const id = await SiteCode.use(hashSiteCode(code));
    if (id === ADMIN) return { role: 'admin' };
    const cashier = id ? await Cashier.byId(id) : null;
    return cashier && { role: 'cashier', cashier };
  }
  if (isAdminPassword(text)) return { role: 'admin' };
  const cashier = (await Cashier.all()).find((c) => isPassword(text, c.passwordHash));
  return cashier ? { role: 'cashier', cashier } : null;
}

export async function login(req, res) {
  const address = hashAddress(req);
  if (!await SiteTry.take(address)) {
    return res.status(429).json({ error: "Juda ko'p xato urinish. 15 daqiqadan keyin qayta kiring." });
  }
  const text = typeof req.body?.password === 'string' ? req.body.password : '';
  const staff = await findStaff(text);
  if (!staff) {
    await sleep(1000); // Slows down password guessing.
    return res.status(401).json({ error: "Parol yoki kod noto'g'ri." });
  }
  await SiteTry.clear(address);
  setSession(res, staff.cashier ? createCashierSession(staff.cashier) : createSession());
  res.json({ role: staff.role });
}

export function logout(req, res) {
  setSession(res, '');
  res.status(204).end();
}

export async function listOrders(req, res) {
  const [orders, settings] = await Promise.all([Order.latest(), Settings.get()]);
  res.json(orders.map((order) => {
    const point = pointOf(order.location);
    const km = point && settings.lat !== null ? distanceKm(settings, point) : null;
    // Older orders may be from when delivery was free.
    return { ...order, km, isRough: isRoughPlace(order.location), feeMissing: order.status !== 'yetkazildi' && feeMissing(order, settings) };
  }));
}

export async function updateOrder(req, res) {
  const { status, from, paid, minutes, again } = req.body ?? {};
  const id = parseId(req.params.id);
  if (typeof paid === 'boolean') {
    await setTransferred(id, paid);
    return res.json({ ok: true });
  }
  const done = minutes === undefined
    ? await moveOrder(id, from, status)
    : await acceptOrder(id, minutes, again === true);
  if (!done) throw new BadRequest("Bu zakazning holatini boshqa xodim o'zgartirdi. Qaytadan qarang.");
  res.json({ ok: true });
}

export function parseSettings(body) {
  const { deliveryPaid, deliveryPerKm, deliveryMaxKm, lat, lon, cardNumber, cardHolder } = body ?? {};
  const settings = {};
  for (const key of ['hours', 'address', 'phone']) {
    if (typeof body?.[key] === 'string') settings[key] = body[key].trim().slice(0, 200);
  }
  if (deliveryPaid !== undefined) settings.deliveryPaid = deliveryPaid === true;
  if (deliveryPerKm !== undefined) {
    settings.deliveryPerKm = parsePrice(deliveryPerKm, '1 km narxi');
    if (!settings.deliveryPerKm) throw new BadRequest("1 km narxini yozing. Bepul qilish uchun tugmani o'chiring.");
  }
  if (deliveryMaxKm !== undefined) {
    if (!Number.isInteger(deliveryMaxKm) || deliveryMaxKm < 1 || deliveryMaxKm > 500) {
      throw new BadRequest("Eng uzoq masofa 1 dan 500 km gacha bo'lsin.");
    }
    settings.deliveryMaxKm = deliveryMaxKm;
  }
  if (lat !== undefined || lon !== undefined) {
    const valid = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
    if (!valid) throw new BadRequest("Joylashuv noto'g'ri.");
    Object.assign(settings, { lat, lon });
  }
  if (cardNumber !== undefined) {
    const digits = String(cardNumber).replace(/\s/g, '');
    if (digits && !/^\d{16}$/.test(digits)) throw new BadRequest("Karta raqami 16 ta raqamdan iborat bo'lishi kerak.");
    const holder = typeof cardHolder === 'string' ? cardHolder.trim().slice(0, 60) : '';
    if (digits && !holder) throw new BadRequest('Karta egasining ismini yozing.');
    Object.assign(settings, { cardNumber: digits, cardHolder: digits && holder });
  }
  for (const [name, title] of [['payme', 'Payme'], ['click', 'Click']]) {
    const key = `${name}Link`;
    if (body?.[key] === undefined) continue;
    const link = String(body[key]).trim();
    if (link && (link.length > 500 || !isPaymentLink(name, link))) {
      throw new BadRequest(`${title} havolasi noto'g'ri. U https:// bilan boshlanib, ${name}.uz saytiniki bo'lishi kerak.`);
    }
    settings[key] = link;
  }
  for (const [key, title] of [['instagram', 'Instagram'], ['telegram', 'Telegram']]) {
    if (body?.[key] === undefined) continue;
    const text = String(body[key]).trim();
    settings[key] = text && socialLink(key, text);
    if (settings[key] === null) throw new BadRequest(`${title} nomi noto'g'ri. Masalan: @sushiwok`);
  }
  if (body?.halal !== undefined) settings.halal = body.halal === true;
  if (typeof body?.founder === 'string') settings.founder = body.founder.trim().slice(0, 60);
  if (body?.reviews !== undefined) {
    const lines = String(body.reviews).split('\n').map((line) => line.trim()).filter(Boolean);
    if (lines.some((line) => !/^[^:]{1,40}:\s*\S/.test(line))) {
      throw new BadRequest("Har bir otzivni alohida qatorga yozing. Masalan: Aziz: Juda mazali!");
    }
    if (lines.length > 10 || lines.some((line) => line.length > 600)) {
      throw new BadRequest("10 tagacha otziv yozing, har biri 600 belgidan oshmasin.");
    }
    settings.reviews = lines.join('\n');
  }
  if (body?.foundedYear !== undefined) {
    const { foundedYear: year } = body;
    if (year !== 0 && !(Number.isInteger(year) && year >= 1900 && year <= new Date().getFullYear())) {
      throw new BadRequest("Ochilgan yilni to'g'ri yozing. Masalan: 2019");
    }
    settings.foundedYear = year;
  }
  if (body?.googleRating !== undefined) {
    const { googleRating: rating } = body;
    if (rating !== 0 && !(rating >= 1 && rating <= 5)) throw new BadRequest("Google bahosi 1 dan 5 gacha bo'lsin. Masalan: 4.2");
    settings.googleRating = rating;
  }
  for (const [key, label] of [
    ['servedCount', 'Mijozlar soni'], ['deliveredCount', 'Mijozlar soni'], ['googleCount', 'Baholar soni'], ['googleFive', '5 yulduzlilar soni'],
  ]) {
    if (body?.[key] !== undefined) settings[key] = parsePrice(body[key], label);
  }
  return settings;
}

const forPanel = ({ cashierHash, adminChatId, ...settings }) => settings;

export async function getSettings(req, res) {
  res.json(forPanel(await Settings.get()));
}

export async function updateSettings(req, res) {
  res.json(forPanel(await Settings.save(parseSettings(req.body))));
}

export async function getFounderPhoto(req, res) {
  res.json({ url: await SitePhoto.url('founder') });
}

/** The panel sends a small square JPEG. */
export async function saveFounderPhoto(req, res) {
  const isJpeg = Buffer.isBuffer(req.body) && req.body.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  if (!isJpeg) throw new BadRequest('Rasm JPEG bo\'lishi kerak.');
  await SitePhoto.save('founder', req.body);
  await getFounderPhoto(req, res);
}

export async function deleteFounderPhoto(req, res) {
  await SitePhoto.remove('founder');
  res.status(204).end();
}

export async function listProducts(req, res) {
  res.json(await Product.all());
}

export async function createProduct(req, res) {
  res.status(201).json(await Product.create(parseProduct(req.body)));
}

export async function updateProduct(req, res) {
  res.json(await Product.update(parseId(req.params.id), parseProduct(req.body)));
}

export async function deleteProduct(req, res) {
  await Product.remove(parseId(req.params.id));
  res.status(204).end();
}
