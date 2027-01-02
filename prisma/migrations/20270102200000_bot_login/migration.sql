CREATE TABLE "BotLogin" (
    "telegramId" BIGINT NOT NULL,
    "role" TEXT NOT NULL,
    "askedAt" TIMESTAMP(3),
    "tries" INTEGER NOT NULL DEFAULT 0,
    "triedAt" TIMESTAMP(3),

    CONSTRAINT "BotLogin_pkey" PRIMARY KEY ("telegramId")
);
