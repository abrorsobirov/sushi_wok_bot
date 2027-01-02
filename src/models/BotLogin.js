import { prisma } from '../database/connection.js';

const WAIT_MS = 15 * 60 * 1000;
const BLOCK_MS = 15 * 60 * 1000;
const MAX_TRIES = 5;

const ago = (ms) => new Date(Date.now() - ms);

export const BotLogin = {
  /** The next message of this person is a password. */
  ask: (telegramId, role) =>
    prisma.botLogin.upsert({
      where: { telegramId }, create: { telegramId, role, askedAt: new Date() }, update: { role, askedAt: new Date() },
    }),
  waiting: (telegramId) => prisma.botLogin.findFirst({ where: { telegramId, askedAt: { gt: ago(WAIT_MS) } } }),
  isHandled: async (telegramId, messageId) => await prisma.botLogin.count({ where: { telegramId, messageId } }) > 0,
  // The row stays, so that cancelling doesn't give new tries.
  cancel: (telegramId) => prisma.botLogin.updateMany({ where: { telegramId }, data: { askedAt: null } }),
  /** Counts a try before the password is checked. Resolves to false if there were too many. */
  takeTry: async (telegramId, messageId) => {
    await prisma.botLogin.updateMany({ where: { telegramId, triedAt: { lt: ago(BLOCK_MS) } }, data: { tries: 0 } });
    const { count } = await prisma.botLogin.updateMany({
      where: { telegramId, tries: { lt: MAX_TRIES } }, data: { tries: { increment: 1 }, triedAt: new Date(), messageId },
    });
    return count === 1;
  },
  done: (telegramId) => prisma.botLogin.updateMany({ where: { telegramId }, data: { askedAt: null, tries: 0 } }),
};
