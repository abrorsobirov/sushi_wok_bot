import { InlineKeyboard } from 'grammy';
import config from '../config/default.js';
import { bot } from '../core/bot.js';
import { Order } from '../models/Order.js';
import { deliveryFee, Settings } from '../models/Settings.js';
import { User } from '../models/User.js';
import { topicOf } from '../utils/questions.js';
import { stageName, timeText, TIMES } from './deliveryController.js';
import { isStaff, staffChats } from './staffController.js';

const PAYMENT_NAMES = { payme: 'Payme', click: 'Click' };
const SHOWN_ORDERS = 3;
const spaced = (number) => String(number).replace(/\B(?=(\d{3})+$)/g, ' ');

const QUICK = [
  ['order', 'Zakazim qani?'], ['delivery', 'Yetkazish narxi'], ['payment', "To'lov"],
  ['hours', 'Ish vaqti'], ['address', 'Manzil'],
];

function orderLine(order, now) {
  const line = `№${order.id}: ${order.status === 'kutilmoqda' ? 'qabul qilindi, kassir tasdiqlashini kutyapmiz' : stageName(order.status).toLowerCase()}.`;
  if (!order.minutes || !order.acceptedAt) return line;
  const left = Math.ceil((order.acceptedAt.getTime() + order.minutes * 60000 - now) / 60000);
  return left > 0
    ? `${line} Taxminan ${left} daqiqada yetib boradi.`
    : `${line} Va'da qilingan vaqt o'tibdi, uzr! Kassirdan so'rashingiz mumkin.`;
}

/** The ready answer, or null when only a person knows. */
export function readyAnswer(topic, { settings, orders = [], now = Date.now() }) {
  switch (topic) {
    case 'order': {
      const active = orders.filter((o) => o.status !== 'yetkazildi').slice(0, SHOWN_ORDERS);
      return active.length
        ? `🍣 Zakazingiz holati:\n${active.map((o) => orderLine(o, now)).join('\n')}`
        : `Hozir yo'lda zakazingiz yo'q. Kassir zakazni tasdiqlaganda, qancha vaqtda yetib borishini yozamiz: odatda ${timeText(TIMES[0])}dan ${timeText(TIMES.at(-1))}gacha.`;
    }
    case 'delivery': {
      const fee = deliveryFee(settings);
      return fee ? `🛵 Yetkazib berish narxi: ${spaced(fee)} so'm.` : '🛵 Yetkazib berish hozir bepul.';
    }
    case 'payment': {
      const ways = [
        'naqd', settings.cardNumber && "kartaga o'tkazma",
        ...Object.keys(config.paymentTokens).map((name) => PAYMENT_NAMES[name]),
      ].filter(Boolean);
      return ways.length > 1
        ? `💳 To'lov turlari: ${ways.join(', ')}. Zakaz berayotganda tanlaysiz.`
        : "💵 To'lov naqd, zakaz yetkazilganda.";
    }
    case 'hours': return settings.hours ? `🕒 Ish vaqtimiz: ${settings.hours}` : null;
    case 'address': return settings.address ? `📍 Manzilimiz: ${settings.address}` : null;
    case 'phone': return settings.phone ? `📞 Telefonimiz: ${settings.phone}` : null;
    case 'menu': return '📖 Barcha taomlar va narxlar menyuda. Tugmani bosing.';
    case 'hello': return 'Assalomu alaykum! 🍣 Nimani bilmoqchisiz? Tanlang yoki savolingizni yozing.';
    case 'thanks': return 'Arzimaydi! Yoqimli ishtaha 🍣';
    default: return null;
  }
}

function answerButtons(topic, settings) {
  const keyboard = new InlineKeyboard();
  if (topic === 'thanks') return undefined;
  if (topic === 'hello') {
    // A question without an answer yet has no button.
    QUICK.filter(([id]) => readyAnswer(id, { settings })).forEach(([id, label], i) => {
      keyboard.text(label, `q:${id}`);
      if (i % 2) keyboard.row();
    });
    keyboard.row();
  }
  if (['menu', 'hello'].includes(topic)) keyboard.webApp('Menyuni ochish', config.miniAppUrl).row();
  if (topic === 'order') keyboard.webApp('Zakazni kuzatish', config.miniAppUrl).row();
  return keyboard.text("Kassirdan so'rash", 'q:kassir');
}

