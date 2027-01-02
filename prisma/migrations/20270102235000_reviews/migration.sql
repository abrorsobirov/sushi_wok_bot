ALTER TABLE "Settings" ADD COLUMN "googleFive" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "reviews" TEXT NOT NULL DEFAULT '';

-- The ratings on the restaurant's Google Maps page on 2 January 2027; the admin can change them.
UPDATE "Settings" SET "googleRating" = 4.2, "googleCount" = 15, "googleFive" = 10 WHERE "googleRating" = 0 AND "googleCount" = 0;

-- Opening hours confirmed by the owner, readable in Russian and Uzbek; the admin can change them.
UPDATE "Settings" SET "hours" = '10:00–23:00, понедельник / dushanba 10:00–22:00' WHERE "hours" = '';
