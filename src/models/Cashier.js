import { prisma } from '../database/connection.js';

export const Cashier = {
  all: () => prisma.cashier.findMany({ orderBy: { id: 'asc' } }),
  byId: (id) => prisma.cashier.findUnique({ where: { id } }),
  create: (data) => prisma.cashier.create({ data }),
  update: (id, data) => prisma.cashier.update({ where: { id }, data }),
  /** Resolves to how many cashiers got their orders in this chat. */
  leave: async (chatId) => (await prisma.cashier.updateMany({ where: { chatId }, data: { chatId: null } })).count,
  remove: (id) => prisma.cashier.delete({ where: { id } }),
};
