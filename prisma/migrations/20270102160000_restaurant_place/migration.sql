-- Where the kitchen is, from the owner's map link. The admin can change it in the panel.
INSERT INTO "Settings" ("id", "lat", "lon") VALUES (1, 40.8088544, 72.3337646)
ON CONFLICT ("id") DO UPDATE SET "lat" = EXCLUDED."lat", "lon" = EXCLUDED."lon" WHERE "Settings"."lat" IS NULL;
