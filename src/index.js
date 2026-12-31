import { existsSync } from 'node:fs';
import express from 'express';
import config, { missingSettings, rootDir } from './config/default.js';

const problems = missingSettings();
if (!existsSync(`${rootDir}dist`)) problems.push('Avval "npm run build" ni bajaring.');
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const { app } = await import('./app.js');
const { bot } = await import('./core/bot.js');

express()
  .use(express.static(`${rootDir}dist`))
  .use(app)
  .listen(config.port, '127.0.0.1', () => {
    console.log(`Mini App:    http://localhost:${config.port}`);
    console.log(`Admin Panel: http://localhost:${config.port}/admin`);
  });

try {
  // Polling here would switch off the webhook and silence the bot on Vercel.
  const { url } = await bot.api.getWebhookInfo();
  if (url) {
    console.log("Bot Vercel'da ishlayapti, shuning uchun bu yerda ishga tushirilmadi.");
  } else {
    if (config.miniAppUrl) {
      await bot.api.setChatMenuButton({
        menu_button: { type: 'web_app', text: 'Buyurtma', web_app: { url: config.miniAppUrl } },
      });
    } else {
      console.log("MINI_APP_URL hali yo'q: ngrok manzilini .env fayliga yozib, qayta ishga tushiring.");
    }
    await bot.start({ onStart: (me) => console.log(`Bot ishladi:  https://t.me/${me.username}`) });
  }
} catch (error) {
  console.error('Bot ishga tushmadi. BOT_TOKEN va MINI_APP_URL ni tekshiring:', error.message);
}
