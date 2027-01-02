import { prisma } from '../database/connection.js';

export const User = {
  byId: (id) => prisma.user.findUnique({ where: { id } }),
  byTelegramId: (telegramId) => prisma.user.findUnique({ where: { telegramId: BigInt(telegramId) } }),
  setLanguage: (telegramId, language) =>
    prisma.user.update({ where: { telegramId: BigInt(telegramId) }, data: { language } }),
  // The phone is only written when given, so a later visit doesn't erase it.
  save: (telegramId, { name, username = null, phone }) =>
    prisma.user.upsert({
      where: { telegramId: BigInt(telegramId) },
      create: { telegramId: BigInt(telegramId), name, username, phone },
      update: { name, username, phone },
    }),
};
