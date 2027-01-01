-- AlterEnum
ALTER TYPE "PaymentMethod" ADD VALUE 'karta';

-- AlterTable
ALTER TABLE "Settings" ADD COLUMN     "cardHolder" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "cardNumber" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "cashierHash" TEXT NOT NULL DEFAULT '';
