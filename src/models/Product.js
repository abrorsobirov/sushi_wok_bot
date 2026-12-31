import { prisma } from '../database/connection.js';

export const Product = {
  all: () => prisma.product.findMany({ orderBy: { id: 'asc' } }),
  byIds: (ids) => prisma.product.findMany({ where: { id: { in: ids } } }),
  create: (data) => prisma.product.create({ data }),
  update: (id, data) => prisma.product.update({ where: { id }, data }),
  remove: (id) => prisma.product.delete({ where: { id } }),
};
