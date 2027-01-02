-- The receipt a customer sends after a card transfer, kept by Telegram.
ALTER TABLE "Order" ADD COLUMN "receiptId" TEXT;
