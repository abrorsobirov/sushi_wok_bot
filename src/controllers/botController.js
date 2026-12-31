import { InlineKeyboard } from 'grammy';
import config from '../config/default.js';
import { bot } from '../core/bot.js';
import { User } from '../models/User.js';

const fullName = (from) => [from.first_name, from.last_name].filter(Boolean).join(' ');

export async function start(ctx) {
  await User.save(ctx.from.id, { name: fullName(ctx.from) });
  if (!config.miniAppUrl) {
    return ctx.reply("Ilova manzili hali ulanmagan. .env faylidagi MINI_APP_URL ni to'ldiring.");
  }
  await ctx.reply('Xush kelibsiz! 🍣 Sushi va wok buyurtma qilish uchun tugmani bosing.', {
    reply_markup: new InlineKeyboard().webApp('Buyurtma berish', config.miniAppUrl),
  });
}

export async function saveContact(ctx) {
  const { contact } = ctx.message;
  if (contact.user_id !== ctx.from.id) return;
  await User.save(ctx.from.id, { name: fullName(ctx.from), phone: contact.phone_number });
}

/** The order is already saved, so a failed message must not fail the order. */
export async function confirmOrder(telegramId) {
  try {
    await bot.api.sendMessage(
      telegramId,
      "Buyurtmangiz muvaffaqiyatli qabul qilindi! Kuryerimiz tez orada bog'lanadi 🍣",
    );
  } catch (error) {
    console.error('Mijozga xabar yuborilmadi:', error.message);
  }
}
