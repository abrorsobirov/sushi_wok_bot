-- Every drink gets its own photo. A photo the admin has already changed stays.
UPDATE "Product" SET "imageUrl" = v.photo
FROM (VALUES
  ('Qora choy', '/images/menu/choy.webp', '/images/menu/choy-qora.webp'),
  ('Limonli qora yoki ko''k choy', '/images/menu/choy.webp', '/images/menu/choy-limon.webp'),
  ('Zanjabilli choy', '/images/menu/choy.webp', '/images/menu/choy-zanjabil.webp'),
  ('Malinali zanjabil choy', '/images/menu/choy.webp', '/images/menu/choy-malina-zanjabil.webp'),
  ('Apelsinli zanjabil choy', '/images/menu/choy.webp', '/images/menu/choy-apelsin-zanjabil.webp'),
  ('Rezavorli choy', '/images/menu/choy.webp', '/images/menu/choy-rezavor.webp'),
  ('Mango-marakuya choyi', '/images/menu/choy.webp', '/images/menu/choy-mango.webp'),
  ('Mango-marakuya limonadi', '/images/menu/limonad.webp', '/images/menu/limonad-mango.webp'),
  ('Tarxun limonadi', '/images/menu/limonad.webp', '/images/menu/limonad-tarxun.webp'),
  ('Malinali limonad', '/images/menu/limonad.webp', '/images/menu/limonad-malina.webp'),
  ('Sitrusli limonad', '/images/menu/limonad.webp', '/images/menu/limonad-sitrus.webp'),
  ('Tropik limonad', '/images/menu/limonad.webp', '/images/menu/limonad-tropik.webp'),
  ('Bananli kokteyl', '/images/menu/kokteyl.webp', '/images/menu/kokteyl-banan.webp'),
  ('Malinali kokteyl', '/images/menu/kokteyl.webp', '/images/menu/kokteyl-malina.webp'),
  ('Qulupnayli kokteyl', '/images/menu/kokteyl.webp', '/images/menu/kokteyl-qulupnay.webp'),
  ('Apelsinli kokteyl', '/images/menu/kokteyl.webp', '/images/menu/kokteyl-apelsin.webp'),
  ('Shokoladli kokteyl', '/images/menu/kokteyl.webp', '/images/menu/kokteyl-shokolad.webp'),
  ('Banan-malinali kokteyl', '/images/menu/kokteyl.webp', '/images/menu/kokteyl-banan-malina.webp'),
  ('Okean moxito', '/images/menu/moxito.webp', '/images/menu/moxito-okean.webp'),
  ('Apelsinli moxito', '/images/menu/moxito.webp', '/images/menu/moxito-apelsin.webp'),
  ('Malinali moxito', '/images/menu/moxito.webp', '/images/menu/moxito-malina.webp'),
  ('Moxito miks', '/images/menu/moxito.webp', '/images/menu/moxito-miks.webp'),
  ('Coca-Cola', '/images/menu/gazli.webp', '/images/menu/gazli-cola.webp'),
  ('Pepsi', '/images/menu/gazli.webp', '/images/menu/gazli-pepsi.webp'),
  ('Fanta', '/images/menu/gazli.webp', '/images/menu/gazli-fanta.webp'),
  ('Bliss sharbati', '/images/menu/gazli.webp', '/images/menu/gazli-bliss.webp'),
  ('Viko sharbati', '/images/menu/gazli.webp', '/images/menu/gazli-viko.webp')
) AS v(name, shared, photo)
WHERE "Product"."name" = v.name AND "Product"."imageUrl" = v.shared;
