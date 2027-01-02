-- Facts confirmed by the owner for the links page. Only empty fields are filled; the admin can change them.
UPDATE "Settings" SET
  "foundedYear" = CASE WHEN "foundedYear" = 0 THEN 2019 ELSE "foundedYear" END,
  "founder" = CASE WHEN "founder" = '' THEN 'Timur Rakhmatov' ELSE "founder" END,
  "servedCount" = CASE WHEN "servedCount" = 0 THEN 500000 ELSE "servedCount" END,
  "deliveredCount" = CASE WHEN "deliveredCount" = 0 THEN 200000 ELSE "deliveredCount" END,
  "halal" = true;
