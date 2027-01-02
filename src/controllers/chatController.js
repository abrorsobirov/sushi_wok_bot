import { InlineKeyboard } from 'grammy';
import config from '../config/default.js';
import { bot } from '../core/bot.js';
import { BadRequest, parseId } from '../middlewares/auth.middleware.js';
import { Order } from '../models/Order.js';
import { deliveryType, Settings } from '../models/Settings.js';
import { User } from '../models/User.js';
import { accountOf, nameLink } from '../utils/customer.js';
import { t } from '../utils/i18n.js';
import { paymentLinks } from '../utils/payments.js';
import { topicOf } from '../utils/questions.js';
import { stageName, timeText, TIMES } from './deliveryController.js';
import { loginFromBot, sendSiteCode } from './loginController.js';
import { feeFromReply, isStaff, staffChats } from './staffController.js';
import { weekHours } from '../utils/hours.js';

const PAYMENT_NAMES = { payme: 'Payme', click: 'Click' };
const SHOWN_ORDERS = 3;
const spaced = (number) => String(number).replace(/\B(?=(\d{3})+$)/g, ' ');

const QUICK = [
  ['order', 'Zakazim qani?'], ['delivery', 'Yetkazish narxi'], ['payment', "To'lov"],
  ['hours', 'Ish vaqti'], ['address', 'Manzil'],
];

const STAGE_TEXTS = {
  kutilmoqda: 'qabul qilindi, kassir tasdiqlashini kutyapmiz',
  tasdiqlandi: 'tayyorlanmoqda',
  kuryer: 'kuryer kutilmoqda',
  yolda: "kuryer yo'lda",
};

function orderLine(order, now, say) {
  const line = `№${order.id}: ${say(STAGE_TEXTS[order.status])}.`;
  if (!order.minutes || !order.acceptedAt) return line;
  const left = Math.ceil((order.acceptedAt.getTime() + order.minutes * 60000 - now) / 60000);
  return `${line} ${left > 0
    ? say('Taxminan {n} daqiqada yetib boradi.', { n: left })
    : say("Va'da qilingan vaqt o'tibdi, uzr! Kassirdan so'rashingiz mumkin.")}`;
}

/** The ready answer, or null when only a person knows. */
export function readyAnswer(topic, { settings, language, orders = [], now = Date.now() }) {
  const say = (text, values) => t(language, text, values);
  switch (topic) {
    case 'order': {
      const active = orders.filter((o) => o.status !== 'yetkazildi').slice(0, SHOWN_ORDERS);
      if (active.length) {
        return [say('🍣 Zakazingiz holati:'), ...active.map((o) => orderLine(o, now, say))].join('\n');
      }
      return say("Hozir yo'lda zakazingiz yo'q. Kassir zakazni tasdiqlaganda, qancha vaqtda yetib borishini yozamiz: odatda {from}dan {to}gacha.", {
        from: timeText(TIMES[0], language), to: timeText(TIMES.at(-1), language),
      });
    }
    case 'delivery': {
      const type = deliveryType(settings);
      if (type === 'kassir') {
        return say("🛵 Yetkazib berish pullik. Zakaz berganingizdan keyin kassir narxini qo'shib, jami summani shu yerga yozadi.");
      }
      return type === 'bepul'
        ? say('🛵 Yetkazib berish hozir bepul.')
        : say("🛵 Yetkazib berish: 1 km uchun {sum} so'm, eng kami ham shu. Savatchada manzilni yozsangiz, aniq narxi chiqadi.", {
          sum: spaced(settings.deliveryPerKm),
        });
    }
    case 'payment': {
      const ways = [
        say('naqd'), settings.cardNumber && say("kartaga o'tkazma"),
        ...Object.keys({ ...config.paymentTokens, ...paymentLinks(settings) }).map((name) => PAYMENT_NAMES[name]),
      ].filter(Boolean);
      return ways.length > 1
        ? say("💳 To'lov turlari: {ways}. Zakaz berayotganda tanlaysiz.", { ways: ways.join(', ') })
        : say("💵 To'lov naqd, zakaz yetkazilganda.");
    }
    case 'hours': {
      if (!settings.hours) return null;
      const week = weekHours(settings.hours, language);
      const text = week ? week.map(({ name, time }) => `\n${name}: ${time}`).join('') : settings.hours;
      return say('🕒 Ish vaqtimiz: {text}', { text });
    }
    case 'address': return settings.address ? say('📍 Manzilimiz: {text}', { text: settings.address }) : null;
    case 'phone': return settings.phone ? say('📞 Telefonimiz: {text}', { text: settings.phone }) : null;
    case 'menu': return say('📖 Barcha taomlar va narxlar menyuda. Tugmani bosing.');
    case 'hello': return say('Assalomu alaykum! 🍣 Nimani bilmoqchisiz? Tanlang yoki savolingizni yozing.');
    case 'thanks': return say('Arzimaydi! Yoqimli ishtaha 🍣');
    default: return null;
  }
}

function answerButtons(topic, settings, language) {
  const keyboard = new InlineKeyboard();
  if (topic === 'thanks') return undefined;
  if (topic === 'hello') {
    // A question without an answer yet has no button.
    QUICK.filter(([id]) => readyAnswer(id, { settings })).forEach(([id, label], i) => {
      keyboard.text(t(language, label), `q:${id}`);
      if (i % 2) keyboard.row();
    });
    keyboard.row();
  }
  if (['menu', 'hello'].includes(topic)) keyboard.webApp(t(language, 'Menyuni ochish'), config.miniAppUrl).row();
  if (topic === 'order') keyboard.webApp(t(language, 'Zakazni kuzatish'), config.miniAppUrl).row();
  return keyboard.text(t(language, "Kassirdan so'rash"), 'q:kassir');
}

