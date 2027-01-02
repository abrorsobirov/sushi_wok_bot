// Runs at the end of every Vercel build: prepares the database and connects Telegram.
import { execFileSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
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

/** One dropped connection or "too many requests" must not fail the whole build. */
async function persist(call) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await call();
    } catch (error) {
      console.error(`Telegram javob bermadi (${attempt}):`, error.message);
      if (attempt === 5) throw error;
      await sleep(Math.min(error.parameters?.retry_after ?? 2 * attempt, 30) * 1000);
    }
  }
}

await persist(() => bot.api.setWebhook(`${config.miniAppUrl}/api/telegram`, {
  secret_token: config.webhookSecret,
  allowed_updates: ['message', 'callback_query', 'pre_checkout_query'],
}));
await persist(() => bot.api.setChatMenuButton({
  menu_button: { type: 'web_app', text: '🍣 Заказать', web_app: { url: config.miniAppUrl } },
}));
console.log(`Bot ulandi: ${config.miniAppUrl}`);
