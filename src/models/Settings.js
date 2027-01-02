import { prisma } from '../database/connection.js';

const DEFAULTS = {
  deliveryPaid: true, deliveryPerKm: 6000, cashierPrices: true, lat: null, lon: null, cardNumber: '', cardHolder: '',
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
 * How delivery is paid right now: free ("bepul"), by distance ("km"), or priced by the cashier ("kassir"),
 * as the admin chose or because a distance can't be measured until the restaurant's place is set.
 */
export function deliveryType({ deliveryPaid, cashierPrices, lat }) {
  if (!deliveryPaid) return 'bepul';
  return cashierPrices || lat === null ? 'kassir' : 'km';
}
