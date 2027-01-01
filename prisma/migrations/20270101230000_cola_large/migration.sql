-- A 1,5 l size beside the 1 l one.
INSERT INTO "Product" ("imageUrl", "name", "size", "description", "newPrice", "category")
SELECT p."imageUrl", p."name", '1,5 l', p."description", 20000, p."category"
FROM "Product" p
WHERE p."name" IN ('Coca-Cola', 'Pepsi') AND p."size" = '1 l'
  AND NOT EXISTS (
    SELECT 1 FROM "Product" q
    WHERE q."name" = p."name" AND q."category" = p."category" AND q."size" IN ('1,5 l', '1.5 l')
  )
ORDER BY p."id";
