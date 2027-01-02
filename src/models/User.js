import { prisma } from '../database/connection.js';

export const User = {
  byId: (id) => prisma.user.findUnique({ where: { id } }),
  // The phone is only written when given, so a later visit doesn't erase it.
  save: (telegramId, { name, phone }) =>
    prisma.user.upsert({
      where: { telegramId: BigInt(telegramId) },
      create: { telegramId: BigInt(telegramId), name, phone },
      update: { name, phone },
    }),
};
