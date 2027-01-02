import { InlineKeyboard } from 'grammy';
import config from '../config/default.js';
import { bot } from '../core/bot.js';
import { User } from '../models/User.js';
import { joinBot } from './staffController.js';

const fullName = (from) => [from.first_name, from.last_name].filter(Boolean).join(' ');

export async function start(ctx) {
  if (ctx.match?.startsWith('staff-')) return joinBot(ctx);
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

const spaced = (number, size) => String(number).replace(new RegExp(`\\B(?=(\\d{${size}})+$)`, 'g'), ' ');

/**
 * The order is already saved, so a failed message must not fail the order.
 * With a transfer, the message also says how much to send to which card.
 */
export async function confirmOrder(telegramId, transfer) {
  let text = 'Buyurtmangiz muvaffaqiyatli qabul qilindi! Kassir tasdiqlagach, qancha vaqtda yetib borishini shu yerga yozamiz 🍣';
  const options = {};
  if (transfer) {
    const { order, settings } = transfer;
    text += `\n\n№${order.id} buyurtma uchun ${spaced(order.total, 3)} so'mni shu kartaga o'tkazing:`
      + `\n${spaced(settings.cardNumber, 4)}\n${settings.cardHolder}`;
    options.reply_markup = new InlineKeyboard().copyText('Karta raqamini nusxalash', settings.cardNumber);
  }
  try {
    await bot.api.sendMessage(telegramId, text, options);
  } catch (error) {
    console.error('Mijozga xabar yuborilmadi:', error.message);
  }
}
