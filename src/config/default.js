import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const rootDir = fileURLToPath(new URL('../../', import.meta.url));

// Variables that are already set win, then .env, then .env.local.
for (const file of ['.env', '.env.local']) {
  if (existsSync(rootDir + file)) process.loadEnvFile(rootDir + file);
}

const env = process.env;

export default {
  botToken: env.BOT_TOKEN?.trim() ?? '',
  miniAppUrl: env.MINI_APP_URL?.trim() ?? '',
  databaseUrl: env.DATABASE_URL?.trim() ?? '',
  migrationUrl: env.DATABASE_URL_UNPOOLED?.trim() || env.DATABASE_URL?.trim() || '',
  port: Number(env.PORT) || 3000,
  adminPort: Number(env.ADMIN_PORT) || 3001,
  // Offered with a switch in the cart, if the menu has a product with this name.
  upsellName: 'Kola',
};
