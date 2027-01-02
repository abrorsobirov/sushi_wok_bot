import { prisma } from '../database/connection.js';

const DEFAULTS = {
  deliveryPaid: true, deliveryPerKm: 6000, deliveryMaxKm: 20, lat: null, lon: null, cardNumber: '', cardHolder: '',
  paymeLink: '', clickLink: '',
  hours: '', address: '', phone: '', instagram: '', telegram: '',
  halal: false, foundedYear: 0, founder: '', servedCount: 0, deliveredCount: 0, googleRating: 0, googleCount: 0, googleFive: 0, reviews: '', adminChatId: null,
};

export const Settings = {
  get: async () => (await prisma.settings.findUnique({ where: { id: 1 } })) ?? DEFAULTS,
  save: (data) =>
    prisma.settings.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data }),
};

/**
 * How delivery is paid right now: free ("bepul"), by distance ("km"), or told by the cashier ("kassir"),
 * because a distance can't be measured until the admin sets the restaurant's place.
 */
export function deliveryType({ deliveryPaid, lat }) {
  if (!deliveryPaid) return 'bepul';
  return lat === null ? 'kassir' : 'km';
}

/** Delivery is paid, but this order's distance wasn't known, so the cashier has to tell the price. */
export const feeMissing = (order, settings) => settings.deliveryPaid && !order.deliveryFee;
