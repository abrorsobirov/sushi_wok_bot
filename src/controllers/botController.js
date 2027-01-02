import { InlineKeyboard } from 'grammy';
import config from '../config/default.js';
import { bot } from '../core/bot.js';
import { LANGUAGES, t } from '../utils/i18n.js';
import { paymentLinks } from '../utils/payments.js';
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

/**
 * The order is already saved, so a failed message must not fail the order.
 * If staff confirm the payment, the message also says how much to pay and where.
 */
export async function confirmOrder({ telegramId, language }, transfer) {
  let text = t(language, 'Buyurtmangiz muvaffaqiyatli qabul qilindi! Kassir tasdiqlagach, qancha vaqtda yetib borishini shu yerga yozamiz 🍣');
  const options = {};
  if (transfer) {
    const { order, settings } = transfer;
    const url = paymentLinks(settings)[order.payment];
    const values = { id: order.id, sum: spaced(order.total) };
    text += url
      ? `\n\n${t(language, "№{id} buyurtma uchun {sum} so'mni {name} orqali to'lang.", { ...values, name: PAYMENT_NAMES[order.payment] })}`
      : `\n\n${t(language, "№{id} buyurtma uchun {sum} so'mni shu kartaga o'tkazing:", values)}`
        + `\n${settings.cardNumber}\n${settings.cardHolder}`;
    // A tap on the number itself copies it in every Telegram app, also where the button doesn't.
    if (!url) {
      options.entities = [{ type: 'code', offset: text.lastIndexOf(settings.cardNumber), length: settings.cardNumber.length }];
    }
    text += `\n\n${t(language, "O'tkazgach, chekni shu yerga yuboring: rasm yoki PDF.")}`;
    options.reply_markup = url
      ? new InlineKeyboard().url(t(language, "{name} orqali to'lash", { name: PAYMENT_NAMES[order.payment] }), url)
      : new InlineKeyboard().copyText(t(language, 'Karta raqamini nusxalash'), settings.cardNumber);
  }
  try {
    await bot.api.sendMessage(Number(telegramId), text, options);
  } catch (error) {
    console.error('Mijozga xabar yuborilmadi:', error.message);
  }
}
