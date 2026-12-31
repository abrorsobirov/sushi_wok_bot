import config from '../config/default.js';
import { BadRequest } from '../middlewares/auth.middleware.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { confirmOrder } from './botController.js';

export async function getMe(req, res) {
  const user = await User.save(req.telegramUser.id, { name: req.telegramUser.name });
  res.json({ name: user.name, phone: user.phone });
}

export async function getProducts(req, res) {
  const products = await Product.all();
  const upsell = products.find((p) => p.name === config.upsellName);
  res.json({ products, upsellId: upsell?.id ?? null });
}

export async function getOrders(req, res) {
  res.json(await Order.ofUser(req.telegramUser.id));
}

export function parseOrder(body) {
  const { items, phone, address, lat, lon } = body ?? {};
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
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 15) {
    throw new BadRequest("Telefon raqamini to'liq yozing, masalan +998901234567.");
  }
  const text = typeof address === 'string' ? address.trim().slice(0, 300) : '';
  const hasPoint = Number.isFinite(lat) && Number.isFinite(lon);
  if (!text && !hasPoint) throw new BadRequest('Manzilni yozing.');
  const point = hasPoint ? `https://maps.google.com/?q=${lat},${lon}` : '';
  return { quantities, phone: `+${digits}`, location: [text, point].filter(Boolean).join(' ') };
}

export async function createOrder(req, res) {
  const { quantities, phone, location } = parseOrder(req.body);
  // Prices always come from the database, never from the app.
  const products = await Product.byIds([...quantities.keys()]);
  if (products.length !== quantities.size) {
    throw new BadRequest("Ba'zi taomlar endi menyuda yo'q. Savatchani yangilang.");
  }
  const items = products.map((p) => ({
    id: p.id, name: p.name, price: p.newPrice, qty: quantities.get(p.id),
  }));
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const user = await User.save(req.telegramUser.id, { name: req.telegramUser.name, phone });
  const order = await Order.create({ userId: user.id, items, total, location });
  await confirmOrder(req.telegramUser.id);
  res.status(201).json(order);
}
