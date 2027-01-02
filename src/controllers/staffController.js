import { InlineKeyboard } from 'grammy';
import config from '../config/default.js';
import { bot } from '../core/bot.js';
import {
  BadRequest, createStaffCode, hashPassword, isAdminPassword, isPassword, parseId, readStaffCode,
} from '../middlewares/auth.middleware.js';
import { Cashier } from '../models/Cashier.js';
import { Settings } from '../models/Settings.js';
import { distanceKm, pointOf } from '../utils/distance.js';

const MIN_PASSWORD = 8;
const ADMIN = 0; // Cashier ids start at 1.
const PAYMENTS = { naqd: 'Naqd', karta: "Kartaga o'tkazma", payme: 'Payme', click: 'Click' };
const spaced = (number) => String(number).replace(/\B(?=(\d{3})+$)/g, ' ');

const forPanel = ({ id, name, chatId }) => ({ id, name, inBot: chatId !== null });

/** Cashiers sign in with a password alone, so no two may share one. */
async function newPasswordHash(value) {
  const password = typeof value === 'string' ? value : '';
  if (password.length < MIN_PASSWORD) throw new BadRequest(`Kassir paroli kamida ${MIN_PASSWORD} ta belgi bo'lsin.`);
  if (isAdminPassword(password)) throw new BadRequest("Kassirga admin parolidan boshqa parol qo'ying.");
  if ((await Cashier.all()).some((c) => isPassword(password, c.passwordHash))) {
    throw new BadRequest("Bu parol band. Boshqasini yozing.");
  }
  return hashPassword(password);
}

export async function listCashiers(req, res) {
  res.json((await Cashier.all()).map(forPanel));
}

export async function createCashier(req, res) {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 60) : '';
  if (!name) throw new BadRequest('Kassirning ismini yozing.');
  res.status(201).json(forPanel(
    await Cashier.create({ name, passwordHash: await newPasswordHash(req.body.password) }),
  ));
}

export async function updateCashier(req, res) {
  const id = parseId(req.params.id);
  res.json(forPanel(await Cashier.update(id, { passwordHash: await newPasswordHash(req.body?.password) })));
}

export async function deleteCashier(req, res) {
  await Cashier.remove(parseId(req.params.id));
  res.status(204).end();
}

const saveChat = (id, chatId) =>
  (id === ADMIN ? Settings.save({ adminChatId: chatId }) : Cashier.update(id, { chatId }));

export async function whoAmI(req, res) {
  const { role, cashier } = req;
  const chatId = cashier ? cashier.chatId : (await Settings.get()).adminChatId;
  res.json({ role, name: cashier?.name ?? 'Admin', inBot: chatId !== null });
}

/** A link that connects the signed-in person's own Telegram to new orders. */
export async function botLink(req, res) {
  await bot.init();
  res.json({ url: `https://t.me/${bot.botInfo.username}?start=${createStaffCode(req.cashier?.id ?? ADMIN)}` });
}

export async function leaveBot(req, res) {
  await saveChat(req.cashier?.id ?? ADMIN, null);
  res.status(204).end();
}

/** Handles the link above, opened in Telegram. */
export async function joinBot(ctx) {
  const id = readStaffCode(ctx.match);
  const cashier = id ? await Cashier.byId(id) : null;
  if (id === null || (id !== ADMIN && !cashier)) {
    return ctx.reply("Havola eskirgan. Admin Panel'da «Zakazlar botga kelsin» tugmasini qayta bosing.");
  }
  await saveChat(id, BigInt(ctx.chat.id));
  await ctx.reply(`✅ ${cashier?.name ?? 'Admin'}, ulandingiz. Yangi zakazlar shu yerga keladi.`);
}

export function orderText(order, user, settings) {
  const point = pointOf(order.location);
  const km = point && settings.lat !== null ? distanceKm(settings, point).toFixed(1).replace('.', ',') : null;
  return [
    `🔔 Yangi zakaz №${order.id}`,
    order.comment && `💬 Izoh: ${order.comment}`,
    '',
    ...order.items.map((i) => `${i.name} × ${i.qty}`),
    '',
    `Jami: ${spaced(order.total)} so'm`,
    order.deliveryFee > 0 && `Shundan yetkazish: ${spaced(order.deliveryFee)} so'm`,
    `To'lov: ${PAYMENTS[order.payment]}${order.payment === 'naqd' ? '' : order.paidAt ? ", to'langan" : ", to'lanmagan"}`,
    '',
    `Mijoz: ${user.name}, ${user.phone}`,
    `Manzil: ${order.location}`,
    km && `Masofa: ≈ ${km} km`,
  ].filter((line, i) => line || (line === '' && i !== 1)).join('\n').slice(0, 4096);
}

/** Tells the admin and every cashier. The order is already saved, so nothing here may fail it. */
export async function notifyStaff(order, user) {
  try {
    const [settings, cashiers] = await Promise.all([Settings.get(), Cashier.all()]);
    const chats = new Set([settings.adminChatId, ...cashiers.map((c) => c.chatId)].filter(Boolean));
    const text = orderText(order, user, settings);
    const reply_markup = new InlineKeyboard().url('Admin Panel', `${config.miniAppUrl}/admin`);
    const sent = await Promise.allSettled([...chats].map((chat) =>
      bot.api.sendMessage(Number(chat), text, { reply_markup, link_preview_options: { is_disabled: true } })));
    for (const { reason } of sent) if (reason) console.error('Xodimga xabar yuborilmadi:', reason.message);
  } catch (error) {
    console.error('Xodimlarga xabar yuborilmadi:', error.message);
  }
}
