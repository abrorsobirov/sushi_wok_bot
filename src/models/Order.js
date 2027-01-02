import config from '../config/default.js';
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
  /** Staff saw (or didn't see) the money arrive. What Telegram took itself has a paymentId and stays paid. Resolves to false if nothing changed. */
  setTransferred: async (id, paid) => {
    const { count } = await prisma.order.updateMany({
      where: { id, payment: { not: 'naqd' }, feePending: false, paymentId: null, paidAt: paid ? null : { not: null } },
      data: { paidAt: paid ? new Date() : null },
    });
    return count === 1;
  },
  /** The price of delivery, `was` being the one before or null. Resolves to false if it has changed since or the order is paid or delivered. */
  setFee: async (id, fee, was, by) => {
    const { count } = await prisma.order.updateMany({
      where: {
        id, paidAt: null, status: { not: 'yetkazildi' },
        ...(was === null ? { feePending: true } : { feePending: false, deliveryFee: was }),
      },
      data: { deliveryFee: fee, total: { increment: fee - (was ?? 0) }, feePending: false, feeBy: by },
    });
    return count === 1;
  },
  setReceipt: (id, receiptId) => prisma.order.update({ where: { id }, data: { receiptId } }),
  latest: () =>
    prisma.order.findMany({
      include: { user: { select: { name: true, username: true, phone: true } } },
      orderBy: { id: 'desc' },
      take: 200,
    }),
  /** Orders of the last day that nobody has accepted, oldest first. */
  waiting: () =>
    prisma.order.findMany({
      where: {
        status: 'kutilmoqda', createdAt: { gt: new Date(Date.now() - 24 * 3600 * 1000) },
        // Orders that are paid through Telegram count once they are paid.
        OR: [{ payment: { notIn: Object.keys(config.paymentTokens) } }, { paidAt: { not: null } }, { feePending: true }],
      },
      include: { user: true },
      orderBy: { id: 'asc' },
      take: 20,
    }),
  /** From waiting to accepted. Resolves to false if it was in another state. */
  accept: async (id, minutes) => {
    const { count } = await prisma.order.updateMany({
      where: { id, status: 'kutilmoqda', feePending: false },
      data: { status: 'tasdiqlandi', minutes, acceptedAt: new Date() },
    });
    return count === 1;
  },
  /** A new delivery time, counted from now. Resolves to false if the order isn't on its way. */
  setTime: async (id, minutes) => {
    const { count } = await prisma.order.updateMany({
      where: { id, status: { in: ['tasdiqlandi', 'kuryer', 'yolda'] } },
      data: { minutes, acceptedAt: new Date() },
    });
    return count === 1;
  },
  /** Resolves to false if the order was no longer at `from`. */
  move: async (id, from, to) => {
    const { count } = await prisma.order.updateMany({
      where: { id, status: from },
      data: to === 'kutilmoqda' ? { status: to, minutes: null, acceptedAt: null } : { status: to },
    });
    return count === 1;
  },
};
