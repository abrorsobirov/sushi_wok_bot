-- The owner asked for this public 4-star review too; it keeps its own rating. A former employee's name is left out.
UPDATE "Settings" SET "reviews" = replace("reviews", 'Khobiljanov: ', 'Muhammadayub (4): A very good place the cook is average but workers so friendly and nice especially the girl named […] was so great worker even respectful but just today she gave up job I mean she left this Sushi cafe,perhaps never ever come back! https://maps.app.goo.gl/JXazmZLuBd2UBL4z5' || chr(10) || 'Khobiljanov: ')
WHERE "reviews" NOT LIKE '%Muhammadayub%';