/** Sends a question to the staff. Resolves to false if it reached nobody. */
async function askStaff(from, question) {
  const name = [from.first_name, from.last_name].filter(Boolean).join(' ');
  const [user, chats, [last]] = await Promise.all([
    User.save(from.id, { name, username: from.username }), staffChats(), Order.ofUser(from.id),
  ]);
  const text = [
    // The first line is how a reply finds its customer: see replyToCustomer.
    `💬 Savol №${user.id}`,
    `Mijoz: ${[user.name, accountOf(user), user.phone].filter(Boolean).join(', ')}`,
    `Til: ${{ ru: 'ruscha', uz: "o'zbekcha", en: 'inglizcha' }[user.language]}`,
    last && `Oxirgi zakazi: №${last.id}, ${stageName(last.status).toLowerCase()}`,
    '', question.slice(0, 3000), '',
    '↩️ Javob berish uchun shu xabarga «Ответить» qilib yozing.',
  ].filter((line) => line !== undefined).join('\n');
  const sent = await Promise.allSettled(chats.map((chat) => bot.api.sendMessage(Number(chat), text, {
    entities: nameLink(text, user),
  })));
  for (const { reason } of sent) if (reason) console.error('Savol xodimga yuborilmadi:', reason.message);
  return sent.some((s) => s.status === 'fulfilled');
}

/** People who never opened the app are not in the database yet. */
const languageOf = async (from) => (await User.byTelegramId(from.id))?.language ?? 'ru';

async function passToStaff(ctx, question) {
  const [settings, language] = await Promise.all([Settings.get(), languageOf(ctx.from)]);
  if (await askStaff(ctx.from, question)) {
    return ctx.reply(t(language, 'Savolingizni kassirga yubordim. Javobini shu yerga yozamiz.'));
  }
  return ctx.reply(settings.phone
    ? t(language, "Hozir kassirga yubora olmadim. Qo'ng'iroq qiling: {phone}", { phone: settings.phone })
    : t(language, "Hozir kassirga yubora olmadim. Birozdan keyin qayta yozib ko'ring."));
}

const writeTo = (user, text) =>
  bot.api.sendMessage(Number(user.telegramId), `${t(user.language, '👤 Kassir javobi:')}\n${text}`.slice(0, 4096));

/** A message written to the customer in the Admin Panel. */
export async function messageFromPanel(req, res) {
  const id = parseId(req.params.id);
  const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 1000) : '';
  if (!text) throw new BadRequest('Xabarni yozing.');
  const order = await Order.byId(id);
  if (!order) return res.status(404).json({ error: 'Topilmadi.' });
  try {
    await writeTo(order.user, text);
  } catch (error) {
    console.error('Xabar mijozga yuborilmadi:', error.message);
    throw new BadRequest("Yuborilmadi: mijoz botni to'xtatgan bo'lishi mumkin. Qo'ng'iroq qiling.");
  }
  res.status(204).end();
}

/** A staff member's reply to a question or to a new order goes to that customer. Resolves to false if it isn't one. */
async function replyToCustomer(ctx) {
  const original = ctx.msg.reply_to_message;
  const found = original?.from?.id === ctx.me.id && original.text?.match(/^(💬 Savol|🔔 Yangi zakaz) №(\d{1,9})\n/u);
  if (!found || !await isStaff(ctx.chat.id)) return false;
  const id = Number(found[2]);
  const order = found[1].endsWith('Savol') ? null : await Order.byId(id);
  if (await feeFromReply(ctx, order)) return true;
  const user = order ? order.user : await User.byId(id);
  if (!user) {
    await ctx.reply('Bu mijoz topilmadi.');
    return true;
  }
  try {
    await writeTo(user, ctx.msg.text);
    await ctx.reply(`✅ Yuborildi: ${user.name}`);
  } catch (error) {
    console.error('Javob mijozga yuborilmadi:', error.message);
    await ctx.reply(`❌ ${user.name}ga yuborilmadi: mijoz botni to'xtatgan bo'lishi mumkin.`);
  }
  return true;
}

async function answer(ctx, topic, options) {
  const [settings, language, orders] = await Promise.all([
    Settings.get(), languageOf(ctx.from), topic === 'order' ? Order.ofUser(ctx.from.id) : [],
  ]);
  const text = readyAnswer(topic, { settings, language, orders });
  if (!text) return false;
  await ctx.reply(text, { ...options, reply_markup: answerButtons(topic, settings, language) });
  return true;
}

/** Any text a person writes to the bot. */
export async function chatMessage(ctx) {
  if (await replyToCustomer(ctx) || await loginFromBot(ctx) || await sendSiteCode(ctx)) return;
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
    return ctx.reply(t(
      await languageOf(ctx.from),
      "Savolingizni «kassir» so'zi bilan yozing, masalan: Kassir, sous qo'shib berasizmi?",
    ));
  }
  await ctx.editMessageReplyMarkup(); // One question is passed on once.
  return passToStaff(ctx, question);
}

export const textOnly = async (ctx) =>
  ctx.reply(t(await languageOf(ctx.from), "Hozircha faqat matnni o'qiy olaman. Savolingizni yozib yuboring."));
