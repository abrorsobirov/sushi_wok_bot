import { InlineKeyboard, InputFile } from 'grammy';
import config from '../config/default.js';
import { bot } from '../core/bot.js';
import { BadRequest, parseId } from '../middlewares/auth.middleware.js';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { accountOf } from '../utils/customer.js';
import { t } from '../utils/i18n.js';
import { isManual } from '../utils/payments.js';
import { textOnly } from './chatController.js';
import { isStaff, staffChats } from './staffController.js';

const TYPES = { jpg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf' };
const spaced = (number) => String(number).replace(/\B(?=(\d{3})+$)/g, ' ');

/** "jpg", "png", "pdf", or null. What a file says about itself can't be trusted, so this reads its first bytes. */
export function fileKind(data) {
  if (!Buffer.isBuffer(data)) return null;
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (data.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return 'png';
  return data.subarray(0, 5).toString('latin1') === '%PDF-' ? 'pdf' : null;
}

/** The order a receipt sent to the bot is for: the newest unpaid one that staff confirm, first of all one without a receipt. */
export function orderForReceipt(orders) {
  const unpaid = orders.filter((o) => isManual(o.payment) && !o.paidAt);
  return unpaid.find((o) => !o.receiptId) ?? unpaid[0] ?? null;
}

function staffCaption(order, user) {
  return [
    `🧾 Chek: zakaz №${order.id}`,
    `Jami: ${spaced(order.total)} so'm`,
    `Mijoz: ${[user.name, accountOf(user), user.phone].filter(Boolean).join(', ')}`,
    '',
    order.paidAt
      ? "✅ To'langan"
      : `Avval ${{ payme: 'Paymega', click: 'Clickka' }[order.payment] ?? 'kartaga'} pul tushganini tekshiring, keyin tugmani bosing.`,
  ].join('\n');
}

const staffButtons = (order) => {
  const keyboard = new InlineKeyboard();
  if (!order.paidAt) keyboard.text('✅ Pul tushdi', `paid:${order.id}`).row();
  return keyboard.url('Admin Panel', `${config.miniAppUrl}/admin`);
};

const thanks = (order, user) => t(user.language, '🧾 №{id} buyurtma cheki qabul qilindi. Kassir tekshirib, shu yerga yozadi.', { id: order.id });

/** Resolves to Telegram's id of the sent file. */
async function sendFile(chat, file, isPhoto, options) {
  const message = isPhoto
    ? await bot.api.sendPhoto(Number(chat), file, options)
    : await bot.api.sendDocument(Number(chat), file, options);
  return isPhoto ? message.photo.at(-1).file_id : message.document.file_id;
}

/** Sends a file that Telegram already has to the staff. */
async function showStaff(chats, order, user, fileId, isPhoto) {
  const options = { caption: staffCaption(order, user), reply_markup: staffButtons(order) };
  const sent = await Promise.allSettled(chats.map((chat) => sendFile(chat, fileId, isPhoto, options)));
  for (const { reason } of sent) if (reason) console.error('Chek xodimga yuborilmadi:', reason.message);
}

/** A picture or a PDF sent to the bot. */
export async function receiptFromBot(ctx) {
  const { photo, document } = ctx.msg;
  const readable = photo || Object.values(TYPES).includes(document?.mime_type);
  const order = readable ? orderForReceipt(await Order.ofUser(ctx.from.id)) : null;
  if (!order) return textOnly(ctx);
  const fileId = photo ? photo.at(-1).file_id : document.file_id;
  const [user, chats] = await Promise.all([User.byTelegramId(ctx.from.id), staffChats()]);
  await Order.setReceipt(order.id, fileId);
  await showStaff(chats, order, user, fileId, Boolean(photo));
  await ctx.reply(thanks(order, user), { reply_parameters: { message_id: ctx.msg.message_id, allow_sending_without_reply: true } });
}

/** The same from the app. Telegram keeps the file, so it first goes to the customer's own chat with the bot. */
export async function receiptFromApp(req, res) {
  const order = await Order.byId(parseId(req.params.id));
  if (!order || order.user.telegramId !== BigInt(req.telegramUser.id) || !isManual(order.payment)) {
    throw new BadRequest('Buyurtma topilmadi.');
  }
  if (order.paidAt) throw new BadRequest("Bu buyurtma to'langan.");
  const kind = fileKind(req.body);
  if (!kind) throw new BadRequest('Chekning rasmini yoki PDF faylini tanlang.');
  const { user } = order;
  const isPhoto = kind !== 'pdf';
  const file = () => new InputFile(req.body, `chek-${order.id}.${kind}`);
  const waiting = await staffChats();
  let fileId = null;
  try {
    fileId = await sendFile(user.telegramId, file(), isPhoto, { caption: thanks(order, user) });
  } catch (error) {
    console.error('Chek mijozga yuborilmadi:', error.message);
  }
  // The customer may have stopped the bot. Then the first staff member who can be reached gets the file itself.
  while (!fileId && waiting.length) {
    try {
      fileId = await sendFile(waiting.shift(), file(), isPhoto, {
        caption: staffCaption(order, user), reply_markup: staffButtons(order),
      });
    } catch (error) {
      console.error('Chek xodimga yuborilmadi:', error.message);
    }
  }
  if (!fileId) throw new BadRequest("Chekni yuborib bo'lmadi. Uni botga rasm qilib yuboring.");
  await Order.setReceipt(order.id, fileId);
  await showStaff(waiting, order, user, fileId, isPhoto);
  res.json({ ok: true });
}

/** Shows a receipt in the Admin Panel. Its address at Telegram holds the bot's token, so the file passes through here. */
export async function showReceipt(req, res) {
  const order = await Order.byId(parseId(req.params.id));
  if (!order?.receiptId) return res.status(404).json({ error: 'Chek topilmadi.' });
  const { file_path: path } = await bot.api.getFile(order.receiptId);
  const response = await fetch(`https://api.telegram.org/file/bot${config.botToken}/${path}`);
  const data = response.ok ? Buffer.from(await response.arrayBuffer()) : null;
  const kind = fileKind(data);
  if (!kind) return res.status(502).json({ error: 'Chekni ochib bo\'lmadi. Uni botdan qarang.' });
  res.set({
    'Content-Type': TYPES[kind],
    'Content-Disposition': `inline; filename="chek-${order.id}.${kind}"`,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, max-age=3600',
  }).send(data);
}

/** Staff saw the money arrive, or take that back. Only the first "arrived" is told to the customer. */
export async function setTransferred(id, paid) {
  if (!await Order.setTransferred(id, paid) || !paid) return;
  const { user } = await Order.byId(id);
  try {
    await bot.api.sendMessage(Number(user.telegramId), t(user.language, "✅ №{id} buyurtmangiz to'lovi qabul qilindi. Rahmat!", { id }));
  } catch (error) {
    console.error('Mijozga xabar yuborilmadi:', error.message);
  }
}

/** The button under a receipt in a staff member's chat. */
export async function paidFromBot(ctx) {
  if (!await isStaff(ctx.chat?.id)) {
    return ctx.answerCallbackQuery({ text: "Sizga ruxsat yo'q.", show_alert: true });
  }
  const id = Number(ctx.match[1]);
  await setTransferred(id, true);
  const order = await Order.byId(id);
  if (!order) return ctx.answerCallbackQuery({ text: 'Bu zakaz topilmadi.' });
  if (order.feePending) return ctx.answerCallbackQuery({ text: 'Avval zakazga yetkazish narxini yozing.', show_alert: true });
  await ctx.answerCallbackQuery({ text: "✅ To'langan" });
  try {
    await ctx.editMessageCaption({ caption: staffCaption(order, order.user), reply_markup: staffButtons(order) });
  } catch (error) {
    // Telegram refuses an edit that changes nothing, as after a double tap.
    if (!/not modified/.test(error.message)) throw error;
  }
}
