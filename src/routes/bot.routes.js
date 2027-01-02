import { languageFromBot, saveContact, start } from '../controllers/botController.js';
import { chatButton, chatMessage, textOnly } from '../controllers/chatController.js';
import { checkPayment, savePayment } from '../controllers/paymentController.js';
import { orderFromBot } from '../controllers/staffController.js';

export function registerBotRoutes(bot) {
  const chat = bot.chatType('private');
  chat.command('start', start);
  chat.on('message:contact', saveContact);
  chat.on('message:successful_payment', savePayment);
  chat.on('message:text', chatMessage);
  chat.on(['message:photo', 'message:voice', 'message:video', 'message:video_note', 'message:document', 'message:audio'], textOnly);
  bot.callbackQuery(/^(ok|st):(\d{1,9}):(\w+)(?::(\w+))?$/, orderFromBot);
  bot.callbackQuery(/^lang:(ru|uz|en)$/, languageFromBot);
  bot.callbackQuery(/^q:(order|delivery|payment|hours|address|kassir)$/, chatButton);
  bot.on('pre_checkout_query', checkPayment);
  bot.catch(({ error }) => console.error('Bot xatosi:', error));
}
