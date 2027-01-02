import { createHmac } from 'node:crypto';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const rootDir = fileURLToPath(new URL('../../', import.meta.url));

// Variables that are already set win, then .env, then .env.local.
for (const file of ['.env', '.env.local']) {
  if (existsSync(rootDir + file)) process.loadEnvFile(rootDir + file);
}

const env = process.env;
const botToken = env.BOT_TOKEN?.trim() ?? '';
const MIN_PASSWORD = 10;

const config = {
  botToken,
  // Telegram sends this back with every update, which proves the update is genuine.
  webhookSecret: createHmac('sha256', 'webhook').update(botToken).digest('hex'),
  adminPassword: env.ADMIN_PASSWORD?.trim() ?? '',
  // On Vercel the address is known, so an old ngrok address must not win.
  miniAppUrl: env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
    : (env.MINI_APP_URL?.trim() ?? ''),
  // Tokens from BotFather > Bot Settings > Payments. A method without a token is not offered.
  paymentTokens: Object.fromEntries(
    Object.entries({ payme: env.PAYME_TOKEN?.trim(), click: env.CLICK_TOKEN?.trim() })
      .filter(([, token]) => token),
  ),
  // Finds typed addresses. Without it, the free OpenStreetMap does.
  googleMapsKey: env.GOOGLE_MAPS_KEY?.trim() ?? '',
  databaseUrl: env.DATABASE_URL?.trim() ?? '',
  migrationUrl: env.DATABASE_URL_UNPOOLED?.trim() || env.DATABASE_URL?.trim() || '',
  port: Number(env.PORT) || 3000,
  // Offered with a switch in the cart, if the menu has a product with this name.
  upsellName: 'Coca-Cola',
};

export default config;

export function missingSettings() {
  return [
    !config.botToken && "BOT_TOKEN yo'q: BotFather bergan tokenni yozing.",
    !config.databaseUrl && "DATABASE_URL yo'q: Neon manzilini yozing.",
    config.adminPassword.length < MIN_PASSWORD &&
      `ADMIN_PASSWORD yo'q yoki qisqa: kamida ${MIN_PASSWORD} ta belgili parol yozing.`,
  ].filter(Boolean);
}
