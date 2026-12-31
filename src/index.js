import { existsSync } from 'node:fs';
import express from 'express';
import config, { rootDir } from './config/default.js';

const problems = [
  !config.botToken && "BOT_TOKEN yo'q: .env fayliga BotFather tokenini yozing.",
  !config.databaseUrl && "DATABASE_URL yo'q: avval \"neon deploy\" ni bajaring.",
  !existsSync(`${rootDir}miniapp/dist`) && 'Avval "npm run build" ni bajaring.',
].filter(Boolean);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const { bot } = await import('./core/bot.js');
const { errorHandler, localOnly } = await import('./middlewares/auth.middleware.js');
const { adminRoutes } = await import('./routes/admin.routes.js');
const { registerBotRoutes } = await import('./routes/bot.routes.js');
const { clientRoutes } = await import('./routes/client.routes.js');

function serve(site, routes, ...guards) {
  return express()
    .disable('x-powered-by')
    .use(...guards, express.json())
    .use('/api', routes)
    .use('/images', express.static(`${rootDir}public/images`))
    .use(express.static(`${rootDir}${site}/dist`))
    .use(errorHandler);
}

// Two servers on purpose: ngrok opens only the first one to the internet.
serve('miniapp', clientRoutes).listen(config.port, '127.0.0.1', () =>
  console.log(`Mini App:    http://localhost:${config.port}`),
);
serve('admin', adminRoutes, localOnly).listen(config.adminPort, '127.0.0.1', () =>
  console.log(`Admin Panel: http://localhost:${config.adminPort}`),
);

registerBotRoutes(bot);
try {
  if (config.miniAppUrl) {
    await bot.api.setChatMenuButton({
      menu_button: { type: 'web_app', text: 'Buyurtma', web_app: { url: config.miniAppUrl } },
    });
  } else {
    console.log("MINI_APP_URL hali yo'q: ngrok manzilini .env fayliga yozib, qayta ishga tushiring.");
  }
  await bot.start({ onStart: (me) => console.log(`Bot ishladi:  https://t.me/${me.username}`) });
} catch (error) {
  console.error('Bot ishga tushmadi. BOT_TOKEN va MINI_APP_URL ni tekshiring:', error.message);
}
