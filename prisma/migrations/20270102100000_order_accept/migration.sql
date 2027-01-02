-- Staff accept an order with a promised delivery time.
ALTER TYPE "OrderStatus" ADD VALUE 'tasdiqlandi' BEFORE 'yetkazildi';
ALTER TABLE "Order" ADD COLUMN "minutes" INTEGER, ADD COLUMN "acceptedAt" TIMESTAMP(3);
