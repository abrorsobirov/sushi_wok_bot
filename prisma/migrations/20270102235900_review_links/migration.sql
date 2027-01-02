-- Public 5-star Google reviews chosen by the owner; each links to the review itself. The admin can change them.
UPDATE "Settings" SET "reviews" = concat_ws(chr(10),
  'Diyorbek: https://maps.app.goo.gl/7gLHs2JpFMe4ZAXr5',
  'Zilola: https://maps.app.goo.gl/jLcL9EW7gCBRSYWM7',
  'Khobiljanov: https://maps.app.goo.gl/vNzwyuEY3ms9ftXx9')
WHERE "reviews" = '';
