-- The owner chose "24/7": open day and night. Hours that the admin has since changed are kept.
UPDATE "Settings" SET "hours" = '24/7' WHERE "hours" = 'Du 10:00–22:00, Se–Ya 10:00–23:00';
