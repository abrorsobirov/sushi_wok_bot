-- The cashier adds the price of delivery to each order, however far it goes.
ALTER TABLE "Settings" ADD COLUMN "cashierPrices" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Order" ADD COLUMN "feePending" BOOLEAN NOT NULL DEFAULT false, ADD COLUMN "feeBy" TEXT;
-- Orders that already wait for a price.
UPDATE "Order" SET "feePending" = true
WHERE "status" = 'kutilmoqda' AND "deliveryFee" = 0 AND "paidAt" IS NULL
  AND EXISTS (SELECT 1 FROM "Settings" WHERE "deliveryPaid");
