import { setTimeout as sleep } from 'node:timers/promises';
import {
  BadRequest, createCashierSession, createSession, hashPassword, isAdminPassword, isPassword, setSession,
} from '../middlewares/auth.middleware.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Settings } from '../models/Settings.js';
import { distanceKm, pointOf } from '../utils/distance.js';

const MAX_PRICE = 100_000_000;
const MIN_CASHIER_PASSWORD = 8;

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) throw new BadRequest("Noto'g'ri raqam.");
  return id;
}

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
    imageUrl: text('imageUrl', 'Rasm manzili'),
    newPrice: parsePrice(body.newPrice, 'Yangi narx'),
    oldPrice: body.oldPrice == null ? null : parsePrice(body.oldPrice, 'Eski narx'),
  };
  if (!/^(https:\/\/|\/images\/)/.test(product.imageUrl)) {
    throw new BadRequest('Rasm manzili https:// bilan boshlanishi kerak.');
  }
  return product;
}

export async function login(req, res) {
  const password = req.body?.password;
  if (isAdminPassword(password)) {
    setSession(res, createSession());
    return res.json({ role: 'admin' });
  }
  const { cashierHash } = await Settings.get();
  if (isPassword(password, cashierHash)) {
    setSession(res, createCashierSession(cashierHash));
    return res.json({ role: 'cashier' });
  }
  await sleep(1000); // Slows down password guessing.
  res.status(401).json({ error: "Parol noto'g'ri." });
}

export function whoAmI(req, res) {
  res.json({ role: req.role });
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
    return { ...order, km };
  }));
}

export async function updateOrder(req, res) {
  const { status, paid } = req.body ?? {};
  if (typeof paid === 'boolean') {
    return res.json(await Order.setTransferred(parseId(req.params.id), paid));
  }
  if (!['kutilmoqda', 'yetkazildi'].includes(status)) throw new BadRequest("Noto'g'ri holat.");
  res.json(await Order.setStatus(parseId(req.params.id), status));
}

export function parseSettings(body) {
  const { deliveryPaid, deliveryFee, lat, lon, cardNumber, cardHolder, cashierPassword } = body ?? {};
  const settings = {};
  if (deliveryPaid !== undefined) settings.deliveryPaid = deliveryPaid === true;
  if (deliveryFee !== undefined) settings.deliveryFee = parsePrice(deliveryFee, 'Yetkazish narxi');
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
  if (cashierPassword !== undefined) {
    const password = String(cashierPassword);
    if (password && password.length < MIN_CASHIER_PASSWORD) {
      throw new BadRequest(`Kassir paroli kamida ${MIN_CASHIER_PASSWORD} ta belgi bo'lsin.`);
    }
    if (isAdminPassword(password)) throw new BadRequest("Kassirga admin parolidan boshqa parol qo'ying.");
    settings.cashierHash = password && hashPassword(password);
  }
  return settings;
}

const forPanel = ({ cashierHash, ...settings }) => ({ ...settings, hasCashier: Boolean(cashierHash) });

export async function getSettings(req, res) {
  res.json(forPanel(await Settings.get()));
}

export async function updateSettings(req, res) {
  const changes = parseSettings(req.body);
  const next = { ...(await Settings.get()), ...changes };
  if (next.deliveryPaid && !next.deliveryFee) {
    throw new BadRequest('Avval yetkazish narxini yozing.');
  }
  res.json(forPanel(await Settings.save(changes)));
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
