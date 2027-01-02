-- AlterTable
ALTER TABLE "Settings" ADD COLUMN     "adminChatId" BIGINT;

-- CreateTable
CREATE TABLE "Cashier" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "chatId" BIGINT,

    CONSTRAINT "Cashier_pkey" PRIMARY KEY ("id")
);
