import { InlineKeyboard } from 'grammy';
import config from '../config/default.js';
import { bot } from '../core/bot.js';
import { BadRequest } from '../middlewares/auth.middleware.js';
import { t } from '../utils/i18n.js';
import { Order } from '../models/Order.js';
import { Settings } from '../models/Settings.js';
import { tellTotal } from './botController.js';

/** Delivery times in minutes that staff may promise. */
export const TIMES = [30, 40, 60, 90];

/** What an order goes through, with the staff's button that leads there. */
export const STAGES = [
  { status: 'kutilmoqda', name: 'Yangi zakaz' },
  { status: 'tasdiqlandi', name: 'Tayyorlanmoqda' },
  { status: 'kuryer', name: 'Kuryer kutilmoqda', button: '🍣 Tayyor, kuryer kutilmoqda' },
  { status: 'yolda', name: "Kuryer yo'lda", button: "🚗 Kuryer yo'lga chiqdi" },
  { status: 'yetkazildi', name: 'Yetkazildi', button: '🏁 Yetkazildi' },
];
const stageIndex = (status) => STAGES.findIndex((stage) => stage.status === status);
export const stageName = (status) => STAGES[stageIndex(status)].name;

/** "40 daqiqa" or "1,5 soat", for staff in Uzbek. */
export function timeText(minutes, language = 'uz') {
  if (minutes === 60) return t(language, '1 soat');
  return minutes === 90 ? t(language, '1,5 soat') : t(language, '{n} daqiqa', { n: minutes });
}

/** Usual prices of delivery. Any other is written by hand. */
const FEES = [5000, 10000, 15000, 20000, 25000, 30000];
const MAX_FEE = 5_000_000;
const thousands = (number) => String(number).replace(/\B(?=(\d{3})+$)/g, ' ');

/** Buttons to choose the price of delivery. Each says what the price was, so that two people can't undo each other. */
function feeButtons({ id, feePending, deliveryFee }) {
  const keyboard = new InlineKeyboard();
  const was = feePending ? 'yoq' : deliveryFee;
  FEES.forEach((fee, i) => {
    keyboard.text(`🛵 ${thousands(fee)}`, `fee:${id}:${fee}:${was}`);
    if (i % 3 === 2) keyboard.row();
  });
  return keyboard.text('Bepul', `fee:${id}:0:${was}`).row();
}

/** What staff can do next with an order, as buttons under its message in the bot. */
export function orderButtons(order, isPricing = order.feePending) {
  const { id, status } = order;
  if (isPricing) return feeButtons(order).url('Admin Panel', `${config.miniAppUrl}/admin`);
  const keyboard = new InlineKeyboard();
  const at = stageIndex(status);
  if (at === 0) {
    TIMES.forEach((minutes, i) => {
      keyboard.text(`✅ ${timeText(minutes)}`, `ok:${id}:${minutes}`);
      if (i % 2) keyboard.row();
    });
    if (order.feeBy && !order.paidAt) keyboard.text("✏️ Yetkazish narxini o'zgartirish", `fee:${id}:edit`).row();
  } else {
    const next = STAGES[at + 1];
    if (next) keyboard.text(next.button, `st:${id}:${status}:${next.status}`).row();
    keyboard.text('↩️ Orqaga', `st:${id}:${status}:${STAGES[at - 1].status}`);
  }
  return keyboard.url('Admin Panel', `${config.miniAppUrl}/admin`);
}

/** The order has already changed, and the app shows it too, so a failed message fails nothing. */
async function tellCustomer(id, text, minutes) {
  const { user } = await Order.byId(id);
  const { language } = user;
  const message = t(language, text, { id, time: timeText(minutes, language) });
  try {
    await bot.api.sendMessage(Number(user.telegramId), message, {
      reply_markup: new InlineKeyboard().webApp(t(language, 'Zakazni kuzatish'), config.miniAppUrl),
    });
  } catch (error) {
    console.error('Mijozga xabar yuborilmadi:', error.message);
  }
}

/**
 * Adds the price of delivery to an order and tells the customer the whole sum. `was` is the price before, null if none.
 * Resolves to false if someone else has changed it since, or the order is paid or delivered.
 */
export async function priceDelivery(id, fee, was, by) {
  if (!Number.isInteger(fee) || fee < 0 || fee > MAX_FEE || (fee > 0 && fee < 1000)) {
    throw new BadRequest("Yetkazish narxini to'liq yozing, masalan 15000. Bepul bo'lsa: 0.");
  }
  if (was !== null && !Number.isInteger(was)) throw new BadRequest("Noto'g'ri narx.");
  if (!await Order.setFee(id, fee, was, by)) return false;
  if (fee !== was) {
    const [order, settings] = await Promise.all([Order.byId(id), Settings.get()]);
    await tellTotal(order, settings);
  }
  return true;
}

/**
 * Accepts an order and tells the customer when it arrives.
 * With `again`, gives an accepted order a new time, for example when the courier is late.
 * Resolves to false if the order is in another state, for example accepted by someone else.
 */
export async function acceptOrder(id, minutes, again = false) {
  if (!TIMES.includes(minutes)) throw new BadRequest('Yetkazish vaqtini tanlang.');
  if (!await (again ? Order.setTime(id, minutes) : Order.accept(id, minutes))) return false;
  const text = again
    ? "🕒 №{id} buyurtmangiz vaqti o'zgardi.\nEndi taxminan {time}da yetib boradi."
    : '✅ №{id} buyurtmangiz tasdiqlandi, tayyorlanmoqda!\nTaxminan {time}da yetib boradi 🍣';
  await tellCustomer(id, text, minutes);
  return true;
}

/**
 * Moves an order one stage on, or one back after a wrong tap.
 * Resolves to false if it was no longer at `from`, for example moved by someone else.
 */
export async function moveOrder(id, from, to) {
  const [a, b] = [stageIndex(from), stageIndex(to)];
  // Accepting needs a delivery time: see acceptOrder.
  if (a < 0 || b < 0 || Math.abs(a - b) !== 1 || a === 0) throw new BadRequest("Noto'g'ri holat.");
  if (!await Order.move(id, from, to)) return false;
  if (b > a && to === 'yolda') {
    await tellCustomer(id, "🚗 №{id} buyurtmangiz yo'lga chiqdi. Kuryer sizga kelyapti!");
  }
  if (b > a && to === 'yetkazildi') {
    await tellCustomer(id, '🏁 №{id} buyurtmangiz yetkazildi. Yoqimli ishtaha! 🍣');
  }
  return true;
}
