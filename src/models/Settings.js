import { prisma } from '../database/connection.js';

const DEFAULTS = {
  deliveryPaid: false, deliveryFee: 0, lat: null, lon: null, cardNumber: '', cardHolder: '',
  hours: '', address: '', phone: '', adminChatId: null,
};

export const Settings = {
  get: async () => (await prisma.settings.findUnique({ where: { id: 1 } })) ?? DEFAULTS,
  save: (data) =>
    prisma.settings.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data }),
};

/** What a new order pays for delivery right now. */
export const deliveryFee = (settings) => (settings.deliveryPaid ? settings.deliveryFee : 0);
