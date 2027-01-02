import { InlineKeyboard } from 'grammy';
import config from '../config/default.js';
import { bot } from '../core/bot.js';
import { LANGUAGES, t } from '../utils/i18n.js';
import { isManual, isOffered, paymentLinks } from '../utils/payments.js';
import { User } from '../models/User.js';
import { joinBot } from './staffController.js';

const fullName = (from) => [from.first_name, from.last_name].filter(Boolean).join(' ');

export async function start(ctx) {
  if (ctx.match?.startsWith('staff-')) return joinBot(ctx);
  const user = await User.save(ctx.from.id, { name: fullName(ctx.from), username: ctx.from.username });
  if (!config.miniAppUrl) {
    return ctx.reply("Ilova manzili hali ulanmagan. .env faylidagi MINI_APP_URL ni to'ldiring.");
  }
  const [text, options] = welcome(user.language);
  try {
    await ctx.replyWithPhoto(`${config.miniAppUrl}/images/welcome.jpg`, { caption: text, ...options });
  } catch (error) {
    // The button matters more than the logo above it.
    console.error('Logotip yuborilmadi:', error.message);
    await ctx.reply(text, options);
  }
}

const LANGUAGE_NAMES = { ru: '🇷🇺 Русский', uz: "🇺🇿 O'zbekcha", en: '🇬🇧 English' };

function welcome(language) {
  const keyboard = new InlineKeyboard().webApp(`🍣 ${t(language, 'Buyurtma berish')}`, config.miniAppUrl).row();
  for (const other of LANGUAGES) if (other !== language) keyboard.text(LANGUAGE_NAMES[other], `lang:${other}`);
  return [
    t(language, 'Xush kelibsiz! 🍣 Sushi va wok buyurtma qilish uchun tugmani bosing.'), { reply_markup: keyboard },
  ];
}

/** From now on the app, the bot and the chat's menu button speak this language. */
export async function changeLanguage(telegramId, language) {
  await User.setLanguage(telegramId, language);
  try {
    await bot.api.setChatMenuButton({
      chat_id: telegramId,
      menu_button: { type: 'web_app', text: `🍣 ${t(language, 'Buyurtma berish')}`, web_app: { url: config.miniAppUrl } },
    });
  } catch (error) {
    console.error("Menyu tugmasi o'zgarmadi:", error.message);
  }
}

/** A language button under the welcome message. */
export async function languageFromBot(ctx) {
  const language = ctx.match[1];
  await User.save(ctx.from.id, { name: fullName(ctx.from), username: ctx.from.username });
  await changeLanguage(ctx.from.id, language);
  await ctx.answerCallbackQuery();
  const [text, options] = welcome(language);
  // Messages from before the logo are plain text.
  if (ctx.msg?.photo) await ctx.editMessageCaption({ caption: text, ...options });
  else await ctx.editMessageText(text, options);
}

export async function saveContact(ctx) {
  const { contact } = ctx.message;
  if (contact.user_id !== ctx.from.id) return;
  await User.save(ctx.from.id, { name: fullName(ctx.from), username: ctx.from.username, phone: contact.phone_number });
}

const PAYMENT_NAMES = { payme: 'Payme', click: 'Click' };
const spaced = (number) => String(number).replace(/\B(?=(\d{3})+$)/g, ' ');

/** How to pay for an order whose payment staff confirm: { text, entities, reply_markup }, to come after `before`. */
function howToPay(before, order, settings, language) {
  const url = paymentLinks(settings)[order.payment];
  const values = { id: order.id, sum: spaced(order.total) };
  const receipt = `\n\n${t(language, "O'tkazgach, chekni shu yerga yuboring: rasm yoki PDF.")}`;
  if (url) {
    const name = PAYMENT_NAMES[order.payment];
    return {
      text: `${before}\n\n${t(language, "№{id} buyurtma uchun {sum} so'mni {name} orqali to'lang.", { ...values, name })}${receipt}`,
      reply_markup: new InlineKeyboard().url(t(language, "{name} orqali to'lash", { name }), url),
    };
  }
  const { cardNumber, cardHolder } = settings;
  const start = `${before}\n\n${t(language, "№{id} buyurtma uchun {sum} so'mni shu kartaga o'tkazing:", values)}\n`;
  return {
    text: `${start}${cardNumber}\n${cardHolder}${receipt}`,
    // A tap on the number itself copies it in every Telegram app, also where the button doesn't.
    entities: [{ type: 'code', offset: start.length, length: cardNumber.length }],
    reply_markup: new InlineKeyboard().copyText(t(language, 'Karta raqamini nusxalash'), cardNumber),
  };
}

/** The order is already saved, so a failed message fails nothing. */
async function tell({ telegramId }, { text, ...options }) {
  try {
    await bot.api.sendMessage(Number(telegramId), text, options);
  } catch (error) {
    console.error('Mijozga xabar yuborilmadi:', error.message);
  }
}

/** If staff confirm the payment, the message also says how much to pay and where, once the sum is known. */
export async function confirmOrder(user, { order, settings } = {}) {
  const { language } = user;
  const text = t(language, 'Buyurtmangiz muvaffaqiyatli qabul qilindi! Kassir tasdiqlagach, qancha vaqtda yetib borishini shu yerga yozamiz 🍣');
  if (order?.feePending) {
    const next = order.payment === 'naqd'
      ? "🛵 Yetkazib berish pullik. Kassir narxini qo'shib, jami summani shu yerga yozadi."
      : "🛵 Yetkazib berish pullik. Kassir narxini qo'shib, jami summani shu yerga yozadi. Pulni shundan keyin to'laysiz.";
    return tell(user, { text: `${text}\n\n${t(language, next)}` });
  }
  return tell(user, order && isManual(order.payment) ? howToPay(text, order, settings, language) : { text });
}

/** Staff wrote the price of delivery: tells the customer the whole sum and, if they pay by card, where to pay it. */
export async function tellTotal(order, settings) {
  const { user } = order;
  const { language } = user;
  const values = {
    id: order.id, food: spaced(order.total - order.deliveryFee), fee: spaced(order.deliveryFee), sum: spaced(order.total),
  };
  const text = [
    t(language, order.deliveryFee
      ? "🛵 №{id} buyurtma\nTaomlar: {food} so'm\nYetkazish: {fee} so'm\nJami: {sum} so'm"
      : "🛵 №{id} buyurtma\nYetkazish: bepul\nJami: {sum} so'm", values),
    t(language, "Savolingiz bo'lsa yoki fikringiz o'zgarsa, shu yerga yozing."),
  ].join('\n\n');
  const canPay = isManual(order.payment) && isOffered(order.payment, settings);
  return tell(user, canPay ? howToPay(text, order, settings, language) : {
    text, reply_markup: new InlineKeyboard().webApp(t(language, 'Zakazni kuzatish'), config.miniAppUrl),
  });
}
