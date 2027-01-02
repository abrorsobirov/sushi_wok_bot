import { bot } from '../core/bot.js';
import {
  BadRequest, createStaffCode, hashPassword, isAdminPassword, isPassword, parseId, readStaffCode,
} from '../middlewares/auth.middleware.js';
import { Cashier } from '../models/Cashier.js';
import { Order } from '../models/Order.js';
import { Settings } from '../models/Settings.js';
import { accountOf, nameLink } from '../utils/customer.js';
import { distanceKm, pointOf } from '../utils/distance.js';
import { isRoughPlace } from '../utils/places.js';
import { acceptOrder, moveOrder, orderButtons, priceDelivery, stageName, timeText } from './deliveryController.js';

const MIN_PASSWORD = 8;
export const ADMIN = 0; // Cashier ids start at 1.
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
  await connectStaff(ctx, id, cashier);
}

const tell = (chat, text) =>
  bot.api.sendMessage(Number(chat), text).catch((error) => console.error('Xodimga xabar yuborilmadi:', error.message));

/** From now on new orders come to this chat. Those who should know about it are told. */
export async function connectStaff(ctx, id, cashier, note = '') {
  const chat = BigInt(ctx.chat.id);
  const name = cashier?.name ?? 'Admin';
  const before = cashier ? cashier.chatId : (await Settings.get()).adminChatId;
  await saveChat(id, chat);
  await ctx.reply(`✅ ${name}, ulandingiz. Yangi zakazlar shu yerga keladi.\n\nSaytga kirish kodi: /kod\nTo'xtatish: /chiqish${note}`);
  const [settings, orders, chats] = await Promise.all([Settings.get(), Order.waiting(), staffChats()]);
  if (before && before !== chat && !chats.includes(before)) {
    await tell(before, `⚠️ ${name} boshqa Telegramdan ulandi, endi zakazlar bu yerga kelmaydi. Buni siz qilmagan bo'lsangiz, parolni almashtiring.`);
  }
  if (cashier && settings.adminChatId && settings.adminChatId !== chat) {
    await tell(settings.adminChatId, `👤 Kassir ${name} botga ulandi.`);
  }
  // Orders from before would otherwise be seen only in the panel.
  const sent = await Promise.allSettled(orders.map((order) => sendOrder(ctx.chat.id, order, order.user, settings)));
  for (const { reason } of sent) if (reason) console.error('Kutayotgan zakaz yuborilmadi:', reason.message);
}

/** Whose orders come to this chat: 0 for the admin, a cashier's id, or null. */
export async function staffIdOf(chatId) {
  const chat = BigInt(chatId);
  if ((await Settings.get()).adminChatId === chat) return ADMIN;
  return (await Cashier.all()).find((c) => c.chatId === chat)?.id ?? null;
}

/** Resolves to false if nobody got orders in this chat. */
export async function leaveChat(chatId) {
  const chat = BigInt(chatId);
  const isAdmin = (await Settings.get()).adminChatId === chat;
  if (isAdmin) await saveChat(ADMIN, null);
  return await Cashier.leave(chat) > 0 || isAdmin;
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
    `Jami: ${spaced(order.total)} so'm${order.feePending ? ', yetkazishsiz' : ''}`,
    order.deliveryFee > 0 && `Shundan yetkazish: ${spaced(order.deliveryFee)} so'm`,
    order.feePending && '❗️ Yetkazish narxini tanlang yoki shu xabarga «Ответить» qilib faqat summani yozing, masalan 15000',
    `To'lov: ${PAYMENTS[order.payment]}${order.payment === 'naqd' ? '' : order.paidAt ? ", to'langan" : order.receiptId ? ', chek keldi' : ", to'lanmagan"}`,
    '',
    `Mijoz: ${[user.name, accountOf(user), user.phone].filter(Boolean).join(', ')}`,
    `Manzil: ${order.location}`,
    km && `Masofa: ≈ ${km} km`,
    km && isRoughPlace(order.location) && "❗️ Bu uy xaritada yo'q: masofa ko'chasi bo'yicha, taxminiy.",
    '',
    '↩️ Mijozga yozish uchun shu xabarga «Ответить» qiling.',
  ].filter((line, i) => line || (line === '' && i !== 1)).join('\n').slice(0, 4096);
}

function sendOrder(chat, order, user, settings) {
  const text = orderText(order, user, settings);
  return bot.api.sendMessage(Number(chat), text, {
    entities: nameLink(text, user), reply_markup: orderButtons(order), link_preview_options: { is_disabled: true },
  });
}

/** Everyone who gets new orders: the admin and the cashiers, each in their own chat. */
export async function staffChats() {
  const [settings, cashiers] = await Promise.all([Settings.get(), Cashier.all()]);
  return [...new Set([settings.adminChatId, ...cashiers.map((c) => c.chatId)].filter(Boolean))];
}
export const isStaff = async (chatId) => (await staffChats()).includes(BigInt(chatId ?? 0));

