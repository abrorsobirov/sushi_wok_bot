// Runs at the end of every Vercel build: prepares the database and connects Telegram.
import { execFileSync } from 'node:child_process';
import config, { missingSettings } from '../src/config/default.js';

const problems = missingSettings();
if (!process.env.VERCEL_ENV || !config.miniAppUrl) {
  problems.push('Vercel sozlamalarida "Enable access to System Environment Variables" ni yoqing.');
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

// Preview builds must not touch the live database or take over the live bot.
if (process.env.VERCEL_ENV !== 'production') process.exit(0);

execFileSync('npm', ['run', 'db:setup'], { stdio: 'inherit' });

const { bot } = await import('../src/core/bot.js');
await bot.api.setWebhook(`${config.miniAppUrl}/api/telegram`, {
  secret_token: config.webhookSecret,
  allowed_updates: ['message', 'pre_checkout_query'],
});
await bot.api.setChatMenuButton({
  menu_button: { type: 'web_app', text: 'Buyurtma', web_app: { url: config.miniAppUrl } },
});
console.log(`Bot ulandi: ${config.miniAppUrl}`);
