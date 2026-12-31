import { setTimeout as sleep } from 'node:timers/promises';
import {
  BadRequest, createSession, isAdminPassword, setSession,
} from '../middlewares/auth.middleware.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';

const MAX_PRICE = 100_000_000;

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
  const product = {
    name: text('name', 'Nomi'),
    category: text('category', 'Kategoriya'),
    description: text('description', 'Tarkibi'),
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
  if (!isAdminPassword(req.body?.password)) {
    await sleep(1000); // Slows down password guessing.
    return res.status(401).json({ error: "Parol noto'g'ri." });
  }
  setSession(res, createSession());
  res.status(204).end();
}

export function logout(req, res) {
  setSession(res, '');
  res.status(204).end();
}

export async function listOrders(req, res) {
  res.json(await Order.latest());
}

export async function updateOrder(req, res) {
  const status = req.body?.status;
  if (!['kutilmoqda', 'yetkazildi'].includes(status)) throw new BadRequest("Noto'g'ri holat.");
  res.json(await Order.setStatus(parseId(req.params.id), status));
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
