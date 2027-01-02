import { InlineKeyboard } from 'grammy';
import config from '../config/default.js';
import { bot } from '../core/bot.js';
import { BadRequest } from '../middlewares/auth.middleware.js';
import { Cashier } from '../models/Cashier.js';
import { Order } from '../models/Order.js';
import { Settings } from '../models/Settings.js';

/** Delivery times in minutes that staff may promise. */
export const TIMES = [30, 40, 60, 90];

export const timeText = (minutes) =>
  (minutes < 60 ? `${minutes} daqiqa` : `${String(minutes / 60).replace('.', ',')} soat`);

export function orderButtons(orderId) {
  const keyboard = new InlineKeyboard();
  TIMES.forEach((minutes, i) => {
    keyboard.text(`✅ ${timeText(minutes)}`, `ok:${orderId}:${minutes}`);
    if (i % 2) keyboard.row();
  });
  return keyboard.url('Admin Panel', `${config.miniAppUrl}/admin`);
}

/**
 * Accepts an order and tells the customer when it arrives.
 * With `again`, gives an accepted order a new time, for example when the courier is late.
 * Resolves to false if the order is in another state, for example accepted by someone else.
 */
export async function acceptOrder(id, minutes, again = false) {
  if (!TIMES.includes(minutes)) throw new BadRequest('Yetkazish vaqtini tanlang.');
  if (!await Order.accept(id, minutes, again ? 'tasdiqlandi' : 'kutilmoqda')) return false;
  const order = await Order.byId(id);
  try {
    await bot.api.sendMessage(
      Number(order.user.telegramId),
      again
        ? `🕒 №${id} buyurtmangiz vaqti o'zgardi.\nEndi taxminan ${timeText(minutes)}da yetib boradi.`
        : `✅ №${id} buyurtmangiz tasdiqlandi!\nTaxminan ${timeText(minutes)}da yetib boradi 🍣`,
    );
  } catch (error) {
    // Accepted all the same: the customer also sees the time in the app.
    console.error('Mijozga xabar yuborilmadi:', error.message);
  }
  return true;
}

/** A time button under the new-order message in a staff member's chat. */
export async function acceptFromBot(ctx) {
  const [settings, cashiers] = await Promise.all([Settings.get(), Cashier.all()]);
  const chat = BigInt(ctx.chat?.id ?? 0);
  const cashier = cashiers.find((c) => c.chatId === chat);
  if (!cashier && settings.adminChatId !== chat) {
    return ctx.answerCallbackQuery({ text: 'Sizga ruxsat yo\'q.', show_alert: true });
  }
  const [id, minutes] = [Number(ctx.match[1]), Number(ctx.match[2])];
  const accepted = await acceptOrder(id, minutes);
  const order = accepted ? { minutes } : await Order.byId(id);
  const state = accepted
    ? `✅ ${cashier?.name ?? 'Admin'} tasdiqladi: ${timeText(minutes)}`
    : order?.minutes ? `✅ Oldin tasdiqlangan: ${timeText(order.minutes)}` : 'Bu zakazni endi tasdiqlab bo\'lmaydi.';
  await ctx.answerCallbackQuery({ text: accepted ? 'Tasdiqlandi, mijozga xabar yuborildi.' : state });
  await ctx.editMessageText(`${ctx.msg.text ?? ''}\n\n${state}`.slice(-4096), {
    reply_markup: new InlineKeyboard().url('Admin Panel', `${config.miniAppUrl}/admin`),
    link_preview_options: { is_disabled: true },
  });
}
