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
  'Joylashuv olindi': ['Местоположение получено', 'Location received'],
  'Joylashuvni yuborish': ['Отправить местоположение', 'Send my location'],
  'Kassirga izoh (ixtiyoriy)': ['Комментарий кассиру (необязательно)', 'Note to the cashier (optional)'],
  "Masalan: achchiq bo'lmasin, eshik kodi 25": ['Например: не острое, код двери 25', 'For example: not spicy, door code 25'],
  "To'lov turi": ['Способ оплаты', 'Payment method'],
  Naqd: ['Наличные', 'Cash'],
  "Kartaga o'tkazma": ['Перевод на карту', 'Card transfer'],
  'Karta raqami buyurtmani tasdiqlaganingizdan keyin chiqadi.': ['Номер карты появится после подтверждения заказа.', 'The card number appears after you confirm the order.'],
  'Manzilni xaritada topish': ['Найти адрес на карте', 'Find the address on the map'],
  'Qidiryapmiz…': ['Ищем…', 'Searching…'],
  "Topildi: {name}. Belgi aniq uy ustida tursin, kerak bo'lsa xaritani suring.": ['Нашли: {name}. Если метка не на том доме, подвиньте карту.', 'Found: {name}. If the pin is not on the right house, move the map.'],
  "Bu manzil topilmadi. Xaritani suring: belgi kerakli uy ustida tursin.": ['Адрес не нашёлся. Двигайте карту, чтобы метка стояла на нужном доме.', 'We could not find this address. Move the map so that the pin is on the right house.'],
  'Boshqa odamga yetkazilsin': ['Доставить другому человеку', 'Deliver to someone else'],
  'Oluvchining ismi': ['Имя получателя', "Recipient's name"],
  'Oluvchining telefoni': ['Телефон получателя', "Recipient's phone"],
  "Kuryer shu odamga qo'ng'iroq qiladi. Zakaz haqidagi xabarlar sizga keladi.": ['Курьер позвонит этому человеку. Сообщения о заказе придут вам.', 'The courier will call this person. Messages about the order come to you.'],
  "Naqd pulni oluvchi beradi. O'zingiz to'lasangiz, kartaga o'tkazing.": ['Наличными заплатит получатель. Чтобы заплатить самому, выберите перевод на карту.', 'The recipient will pay in cash. To pay yourself, choose card transfer.'],
  'Naqd pulni oluvchi beradi.': ['Наличными заплатит получатель.', 'The recipient will pay in cash.'],
  'Oluvchi: {text}': ['Получатель: {text}', 'Recipient: {text}'],
  'Xaritani suring: belgi kerakli uy ustida tursin.': ['Двигайте карту, чтобы метка стояла на нужном доме.', 'Move the map so that the pin is on the right house.'],
  'Shu yerga yetkazing': ['Доставить сюда', 'Deliver here'],
  'Xarita ochilmadi. Internetni tekshiring.': ['Карта не открылась. Проверьте интернет.', 'The map did not open. Check your connection.'],
  "Joylashuvni olib bo'lmadi. Xaritadan tanlang.": ['Не удалось получить местоположение. Выберите место на карте.', 'Could not get your location. Please choose it on the map.'],
  'Joylashuvni belgilang': ['Отметьте место', 'Set the place'],
  'Hisoblanmoqda…': ['Считаем…', 'Calculating…'],
  'Narxini kassir aytadi': ['Цену скажет кассир', 'The cashier will tell you'],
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
