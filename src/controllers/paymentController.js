import config from '../config/default.js';
import { bot } from '../core/bot.js';
import { BadRequest } from '../middlewares/auth.middleware.js';
import { Order } from '../models/Order.js';
import { confirmOrder } from './botController.js';
import { notifyStaff } from './staffController.js';

// Telegram counts UZS in tiyin.
const tiyin = (som) => som * 100;

export async function invoiceLink(order) {
  try {
    return await bot.api.createInvoiceLink(
      `Buyurtma №${order.id}`,
      order.items.map((i) => `${i.name} × ${i.qty}`).join(', ').slice(0, 255),
      String(order.id),
      config.paymentTokens[order.payment],
      'UZS',
      [{ label: 'Jami', amount: tiyin(order.total) }],
    );
  } catch (error) {
    console.error("To'lov havolasi yaratilmadi:", error.message);
    throw new BadRequest("Bu summani onlayn to'lab bo'lmadi. Naqd to'lovni tanlang.");
  }
}

/** Lets the customer pay later for an order they left unpaid. */
export async function payOrder(req, res) {
  const id = Number(req.params.id);
  const order = Number.isInteger(id) && id > 0 && id < 2 ** 31 ? await Order.byId(id) : null;
  if (!order || order.user.telegramId !== BigInt(req.telegramUser.id)) {
    throw new BadRequest('Buyurtma topilmadi.');
  }
  if (order.paidAt) throw new BadRequest("Bu buyurtma to'langan.");
  if (!config.paymentTokens[order.payment]) throw new BadRequest("Onlayn to'lov hozir ishlamayapti.");
  res.json({ invoiceUrl: await invoiceLink(order) });
}

/** Returns why this payment must be refused, or null if it is fine. */
export function paymentProblem(order, { currency, total_amount: amount }) {
  if (!order) return 'Buyurtma topilmadi.';
  if (order.paidAt) return "Bu buyurtma to'langan.";
  if (currency !== 'UZS' || amount !== tiyin(order.total)) return "Summa o'zgargan. Qayta buyurtma bering.";
  return null;
}

/** Telegram's last question before it takes the money. It waits 10 seconds for the answer. */
export async function checkPayment(ctx) {
  const query = ctx.preCheckoutQuery;
  const problem = paymentProblem(await Order.byId(Number(query.invoice_payload)), query);
  await ctx.answerPreCheckoutQuery(!problem, problem ? { error_message: problem } : undefined);
}

export async function savePayment(ctx) {
  const payment = ctx.message.successful_payment;
  const id = Number(payment.invoice_payload);
  const isNew = await Order.markPaid(id, payment.provider_payment_charge_id);
  // Telegram may send the same payment twice.
  if (!isNew) return;
  const order = await Order.byId(id);
  await Promise.all([confirmOrder(ctx.from.id), notifyStaff(order, order.user)]);
}
