-- Delivery costs 6 000 so'm a km, counted from the restaurant to the customer.
ALTER TABLE "Settings" ADD COLUMN "deliveryPerKm" INTEGER NOT NULL DEFAULT 6000;
ALTER TABLE "Settings" ADD COLUMN "deliveryMaxKm" INTEGER NOT NULL DEFAULT 20;
ALTER TABLE "Settings" ALTER COLUMN "deliveryPaid" SET DEFAULT true;
UPDATE "Settings" SET "deliveryPaid" = true;
