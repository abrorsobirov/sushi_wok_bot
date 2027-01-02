import { saveContact, start } from '../controllers/botController.js';
import { acceptFromBot } from '../controllers/deliveryController.js';
import { checkPayment, savePayment } from '../controllers/paymentController.js';

export function registerBotRoutes(bot) {
  const chat = bot.chatType('private');
  chat.command('start', start);
  chat.on('message:contact', saveContact);
  chat.on('message:successful_payment', savePayment);
  bot.callbackQuery(/^ok:(\d{1,9}):(\d{1,3})$/, acceptFromBot);
  bot.on('pre_checkout_query', checkPayment);
  bot.catch(({ error }) => console.error('Bot xatosi:', error));
}
