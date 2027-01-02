-- The owner asked to show this public review in Russian; it is a translation of the English original.
UPDATE "Settings" SET "reviews" = replace("reviews", 'Diyorbek: https://', 'Diyorbek: Тихое место с приятной музыкой. Хорошее обслуживание, и еда тоже хорошая. Лично я не люблю суши, но те, что я попробовал по совету официантки, идеально подошли тому, кто ест их впервые. (Перевод с английского) https://');

-- This one stays as its author wrote it.
UPDATE "Settings" SET "reviews" = replace("reviews", 'Zilola: https://', 'Zilola: For real this place is very good and its cheap and the food is very very delicious with very great service come here habibi https://');
