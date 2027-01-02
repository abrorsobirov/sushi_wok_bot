// What the customer reads, keyed by the Uzbek text: [Russian, English].
const TEXTS = {
  'Bosh sahifa': ['Главная', 'Home'],
  Menyu: ['Меню', 'Menu'],
  Savatcha: ['Корзина', 'Cart'],
  Profil: ['Профиль', 'Profile'],
  'Qayta urinish': ['Повторить', 'Try again'],
  Yuklanmoqda: ['Загрузка', 'Loading'],
  '{n} ta': ['{n} шт', '{n} pcs'],
  'Buyurtma berish': ['Оформить заказ', 'Place order'],
  "Internet aloqasi yo'q. Qayta urinib ko'ring.": ['Нет интернета. Попробуйте ещё раз.', 'No internet connection. Please try again.'],
  "Server javob bermadi. Qayta urinib ko'ring.": ['Сервер не ответил. Попробуйте ещё раз.', 'The server did not answer. Please try again.'],
  "so'm": ['сум', 'UZS'],
  Valyuta: ['Валюта', 'Currency'],
  "To'lov so'mda: {sum}. Dollar narxi Markaziy bank kursi bo'yicha, taxminiy.": ['Оплата в сумах: {sum}. Цена в долларах примерная, по курсу Центрального банка.', 'You pay in soum: {sum}. The dollar price is approximate, at the Central Bank rate.'],
  Til: ['Язык', 'Language'],

  // First visit
  'Sizni ochlik qiynayaptimi?': ['Проголодались?', 'Feeling hungry?'],
  'Biz sushi va issiqqina woklarni tezkor yetkazamiz.': ['Быстро привезём суши и горячие воки.', 'We deliver sushi and hot woks fast.'],
  'Bu qanday ishlaydi?': ['Как это работает?', 'How does it work?'],
  'Tanlang, buyurtma bering va rohatlaning.': ['Выбирайте, заказывайте и наслаждайтесь.', 'Choose, order and enjoy.'],
  '10,000+ odam': ['10 000+ человек', '10,000+ people'],
  'allaqachon biz bilan.': ['уже с нами.', 'are already with us.'],
  Boshla: ['Начать', 'Start'],
  Keyingi: ['Далее', 'Next'],

  // Home
  Sushi: ['Искусство', 'The art'],
  "san'ati": ['суши', 'of sushi'],
  '{name}, xush kelibsiz! Tanlang, biz tayyorlab, eshigingizgacha olib boramiz.': ['{name}, добро пожаловать! Выбирайте, а мы приготовим и привезём к вашей двери.', 'Welcome, {name}! Choose your dishes, and we will cook and bring them to your door.'],
  "Menyuni ko'rish": ['Смотреть меню', 'See the menu'],
  "Bo'limlar": ['Разделы', 'Sections'],
  Tanlang: ['Выберите', 'Choose'],
  'Yoqqan taom yonidagi plusni bosing.': ['Нажмите плюс рядом с блюдом.', 'Tap the plus next to a dish.'],
  'Buyurtma bering': ['Закажите', 'Order'],
  'Telefon va manzilingizni yozib, tasdiqlang.': ['Введите телефон и адрес и подтвердите.', 'Enter your phone and address, then confirm.'],
  Rohatlaning: ['Наслаждайтесь', 'Enjoy'],
  "Kuryer bog'lanadi va taomni olib keladi.": ['Курьер свяжется с вами и привезёт еду.', 'The courier will contact you and bring your food.'],
  Yopish: ['Закрыть', 'Close'],
  Oldingi: ['Назад', 'Previous'],
  Batafsil: ['Подробнее', 'Details'],

  // Menu
  'Taom yoki masalliq qidirish': ['Поиск блюда или ингредиента', 'Search for a dish or ingredient'],
  Qidirish: ['Поиск', 'Search'],
  "Bunday taom topilmadi. Boshqa so'z yozib ko'ring.": ['Такого блюда нет. Попробуйте другое слово.', 'No such dish. Try another word.'],
  "Menyu hozircha bo'sh.": ['Меню пока пустое.', 'The menu is empty for now.'],
  '{name}: batafsil': ['{name}: подробнее', '{name}: details'],
  "{name}: o'lchami": ['{name}: размер', '{name}: size'],
  "{name}: qo'shish": ['{name}: добавить', '{name}: add'],
  '{name}: kamaytirish': ['{name}: меньше', '{name}: fewer'],
  "{name}: ko'paytirish": ['{name}: больше', '{name}: more'],
  'Tayyor, {sum}': ['Готово, {sum}', 'Done, {sum}'],
  "Qo'shish, {sum}": ['Добавить, {sum}', 'Add, {sum}'],

  // Cart
  "Savatcha bo'sh.": ['Корзина пуста.', 'Your cart is empty.'],
  "Bunga qo'shimcha ravishda {name}ni atigi {sum}ga qo'shasizmi?": ['Добавить к заказу {name} всего за {sum}?', 'Add {name} for just {sum}?'],
  'Telefon raqami': ['Номер телефона', 'Phone number'],
  'Raqamni Telegramdan olish': ['Взять номер из Telegram', 'Use my Telegram number'],
  Manzil: ['Адрес', 'Address'],
  "Ko'cha, uy, xonadon": ['Улица, дом, квартира', 'Street, house, flat'],
  'Kassirga izoh (ixtiyoriy)': ['Комментарий кассиру (необязательно)', 'Note to the cashier (optional)'],
  "To'lov turi": ['Способ оплаты', 'Payment method'],
  Naqd: ['Наличные', 'Cash'],
  "Kartaga o'tkazma": ['Перевод на карту', 'Card transfer'],
  'Karta orqali': ['Картой', 'By card'],
  "Qanday to'laysiz?": ['Как оплатите?', 'How will you pay?'],
  'Karta raqami': ['Номер карты', 'Card number'],
  "Buyurtmani tasdiqlang, keyin o'tkazma chekini yuboring.": ['Подтвердите заказ, затем отправьте чек перевода.', 'Confirm the order, then send the transfer receipt.'],
  "Buyurtmani tasdiqlasangiz, {name} ochiladi. To'lagach, chekini yuboring.": ['После подтверждения заказа откроется {name}. После оплаты отправьте чек.', '{name} opens once you confirm the order. After paying, send the receipt.'],
  "{name}da shu summani to'lang:": ['Оплатите в {name} эту сумму:', 'Pay this amount with {name}:'],
  'Summani nusxalash': ['Скопировать сумму', 'Copy the amount'],
  "Masalan: achchiq bo'lmasin, eshik kodi 25": ['Например: не острое, код двери 25', 'For example: not spicy, door code 25'],
  "Masalan: Navoiy ko'chasi 5, 12-xonadon": ['Например: улица Навои 5, кв. 12', 'For example: Navoiy street 5, flat 12'],
  'Men shu yerdaman, joylashuvimni yuborish': ['Я здесь, отправить моё местоположение', 'I am here, send my location'],
  'Joylashuvingiz olindi': ['Ваше местоположение получено', 'We have your location'],
  "Yozilgan manzil bo'yicha hisoblash": ['Считать по адресу', 'Use the typed address'],
  "Joylashuvni olib bo'lmadi. Manzilni yozing.": ['Не удалось получить местоположение. Введите адрес.', 'Could not get your location. Please type the address.'],
  'Manzilni qidiryapmiz…': ['Ищем адрес…', 'Finding the address…'],
  "Bu uyni aniq topa olmadik. Ko'cha va uy raqamini tekshiring. Shunday qoldirsangiz, yetkazish narxini kassir aytadi.": ['Не нашли этот дом. Проверьте улицу и номер дома. Если оставить так, цену доставки скажет кассир.', 'We could not find this house. Check the street and house number. If you leave it, the cashier will tell you the delivery price.'],
  "Bu uy xaritada yo'q, shuning uchun masofa va narx ko'chasi bo'yicha, taxminiy.": ['Этого дома нет на карте, поэтому расстояние и цена рассчитаны по улице, примерно.', 'This house is not on the map, so the distance and price are estimated from the street.'],
  "Ko'changizni tanlang va uy raqamini yozing.": ['Выберите улицу и напишите номер дома.', 'Choose your street and add the house number.'],
  "Qaysi ko'cha? Keraklisini tanlang.": ['Какая улица? Выберите нужную.', 'Which street? Choose yours.'],
  'Manzilni yozing': ['Введите адрес', 'Enter the address'],
  "Kuryer shu raqamga qo'ng'iroq qiladi. Uyingizga buyurtma bersangiz, uydagilarning raqamini yozing.": ['Курьер позвонит на этот номер. Если заказываете домой родным, укажите их номер.', 'The courier will call this number. If you are ordering for your family, enter their number.'],
  "Pullik, narxini kassir qo'shadi": ['Платно, цену добавит кассир', 'Paid, the cashier adds the price'],
  "pullik, kassir narxini qo'shib, botga yozadi": ['платно, кассир добавит цену и напишет в бот', 'paid, the cashier will add the price and write in the bot'],
  "Yetkazish puli bu summaga kirmagan. Kassir uni qo'shib, jami summani botga yozadi.": ['Доставка в эту сумму не входит. Кассир добавит её и напишет общую сумму в бот.', 'Delivery is not included. The cashier will add it and write the total in the bot.'],
  "Pulni shundan keyin to'laysiz.": ['Оплатить нужно будет после этого.', 'You pay after that.'],
  '{km} km': ['{km} км', '{km} km'],
  "1 km uchun {sum}": ['{sum} за 1 км', '{sum} per km'],
  'Yetkazib berish': ['Доставка', 'Delivery'],
  Bepul: ['Бесплатно', 'Free'],
  Jami: ['Итого', 'Total'],
  'Menyuni yangilash': ['Обновить меню', 'Refresh the menu'],
  'Yuborilmoqda…': ['Отправляем…', 'Sending…'],
  "{name} orqali to'lash": ['Оплатить через {name}', 'Pay with {name}'],
  'Buyurtmani tasdiqlash': ['Подтвердить заказ', 'Confirm order'],

  // Profile and order tracking
  'Mening buyurtmalarim': ['Мои заказы', 'My orders'],
  "Hali buyurtma yo'q.": ['Заказов пока нет.', 'No orders yet.'],
  'Izoh: {text}': ['Комментарий: {text}', 'Note: {text}'],
  "to'lanmagan": ['не оплачено', 'not paid'],
  'chek yuborildi': ['чек отправлен', 'receipt sent'],
  'Chek yuborildi, kassir tekshiryapti': ['Чек отправлен, кассир проверяет', 'Receipt sent, the cashier is checking'],
  "O'tkazgach, chekni yuboring: rasm yoki PDF.": ['После перевода отправьте чек: фото или PDF.', 'After the transfer, send the receipt: a photo or a PDF.'],
  'Chekni yuborish': ['Отправить чек', 'Send the receipt'],
  'Boshqa chek yuborish': ['Отправить другой чек', 'Send another receipt'],
  Yuborilmoqda: ['Отправляем', 'Sending'],
  'Chekning rasmini yoki PDF faylini tanlang.': ['Выберите фото чека или файл PDF.', 'Choose a photo of the receipt or a PDF file.'],
  'Fayl juda katta. Chekni rasmga olib yuboring.': ['Файл слишком большой. Отправьте фото чека.', 'The file is too large. Please send a photo of the receipt.'],
  "to'langan": ['оплачено', 'paid'],
  'Yana shundan buyurtma qilish': ['Заказать ещё раз', 'Order again'],
  "Bu taomlar endi menyuda yo'q": ['Этих блюд больше нет в меню', 'These dishes are no longer on the menu'],
  "{sum}ni shu kartaga o'tkazing:": ['Переведите {sum} на эту карту:', 'Transfer {sum} to this card:'],
  Nusxalandi: ['Скопировано', 'Copied'],
  "Bo'lmadi, raqamni bosib turib nusxalang": ['Не вышло: нажмите на номер и удерживайте', 'Press and hold the number to copy it'],
  'Raqamni nusxalash': ['Скопировать номер', 'Copy number'],
  'Zakaz qabul qilindi': ['Заказ принят', 'Order received'],
  Tayyorlanmoqda: ['Готовится', 'Being prepared'],
  'Kuryer kutilmoqda': ['Ждём курьера', 'Waiting for the courier'],
  "Kuryer yo'lda": ['Курьер в пути', 'On its way'],
  Yetkazildi: ['Доставлен', 'Delivered'],
  "To'lov: naqd, yetkazilganda": ['Оплата: наличными при получении', 'Payment: cash on delivery'],
  "To'lov qabul qilindi": ['Оплата получена', 'Payment received'],
  "To'lov kutilmoqda: {name}": ['Ждём оплату: {name}', 'Waiting for payment: {name}'],
  'Taxminan {time} gacha yetib boradi': ['Приедет примерно к {time}', 'Arrives by about {time}'],
  'Kassir tasdiqlashini kutyapmiz': ['Ждём подтверждения кассира', 'Waiting for the cashier to confirm'],
  '≈ {time} gacha': ['≈ к {time}', '≈ by {time}'],
  Tasdiqlanmoqda: ['Подтверждаем', 'Confirming'],

  // Sections of the menu
  Setlar: ['Сеты', 'Sets'],
  Rollar: ['Роллы', 'Rolls'],
  'Tempura rollar': ['Темпурные роллы', 'Tempura rolls'],
  'Pishirilgan rollar': ['Запечённые роллы', 'Baked rolls'],
  'Sushi va gunkan': ['Суси и гунканы', 'Sushi and gunkan'],
  Ramen: ['Рамен', 'Ramen'],
  "Lag'mon va spagetti": ['Лапша и спагетти', 'Noodles and spaghetti'],
  'Salat va gazaklar': ['Салаты и закуски', 'Salads and snacks'],
  Pitsa: ['Пицца', 'Pizza'],
  "Qo'shimchalar": ['Добавки', 'Sides'],
  Souslar: ['Соусы', 'Sauces'],
  Choylar: ['Чай', 'Tea'],
  Limonadlar: ['Лимонады', 'Lemonades'],
  Kokteyllar: ['Коктейли', 'Shakes'],
  'Grafinda moxito': ['Мохито в графине', 'Mojito by the jug'],
  'Gazli ichimlik va sharbat': ['Газированные напитки и соки', 'Soft drinks and juices'],
};
const UNITS = { dona: ['шт', 'pcs'], sm: ['см', 'cm'], kg: ['кг', 'kg'], l: ['л', 'l'] };

