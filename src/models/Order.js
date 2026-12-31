import { prisma } from '../database/connection.js';

export const Order = {
  create: (data) => prisma.order.create({ data }),
  ofUser: (telegramId) =>
    prisma.order.findMany({
      where: { user: { telegramId: BigInt(telegramId) } },
      orderBy: { id: 'desc' },
      take: 50,
    }),
  latest: () =>
    prisma.order.findMany({
      include: { user: { select: { name: true, phone: true } } },
      orderBy: { id: 'desc' },
      take: 200,
    }),
  setStatus: (id, status) => prisma.order.update({ where: { id }, data: { status } }),
};
