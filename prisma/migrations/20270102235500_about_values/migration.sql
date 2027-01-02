-- Facts confirmed by the owner for the links page. Only empty fields are filled; the admin can change them.
UPDATE "Settings" SET
  "foundedYear" = CASE WHEN "foundedYear" = 0 THEN 2019 ELSE "foundedYear" END,
  "founder" = CASE WHEN "founder" = '' THEN 'Timur Rakhmatov' ELSE "founder" END,
  "servedCount" = CASE WHEN "servedCount" = 0 THEN 500000 ELSE "servedCount" END,
  "deliveredCount" = CASE WHEN "deliveredCount" = 0 THEN 200000 ELSE "deliveredCount" END,
  "halal" = true;

-- In this form the customer sees every weekday in their own language (src/utils/hours.js).
UPDATE "Settings" SET "hours" = 'Du 10:00–22:00, Se–Ya 10:00–23:00'
WHERE "hours" = '10:00–23:00, понедельник / dushanba 10:00–22:00';
