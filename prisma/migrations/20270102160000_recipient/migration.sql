-- An order may be for someone else, whom the courier calls.
ALTER TABLE "Order" ADD COLUMN "recipientName" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Order" ADD COLUMN "recipientPhone" TEXT NOT NULL DEFAULT '';
