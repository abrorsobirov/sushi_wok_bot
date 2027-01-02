CREATE TABLE "SiteCode" (
    "staffId" INTEGER NOT NULL,
    "hash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "tries" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SiteCode_pkey" PRIMARY KEY ("staffId")
);

CREATE TABLE "SiteTry" (
    "address" TEXT NOT NULL,
    "tries" INTEGER NOT NULL DEFAULT 0,
    "triedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteTry_pkey" PRIMARY KEY ("address")
);
