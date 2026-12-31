import { prisma } from '../src/database/connection.js';

const products = [
  { name: 'Filadelfiya', category: 'Sushi', description: 'Losos, krem-pishloq, guruch, nori', oldPrice: 75000, newPrice: 65000, imageUrl: '/images/filadelfiya.jpg' },
  { name: 'Spaysi roll', category: 'Sushi', description: "Achchiq sousli krem, guruch, nori, qora va oq kunjut", oldPrice: 68000, newPrice: 58000, imageUrl: '/images/spaysi-roll.jpg' },
  { name: 'Dragon roll', category: 'Sushi', description: 'Krevetka, avokado, guruch, unagi sousi, kunjut', oldPrice: null, newPrice: 72000, imageUrl: '/images/dragon-roll.jpg' },
  { name: 'Losos nigiri', category: 'Sushi', description: 'Losos, guruch', oldPrice: null, newPrice: 36000, imageUrl: '/images/losos-nigiri.jpg' },
  { name: 'Achchiq wok', category: 'Wok', description: "Noodle, chili qalampiri, ko'k piyoz, soya sousi", oldPrice: 49000, newPrice: 42000, imageUrl: '/images/achchiq-wok.jpg' },
  { name: 'Soba wok', category: 'Wok', description: "Soba noodle, sabzi, ko'katlar, soya sousi", oldPrice: null, newPrice: 45000, imageUrl: '/images/soba-wok.jpg' },
  { name: 'Sabzavotli wok', category: 'Wok', description: "Noodle, pak-choy, brokkoli, ko'k piyoz, kunjut", oldPrice: 46000, newPrice: 39000, imageUrl: '/images/sabzavotli-wok.jpg' },
  { name: 'Kola', category: 'Ichimliklar', description: 'Sovuq, 330 ml', oldPrice: null, newPrice: 5000, imageUrl: '/images/kola.jpg' },
];

// Only fills an empty menu, so running it again never undoes changes made in the admin panel.
if (await prisma.product.count()) {
  console.log("Menyu allaqachon to'ldirilgan.");
} else {
  await prisma.product.createMany({ data: products });
  console.log(`${products.length} ta mahsulot qo'shildi.`);
}
await prisma.$disconnect();
