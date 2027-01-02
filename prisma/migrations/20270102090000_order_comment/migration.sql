-- What the customer wants the cashier to know.
ALTER TABLE "Order" ADD COLUMN "comment" TEXT NOT NULL DEFAULT '';
