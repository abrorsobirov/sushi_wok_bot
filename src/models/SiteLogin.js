import { prisma } from '../database/connection.js';

const CODE_MS = 5 * 60 * 1000;
const MAX_CODE_TRIES = 10;
const BLOCK_MS = 15 * 60 * 1000;
const MAX_TRIES = 10;

const ago = (ms) => new Date(Date.now() - ms);
const valid = () => ({ expiresAt: { gt: new Date() }, tries: { lt: MAX_CODE_TRIES } });

/** One-time codes. A new one replaces the person's old one. */
export const SiteCode = {
  save: (staffId, hash) => {
    const data = { hash, expiresAt: new Date(Date.now() + CODE_MS), tries: 0 };
    return prisma.siteCode.upsert({ where: { staffId }, create: { staffId, ...data }, update: data });
  },
  /** Resolves to whose code it was, or null. A code works once; a wrong one counts against every valid code. */
  use: async (hash) => {
    const code = await prisma.siteCode.findFirst({ where: { hash, ...valid() } });
    if (!code) {
      await prisma.siteCode.updateMany({ where: valid(), data: { tries: { increment: 1 } } });
      return null;
    }
    const { count } = await prisma.siteCode.deleteMany({ where: { staffId: code.staffId, hash, ...valid() } });
    return count === 1 ? code.staffId : null;
  },
};

export const SiteTry = {
  /** Counts a try before anything is checked. Resolves to false if this address had too many. */
  take: async (address) => {
    await prisma.siteTry.deleteMany({ where: { triedAt: { lt: ago(BLOCK_MS) } } });
    const { tries } = await prisma.siteTry.upsert({
      where: { address }, create: { address, tries: 1, triedAt: new Date() }, update: { tries: { increment: 1 } },
    });
    return tries <= MAX_TRIES;
  },
  clear: (address) => prisma.siteTry.deleteMany({ where: { address } }),
};