/** The message shows where the order is now: someone else may have moved it since. */
async function refreshOrder(ctx, messageId, order, settings, isPricing) {
  const text = `${orderText(order, order.user, settings).slice(0, 4000)}\n\n${stateOf(order)}`;
  try {
    await ctx.api.editMessageText(ctx.chat.id, messageId, text, {
      entities: nameLink(text, order.user),
      reply_markup: orderButtons(order, isPricing),
      link_preview_options: { is_disabled: true },
    });
  } catch (error) {
    // Telegram refuses an edit that changes nothing, as after a double tap.
    if (!/not modified/.test(error.message)) throw error;
  }
}
const stateOf = (order) => `▶️ ${stageName(order.status)}${order.minutes ? `, ${timeText(order.minutes)}` : ''}`;

/** Who works in this chat, as written next to a price. */
async function staffName(chatId) {
  const id = await staffIdOf(chatId);
  return id ? (await Cashier.byId(id)).name : 'Admin';
}

/** A price of delivery under an order's message, or the button that shows the prices again. */
export async function feeFromBot(ctx) {
  if (!await isStaff(ctx.chat?.id)) {
    return ctx.answerCallbackQuery({ text: "Sizga ruxsat yo'q.", show_alert: true });
  }
  const [, orderId, fee, was] = ctx.match;
  const id = Number(orderId);
  const isPricing = fee === 'edit';
  const done = isPricing
    || await priceDelivery(id, Number(fee), was === 'yoq' ? null : Number(was), await staffName(ctx.chat.id));
  const [order, settings] = await Promise.all([Order.byId(id), Settings.get()]);
  if (!order) return ctx.answerCallbackQuery({ text: 'Bu zakaz topilmadi.' });
  await ctx.answerCallbackQuery(isPricing ? undefined : {
    text: `${done ? 'Mijozga yozildi' : "Oldin o'zgartirilgan"}. Yetkazish: ${spaced(order.deliveryFee)} so'm`,
  });
  await refreshOrder(ctx, ctx.msg.message_id, order, settings, isPricing && !order.paidAt ? true : undefined);
}

/** A sum alone, in reply to an order without a price of delivery. Resolves to false if it is something else. */
export async function feeFromReply(ctx, order) {
  const typed = ctx.msg.text.trim().match(/^(\d[\d\s.,]*?)\s*(?:so['‘’ʻ]?m|сум|сўм)?$/iu);
  if (!typed || !order?.feePending) return false;
  try {
    await priceDelivery(order.id, Number(typed[1].replace(/\D/g, '')), null, await staffName(ctx.chat.id));
  } catch (error) {
    if (!(error instanceof BadRequest)) throw error;
    await ctx.reply(`❌ ${error.message}`);
    return true;
  }
  const [priced, settings] = await Promise.all([Order.byId(order.id), Settings.get()]);
  await ctx.reply(`✅ №${order.id}: yetkazish ${spaced(priced.deliveryFee)} so'm, jami ${spaced(priced.total)} so'm. Mijozga yozildi.`);
  await refreshOrder(ctx, ctx.msg.reply_to_message.message_id, priced, settings);
  return true;
}

/** A button under an order's message in a staff member's chat: a delivery time or the next stage. */
export async function orderFromBot(ctx) {
  if (!await isStaff(ctx.chat?.id)) {
    return ctx.answerCallbackQuery({ text: "Sizga ruxsat yo'q.", show_alert: true });
  }
  const [, action, orderId, value, to] = ctx.match;
  const id = Number(orderId);
  const done = action === 'ok' ? await acceptOrder(id, Number(value)) : await moveOrder(id, value, to);
  const [order, settings] = await Promise.all([Order.byId(id), Settings.get()]);
  if (!order) return ctx.answerCallbackQuery({ text: 'Bu zakaz topilmadi.' });
  const refused = order.feePending ? 'Avval yetkazish narxini tanlang.' : `Oldin o'zgartirilgan. ${stateOf(order)}`;
  await ctx.answerCallbackQuery({ text: done ? stateOf(order) : refused });
  await refreshOrder(ctx, ctx.msg.message_id, order, settings);
}

/** Tells the admin and every cashier. The order is already saved, so nothing here may fail it. */
export async function notifyStaff(order, user) {
  try {
    const [settings, chats] = await Promise.all([Settings.get(), staffChats()]);
    const sent = await Promise.allSettled(chats.map((chat) => sendOrder(chat, order, user, settings)));
    for (const { reason } of sent) if (reason) console.error('Xodimga xabar yuborilmadi:', reason.message);
  } catch (error) {
    console.error('Xodimlarga xabar yuborilmadi:', error.message);
  }
}
