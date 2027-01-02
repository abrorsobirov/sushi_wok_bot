import express from 'express';
import { webhookCallback } from 'grammy';
import config from './config/default.js';
import { showLinks } from './controllers/linkController.js';
import { bot } from './core/bot.js';
import { errorHandler } from './middlewares/auth.middleware.js';
import { adminRoutes } from './routes/admin.routes.js';
import { registerBotRoutes } from './routes/bot.routes.js';
import { clientRoutes } from './routes/client.routes.js';

registerBotRoutes(bot);

export const app = express()
  .disable('x-powered-by')
  .use(express.json());

// Only Vercel gets updates by webhook. grammY refuses to poll once this is registered.
if (process.env.VERCEL) {
  app.post('/api/telegram', webhookCallback(bot, 'express', { secretToken: config.webhookSecret }));
}

app
  .get('/jump-link', showLinks)
  .use('/api/admin', adminRoutes)
  .use('/api', clientRoutes)
  .use(errorHandler);