/** Sends a question to the staff. Resolves to false if it reached nobody. */
async function askStaff(from, question) {
  const name = [from.first_name, from.last_name].filter(Boolean).join(' ');
  const [user, chats, [last]] = await Promise.all([
    User.save(from.id, { name }), staffChats(), Order.ofUser(from.id),
  ]);
  const text = [
    // The first line is how a reply finds its customer: see replyToCustomer.
    `💬 Savol №${user.id}`,
    `${user.name}${user.phone ? `, ${user.phone}` : ''}`,
    last && `Oxirgi zakazi: №${last.id}, ${stageName(last.status).toLowerCase()}`,
    '', question.slice(0, 3000), '',
    '↩️ Javob berish uchun shu xabarga «Ответить» qilib yozing.',
  ].filter((line) => line !== undefined).join('\n');
  const sent = await Promise.allSettled(chats.map((chat) => bot.api.sendMessage(Number(chat), text)));
  for (const { reason } of sent) if (reason) console.error('Savol xodimga yuborilmadi:', reason.message);
  return sent.some((s) => s.status === 'fulfilled');
}

async function passToStaff(ctx, question) {
  const settings = await Settings.get();
  if (await askStaff(ctx.from, question)) {
    return ctx.reply('Savolingizni kassirga yubordim. Javobini shu yerga yozamiz.');
  }
  return ctx.reply(settings.phone
    ? `Hozir kassirga yubora olmadim. Qo'ng'iroq qiling: ${settings.phone}`
    : "Hozir kassirga yubora olmadim. Birozdan keyin qayta yozib ko'ring.");
}

/** A staff member's reply to a question or to a new order goes to that customer. Resolves to false if it isn't one. */
async function replyToCustomer(ctx) {
  const original = ctx.msg.reply_to_message;
  const found = original?.from?.id === ctx.me.id && original.text?.match(/^(💬 Savol|🔔 Yangi zakaz) №(\d{1,9})\n/u);
  if (!found || !await isStaff(ctx.chat.id)) return false;
  const id = Number(found[2]);
  const user = found[1].endsWith('Savol') ? await User.byId(id) : (await Order.byId(id))?.user;
  if (!user) {
    await ctx.reply('Bu mijoz topilmadi.');
    return true;
  }
  try {
    await bot.api.sendMessage(Number(user.telegramId), `👤 Kassir javobi:\n${ctx.msg.text}`.slice(0, 4096));
    await ctx.reply(`✅ Yuborildi: ${user.name}`);
  } catch (error) {
    console.error('Javob mijozga yuborilmadi:', error.message);
    await ctx.reply(`❌ ${user.name}ga yuborilmadi: mijoz botni to'xtatgan bo'lishi mumkin.`);
  }
  return true;
}

async function answer(ctx, topic, options) {
  const [settings, orders] = await Promise.all([
    Settings.get(), topic === 'order' ? Order.ofUser(ctx.from.id) : [],
  ]);
  const text = readyAnswer(topic, { settings, orders });
  if (!text) return false;
  await ctx.reply(text, { ...options, reply_markup: answerButtons(topic, settings) });
  return true;
}

/** Any text a person writes to the bot. */
export async function chatMessage(ctx) {
  if (await replyToCustomer(ctx)) return;
  const { text, message_id } = ctx.msg;
  // The answer quotes the question, so that «Kassirdan so'rash» can pass the question on.
  const options = { reply_parameters: { message_id, allow_sending_without_reply: true } };
  if (!await answer(ctx, topicOf(text), options)) await passToStaff(ctx, text);
}

/** A button under a ready answer. */
export async function chatButton(ctx) {
  await ctx.answerCallbackQuery();
  const topic = ctx.match[1];
  if (topic !== 'kassir') return answer(ctx, topic);
  const question = ctx.msg?.reply_to_message?.text;
  // Without the question there is nothing to pass on yet, and a greeting alone would tell the staff nothing.
  if (!question || ['hello', 'thanks'].includes(topicOf(question))) {
    return ctx.reply("Savolingizni «kassir» so'zi bilan yozing, masalan: Kassir, sous qo'shib berasizmi?");
  }
  await ctx.editMessageReplyMarkup(); // One question is passed on once.
  return passToStaff(ctx, question);
}

export const textOnly = (ctx) => ctx.reply("Hozircha faqat matnni o'qiy olaman. Savolingizni yozib yuboring.");
