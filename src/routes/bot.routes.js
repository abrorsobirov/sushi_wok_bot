import { saveContact, start } from '../controllers/botController.js';

export function registerBotRoutes(bot) {
  const chat = bot.chatType('private');
  chat.command('start', start);
  chat.on('message:contact', saveContact);
  bot.catch(({ error }) => console.error('Bot xatosi:', error));
}
