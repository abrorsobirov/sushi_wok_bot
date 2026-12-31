import { defineConfig } from 'prisma/config';
import config from './src/config/default.js';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'node prisma/seed.js' },
  // Migrations need the direct (unpooled) Neon address.
  datasource: { url: config.migrationUrl },
});
