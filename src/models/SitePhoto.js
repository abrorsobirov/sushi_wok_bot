import { prisma } from '../database/connection.js';

export const SitePhoto = {
  /** The picture as a data: address, or ''. */
  url: async (name) => {
    const photo = await prisma.sitePhoto.findUnique({ where: { name } });
    return photo ? `data:image/jpeg;base64,${Buffer.from(photo.data).toString('base64')}` : '';
  },
  save: (name, data) =>
    prisma.sitePhoto.upsert({ where: { name }, create: { name, data }, update: { data } }),
  remove: (name) => prisma.sitePhoto.deleteMany({ where: { name } }),
};
