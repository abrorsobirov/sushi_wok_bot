import { languageFromBot, saveContact, start } from '../controllers/botController.js';
import { chatButton, chatMessage, textOnly } from '../controllers/chatController.js';
import { cancelLogin, leaveFromBot } from '../controllers/loginController.js';
import { checkPayment, savePayment } from '../controllers/paymentController.js';
import { paidFromBot, receiptFromBot } from '../controllers/receiptController.js';
import { feeFromBot, orderFromBot } from '../controllers/staffController.js';

export function registerBotRoutes(bot) {
  const chat = bot.chatType('private');
  chat.command('start', start);
  chat.command('chiqish', leaveFromBot);
  chat.on('message:contact', saveContact);
  chat.on('message:successful_payment', savePayment);
  chat.on('message:text', chatMessage);
  chat.on(['message:photo', 'message:document'], receiptFromBot);
  chat.on(['message:voice', 'message:video', 'message:video_note', 'message:audio'], textOnly);
  bot.callbackQuery(/^(ok|st):(\d{1,9}):(\w+)(?::(\w+))?$/, orderFromBot);
  bot.callbackQuery(/^fee:(\d{1,9}):(\d{1,7}|edit)(?::(\d{1,7}|yoq))?$/, feeFromBot);
  bot.callbackQuery(/^paid:(\d{1,9})$/, paidFromBot);
  bot.callbackQuery(/^lang:(ru|uz|en)$/, languageFromBot);
  bot.callbackQuery(/^q:(order|delivery|payment|hours|address|kassir)$/, chatButton);
  bot.callbackQuery('login:bekor', cancelLogin);
  bot.on('pre_checkout_query', checkPayment);
  bot.catch(({ error }) => console.error('Bot xatosi:', error));
}
