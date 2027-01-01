import { prisma } from '../database/connection.js';

export const Order = {
  create: (data) => prisma.order.create({ data }),
  ofUser: (telegramId) =>
    prisma.order.findMany({
      where: { user: { telegramId: BigInt(telegramId) } },
      orderBy: { id: 'desc' },
      take: 50,
    }),
  byId: (id) => prisma.order.findUnique({ where: { id }, include: { user: true } }),
  remove: (id) => prisma.order.delete({ where: { id } }),
  /** Resolves to false if the order was already paid. */
  markPaid: async (id, paymentId) => {
    const { count } = await prisma.order.updateMany({
      where: { id, paidAt: null },
      data: { paidAt: new Date(), paymentId },
    });
    return count === 1;
  },
  /** The cashier saw (or didn't see) the card transfer arrive. */
  setTransferred: (id, paid) =>
    prisma.order.update({
      where: { id, payment: 'karta' },
      data: { paidAt: paid ? new Date() : null },
    }),
  latest: () =>
    prisma.order.findMany({
      include: { user: { select: { name: true, phone: true } } },
      orderBy: { id: 'desc' },
      take: 200,
    }),
  setStatus: (id, status) => prisma.order.update({ where: { id }, data: { status } }),
};
