import { prisma } from '../src/database/connection.js';

const products = [
  { name: 'Filadelfiya', category: 'Sushi', description: 'Losos, krem-pishloq, bodring, guruch, nori', oldPrice: 75000, newPrice: 65000, imageUrl: '/images/filadelfiya.svg' },
  { name: 'Kaliforniya', category: 'Sushi', description: 'Qisqichbaqa, avokado, bodring, tobiko ikrasi, guruch', oldPrice: 68000, newPrice: 58000, imageUrl: '/images/kaliforniya.svg' },
  { name: 'Tovuqli wok', category: 'Wok', description: "Udon noodle, tovuq filesi, bolgar qalampiri, sabzi, teriyaki sousi", oldPrice: 49000, newPrice: 42000, imageUrl: '/images/tovuqli-wok.svg' },
  { name: "Mol go'shtli wok", category: 'Wok', description: "Soba noodle, mol go'shti, brokkoli, ko'k piyoz, kunjut", oldPrice: 55000, newPrice: 48000, imageUrl: '/images/mol-goshtli-wok.svg' },
  { name: 'Kola', category: 'Ichimliklar', description: 'Sovuq, 0,5 litr', oldPrice: null, newPrice: 5000, imageUrl: '/images/kola.svg' },
];

// Only fills an empty menu, so running it again never undoes changes made in the admin panel.
if (await prisma.product.count()) {
  console.log("Menyu allaqachon to'ldirilgan.");
} else {
  await prisma.product.createMany({ data: products });
  console.log(`${products.length} ta mahsulot qo'shildi.`);
}
await prisma.$disconnect();
