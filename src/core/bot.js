import { Bot } from 'grammy';
import config from '../config/default.js';

export const bot = new Bot(config.botToken);
