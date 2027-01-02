import { Bot } from 'grammy';
import config from '../config/default.js';

// A customer waits for some of these calls, so a slow one must not hold the app.
export const bot = new Bot(config.botToken, { client: { timeoutSeconds: 10 } });