export const LANGUAGES = [['ru', 'RU', 'Русский'], ['uz', 'UZ', "O'zbekcha"], ['en', 'EN', 'English']];
const COLUMN = { ru: 0, en: 1 };
const SUFFIX = { ru: 'Ru', en: 'En' };

let language = 'ru';
export const currentLanguage = () => language;

/** Called before the app draws itself in the new language. */
export function setLanguage(next) {
  language = next;
  document.documentElement.lang = next;
}

/** The Uzbek text in the chosen language, with {names} filled in. */
export function t(text, values = {}) {
  const found = TEXTS[text]?.[COLUMN[language]] ?? text;
  return found.replace(/\{(\w+)\}/g, (_, name) => values[name]);
}

const size = (text) => text.replace(/\p{L}+/gu, (unit) => UNITS[unit]?.[COLUMN[language]] ?? unit);

/** A product in the chosen language. What nobody has translated stays as it was entered. */
export const localize = (p) => ({
  ...p,
  name: p[`name${SUFFIX[language]}`] || p.name,
  description: p[`description${SUFFIX[language]}`] || p.description,
  size: size(p.size),
  // A search finds a dish by its name in any language.
  words: [p.name, p.nameRu, p.nameEn, p.description, p.descriptionRu, p.descriptionEn, p.category, t(p.category)].join(' '),
});

/** An ordered dish keeps the names it had that day. */
export const itemName = (item) => item.names?.[language] ?? item.name;
