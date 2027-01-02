import { InlineKeyboard } from 'grammy';
import config from '../config/default.js';
import { createSiteCode, hashSiteCode, isAdminPassword, isPassword } from '../middlewares/auth.middleware.js';
import { BotLogin } from '../models/BotLogin.js';
import { Cashier } from '../models/Cashier.js';
import { SiteCode } from '../models/SiteLogin.js';
import { User } from '../models/User.js';
import { t } from '../utils/i18n.js';
import { ADMIN, connectStaff, leaveChat, staffIdOf } from './staffController.js';

/** "admin" or "kassir" if the message is only that word. In a longer message it is a customer's question. */
export function roleIn(text) {
  const word = text.trim().toLowerCase().match(/^\/?(admin|админ|kassir|кассир)[.!]?$/)?.[1];
  if (!word) return null;
  return ['admin', 'админ'].includes(word) ? 'admin' : 'kassir';
}

const languageOf = async (ctx) => (await User.byTelegramId(ctx.from.id))?.language ?? 'ru';
const cancelButton = (language) => new InlineKeyboard().text(t(language, 'Bekor qilish'), 'login:bekor');

/**
 * Lets staff sign in by writing to the bot. Resolves to false if the message has nothing to do with it.
 * While a password is awaited no message may go on to the staff as a question.
 */
export async function loginFromBot(ctx) {
  const id = BigInt(ctx.from.id);
  const { text, message_id: messageId } = ctx.msg;
  // Telegram repeats a message when an answer was slow. By then a password would look like a question.
  if (await BotLogin.isHandled(id, messageId)) return true;
  const role = roleIn(text);
  if (role) {
    const language = await languageOf(ctx);
    await BotLogin.ask(id, role);
    await ctx.reply(t(language, role === 'admin'
      ? '🔐 Admin parolini yozing.'
      : "🔐 Kassir parolini yozing.\n\nMijoz bo'lsangiz, «Bekor qilish»ni bosib, savolingizni to'liq yozing."), {
      reply_markup: cancelButton(language),
    });
    return true;
  }
  const login = await BotLogin.waiting(id);
  if (!login) return false;

  const isDeleted = await ctx.deleteMessage().then(() => true, () => false);
  const note = isDeleted ? '' : "\n\n❗️ Parol yozilgan xabarni o'zingiz o'chiring.";
  if (!await BotLogin.takeTry(id, messageId)) {
    const language = await languageOf(ctx);
    await ctx.reply(t(language, "Juda ko'p urinish bo'ldi. 15 daqiqadan keyin qayta yozing."), { reply_markup: cancelButton(language) });
    return true;
  }
  const password = text.trim();
  const cashier = login.role === 'kassir' ? (await Cashier.all()).find((c) => isPassword(password, c.passwordHash)) : null;
  if (!cashier && !(login.role === 'admin' && isAdminPassword(password))) {
    const language = await languageOf(ctx);
    await ctx.reply(t(language, "❌ Parol noto'g'ri. Qayta yozing yoki «Bekor qilish»ni bosing."), { reply_markup: cancelButton(language) });
    return true;
  }
  await BotLogin.done(id);
  await connectStaff(ctx, cashier?.id ?? ADMIN, cashier, note);
  return true;
}

export async function cancelLogin(ctx) {
  await BotLogin.cancel(BigInt(ctx.from.id));
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(t(await languageOf(ctx), 'Bekor qilindi. Savolingizni yozishingiz mumkin.'));
}

/** "kod" from a connected chat: a one-time code for the Admin Panel. Resolves to false for everyone else. */
export async function sendSiteCode(ctx) {
  if (!/^\/?(kod|код)[.!]?$/i.test(ctx.msg.text.trim())) return false;
  const id = await staffIdOf(ctx.chat.id);
  if (id === null) return false;
  const code = createSiteCode();
  await SiteCode.save(id, hashSiteCode(code));
  await ctx.reply(`🔑 Saytga kirish kodi: <code>${code}</code>\n\n5 daqiqa ishlaydi, bir marta. Hech kimga bermang.`, {
    parse_mode: 'HTML', reply_markup: new InlineKeyboard().url('Admin Panel', `${config.miniAppUrl}/admin`),
  });
  return true;
}

/** /chiqish: no more orders in this chat. */
export async function leaveFromBot(ctx) {
  await ctx.reply(await leaveChat(ctx.chat.id)
    ? "Chiqdingiz. Yangi zakazlar bu yerga kelmaydi. Qaytish uchun «admin» yoki «kassir» deb yozing."
    : 'Siz ulanmagansiz.');
}
