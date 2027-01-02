// What customers read from the server, keyed by the Uzbek text. Staff always get Uzbek.
const TEXTS = {
  // Errors
  'Ilovani Telegramdagi bot orqali qayta oching.': ['Откройте приложение заново через бота в Telegram.', 'Please reopen the app from the bot in Telegram.'],
  "Savatcha bo'sh.": ['Корзина пуста.', 'Your cart is empty.'],
  "Savatchada xatolik bor. Uni qayta to'ldiring.": ['В корзине ошибка. Соберите её заново.', 'Something is wrong with your cart. Please fill it again.'],
  "Bu to'lov turi hozir ishlamayapti. Naqd to'lovni tanlang.": ['Этот способ оплаты сейчас не работает. Выберите наличные.', 'This payment method is not available now. Please choose cash.'],
  "Telefon raqamini to'liq yozing, masalan +998901234567.": ['Введите номер телефона полностью, например +998901234567.', 'Enter the full phone number, for example +998901234567.'],
  'Bu joyga yetkazib bera olmaymiz: juda uzoq.': ['Сюда не доставляем: слишком далеко.', 'We cannot deliver there: it is too far.'],
  'Manzilni yozing.': ['Введите адрес.', 'Enter your address.'],
  "Ba'zi taomlar endi menyuda yo'q. Savatchani yangilang.": ['Некоторых блюд больше нет в меню. Обновите корзину.', 'Some dishes are no longer on the menu. Please update your cart.'],
  "Narxlar o'zgardi. Menyuni yangilab, jami summani tekshiring.": ['Цены изменились. Обновите меню и проверьте сумму.', 'Prices have changed. Refresh the menu and check the total.'],
  "Bu summani onlayn to'lab bo'lmadi. Naqd to'lovni tanlang.": ['Эту сумму не получилось оплатить онлайн. Выберите наличные.', 'This amount could not be paid online. Please choose cash.'],
  'Buyurtma topilmadi.': ['Заказ не найден.', 'Order not found.'],
  "Bu buyurtma to'langan.": ['Этот заказ уже оплачен.', 'This order is already paid.'],
  "Onlayn to'lov hozir ishlamayapti.": ['Онлайн-оплата сейчас не работает.', 'Online payment is not available now.'],
  "Summa o'zgargan. Qayta buyurtma bering.": ['Сумма изменилась. Оформите заказ заново.', 'The total has changed. Please order again.'],
  "Xatolik yuz berdi. Qayta urinib ko'ring.": ['Произошла ошибка. Попробуйте ещё раз.', 'Something went wrong. Please try again.'],

  // Order messages
  'Xush kelibsiz! 🍣 Sushi va wok buyurtma qilish uchun tugmani bosing.': ['Добро пожаловать! 🍣 Нажмите кнопку, чтобы заказать суши и вок.', 'Welcome! 🍣 Tap the button to order sushi and wok.'],
  'Buyurtma berish': ['Заказать', 'Order'],
  'Buyurtmangiz muvaffaqiyatli qabul qilindi! Kassir tasdiqlagach, qancha vaqtda yetib borishini shu yerga yozamiz 🍣': ['Ваш заказ принят! Как только кассир его подтвердит, мы напишем сюда, когда он приедет 🍣', 'Your order has been received! Once the cashier confirms it, we will tell you here when it arrives 🍣'],
  "№{id} buyurtma uchun {sum} so'mni shu kartaga o'tkazing:": ['Для заказа №{id} переведите {sum} сум на эту карту:', 'For order №{id}, please transfer {sum} UZS to this card:'],
  "O'tkazgach, chekni shu yerga yuboring: rasm yoki PDF.": ['После перевода отправьте сюда чек: фото или PDF.', 'After the transfer, send the receipt here: a photo or a PDF.'],
  '🧾 №{id} buyurtma cheki qabul qilindi. Kassir tekshirib, shu yerga yozadi.': ['🧾 Чек по заказу №{id} получен. Кассир проверит его и напишет сюда.', '🧾 We have your receipt for order №{id}. The cashier will check it and write here.'],
  "✅ №{id} buyurtmangiz to'lovi qabul qilindi. Rahmat!": ['✅ Оплата заказа №{id} получена. Спасибо!', '✅ We received the payment for order №{id}. Thank you!'],
  'Chekning rasmini yoki PDF faylini tanlang.': ['Выберите фото чека или файл PDF.', 'Choose a photo of the receipt or a PDF file.'],
  "Chekni yuborib bo'lmadi. Uni botga rasm qilib yuboring.": ['Не получилось отправить чек. Отправьте его фото в чат бота.', 'The receipt could not be sent. Please send a photo of it to the bot.'],
  "№{id} buyurtma uchun {sum} so'mni {name} orqali to'lang.": ['Оплатите {sum} сум за заказ №{id} через {name}.', 'Please pay {sum} UZS for order №{id} with {name}.'],
  "{name} orqali to'lash": ['Оплатить через {name}', 'Pay with {name}'],
  '🔐 Admin parolini yozing.': ['🔐 Введите пароль администратора.', '🔐 Enter the admin password.'],
  "🔐 Kassir parolini yozing.\n\nMijoz bo'lsangiz, «Bekor qilish»ni bosib, savolingizni to'liq yozing.": ['🔐 Введите пароль кассира.\n\nЕсли вы клиент, нажмите «Отмена» и напишите свой вопрос полностью.', '🔐 Enter the cashier password.\n\nIf you are a customer, press “Cancel” and write your whole question.'],
  "❌ Parol noto'g'ri. Qayta yozing yoki «Bekor qilish»ni bosing.": ['❌ Неверный пароль. Введите ещё раз или нажмите «Отмена».', '❌ Wrong password. Try again or press “Cancel”.'],
  "Juda ko'p urinish bo'ldi. 15 daqiqadan keyin qayta yozing.": ['Слишком много попыток. Попробуйте через 15 минут.', 'Too many tries. Please try again in 15 minutes.'],
  'Bekor qilindi. Savolingizni yozishingiz mumkin.': ['Отменено. Можете написать свой вопрос.', 'Cancelled. You can write your question now.'],
  'Bekor qilish': ['Отмена', 'Cancel'],
  'Karta raqamini nusxalash': ['Скопировать номер карты', 'Copy card number'],
  'Zakazni kuzatish': ['Следить за заказом', 'Track order'],
  "🕒 №{id} buyurtmangiz vaqti o'zgardi.\nEndi taxminan {time}da yetib boradi.": ['🕒 Время доставки заказа №{id} изменилось.\nТеперь он приедет примерно через {time}.', '🕒 The delivery time of order №{id} has changed.\nIt will now arrive in about {time}.'],
  '✅ №{id} buyurtmangiz tasdiqlandi, tayyorlanmoqda!\nTaxminan {time}da yetib boradi 🍣': ['✅ Заказ №{id} подтверждён, уже готовим!\nПриедет примерно через {time} 🍣', '✅ Order №{id} is confirmed and being prepared!\nIt will arrive in about {time} 🍣'],
  "🚗 №{id} buyurtmangiz yo'lga chiqdi. Kuryer sizga kelyapti!": ['🚗 Заказ №{id} в пути. Курьер уже едет к вам!', '🚗 Order №{id} is on its way. The courier is coming to you!'],
  '🏁 №{id} buyurtmangiz yetkazildi. Yoqimli ishtaha! 🍣': ['🏁 Заказ №{id} доставлен. Приятного аппетита! 🍣', '🏁 Order №{id} has been delivered. Enjoy your meal! 🍣'],
  '{n} daqiqa': ['{n} минут', '{n} minutes'],
  '1 soat': ['1 час', '1 hour'],
  '1,5 soat': ['1,5 часа', '1.5 hours'],
  'Buyurtma №{id}': ['Заказ №{id}', 'Order №{id}'],
  Jami: ['Итого', 'Total'],

  // Stages, as they read inside a sentence
  'qabul qilindi, kassir tasdiqlashini kutyapmiz': ['принят, ждём подтверждения кассира', 'received, waiting for the cashier to confirm'],
  tayyorlanmoqda: ['готовится', 'being prepared'],
  'kuryer kutilmoqda': ['готов, ждём курьера', 'ready, waiting for the courier'],
  "kuryer yo'lda": ['курьер в пути', 'on its way'],

  // Answers to questions
  '🍣 Zakazingiz holati:': ['🍣 Ваш заказ:', '🍣 Your order:'],
  'Taxminan {n} daqiqada yetib boradi.': ['Приедет примерно через {n} мин.', 'It will arrive in about {n} min.'],
  "Va'da qilingan vaqt o'tibdi, uzr! Kassirdan so'rashingiz mumkin.": ['Обещанное время прошло, извините! Вы можете спросить кассира.', 'It is later than we promised, sorry! You can ask the cashier.'],
  "Hozir yo'lda zakazingiz yo'q. Kassir zakazni tasdiqlaganda, qancha vaqtda yetib borishini yozamiz: odatda {from}dan {to}gacha.": ['Сейчас у вас нет активных заказов. Когда кассир подтвердит заказ, мы напишем, через сколько он приедет: от {from} до {to}.', 'You have no active orders now. When the cashier confirms an order, we tell you when it arrives: {from} to {to}.'],
  "🛵 Yetkazib berish: 1 km uchun {sum} so'm, eng kami ham shu. Savatchada manzilni yozsangiz, aniq narxi chiqadi.": ['🛵 Доставка: {sum} сум за 1 км, это и минимальная цена. Напишите адрес в корзине и увидите точную сумму.', '🛵 Delivery: {sum} UZS per km, which is also the minimum. Type your address in the cart to see the exact price.'],
  '🛵 Yetkazib berish hozir bepul.': ['🛵 Доставка сейчас бесплатная.', '🛵 Delivery is free now.'],
  naqd: ['наличные', 'cash'],
  "kartaga o'tkazma": ['перевод на карту', 'card transfer'],
  "💳 To'lov turlari: {ways}. Zakaz berayotganda tanlaysiz.": ['💳 Способы оплаты: {ways}. Выберите при оформлении заказа.', '💳 You can pay by: {ways}. Choose when you order.'],
  "💵 To'lov naqd, zakaz yetkazilganda.": ['💵 Оплата наличными при получении.', '💵 Pay in cash on delivery.'],
  '🕒 Ish vaqtimiz: {text}': ['🕒 Мы работаем: {text}', '🕒 Our hours: {text}'],
  '📍 Manzilimiz: {text}': ['📍 Наш адрес: {text}', '📍 Our address: {text}'],
  '📞 Telefonimiz: {text}': ['📞 Наш телефон: {text}', '📞 Our phone: {text}'],
  '📖 Barcha taomlar va narxlar menyuda. Tugmani bosing.': ['📖 Все блюда и цены в меню. Нажмите кнопку.', '📖 All dishes and prices are on the menu. Tap the button.'],
  'Assalomu alaykum! 🍣 Nimani bilmoqchisiz? Tanlang yoki savolingizni yozing.': ['Здравствуйте! 🍣 Что вы хотите узнать? Выберите или напишите свой вопрос.', 'Hello! 🍣 What would you like to know? Choose below or write your question.'],
  'Arzimaydi! Yoqimli ishtaha 🍣': ['Пожалуйста! Приятного аппетита 🍣', "You're welcome! Enjoy your meal 🍣"],
  'Zakazim qani?': ['Где мой заказ?', 'Where is my order?'],
  'Yetkazish narxi': ['Цена доставки', 'Delivery price'],
  "To'lov": ['Оплата', 'Payment'],
  'Sushi va wok yetkazib berish, Andijon': ['Доставка суши и вок, Андижан', 'Sushi and wok delivery, Andijan'],
  "Qo'ng'iroq qilish": ['Позвонить', 'Call us'],
  "Videoni to'xtatish yoki davom ettirish": ['Остановить или продолжить видео', 'Pause or play the video'],
  "Xaritada ko'rish": ['Посмотреть на карте', 'See on the map'],
  'Manzil': ['Адрес', 'Address'],
  Til: ['Язык', 'Language'],
  'Biz haqimizda': ['О нас', 'About us'],
  '{year}-yildan beri Andijonda ishlaymiz.': ['Работаем в Андижане с {year} года.', 'Serving Andijan since {year}.'],
  "{n} kishidan {five} tasi 5 yulduz qo'ygan.": ['Оценок с 5 звёздами: {five} из {n}.', '{five} out of {n} ratings are 5 stars.'],
  "Google'da o'qish": ['Читать в Google', 'Read on Google'],
  'Mijozlar fikri': ['Отзывы клиентов', 'Customer reviews'],
  "Tanlangan 5 yulduzli otzivlar. Google'dagi hammasini o'qish": ['Избранные отзывы с 5 звёздами. Читать все в Google', 'Selected 5-star reviews. Read them all on Google'],
  Asoschimiz: ['Основатель', 'Founder'],
  'Google xaritasida {n} ta baho': ['Оценок на Google Картах: {n}', 'Ratings on Google Maps: {n}'],
  'Mahsulotlarimiz halol.': ['Наши продукты халяль.', 'Our products are halal.'],
  'kishiga xizmat qildik': ['гостей обслужили', 'guests served'],
  'kishiga yetkazib berdik': ['доставок сделали', 'deliveries made'],
  Dushanba: ['Понедельник', 'Monday'],
  Seshanba: ['Вторник', 'Tuesday'],
  Chorshanba: ['Среда', 'Wednesday'],
  Payshanba: ['Четверг', 'Thursday'],
  Juma: ['Пятница', 'Friday'],
  Shanba: ['Суббота', 'Saturday'],
  Yakshanba: ['Воскресенье', 'Sunday'],
  'Ish vaqti': ['Время работы', 'Opening hours'],
  Manzil: ['Адрес', 'Address'],
  'Menyuni ochish': ['Открыть меню', 'Open the menu'],
  "Kassirdan so'rash": ['Спросить кассира', 'Ask the cashier'],
  'Savolingizni kassirga yubordim. Javobini shu yerga yozamiz.': ['Отправил ваш вопрос кассиру. Ответ придёт сюда.', 'I have sent your question to the cashier. The answer will come here.'],
  "Hozir kassirga yubora olmadim. Qo'ng'iroq qiling: {phone}": ['Сейчас не получилось связаться с кассиром. Позвоните: {phone}', 'I could not reach the cashier now. Please call: {phone}'],
  "Hozir kassirga yubora olmadim. Birozdan keyin qayta yozib ko'ring.": ['Сейчас не получилось связаться с кассиром. Напишите чуть позже.', 'I could not reach the cashier now. Please write again a little later.'],
  '👤 Kassir javobi:': ['👤 Ответ кассира:', '👤 The cashier replied:'],
  "Savolingizni «kassir» so'zi bilan yozing, masalan: Kassir, sous qo'shib berasizmi?": ['Напишите вопрос со словом «кассир», например: Кассир, можно добавить соус?', 'Write your question with the word “cashier”, for example: Cashier, can you add sauce?'],
  "Hozircha faqat matnni o'qiy olaman. Savolingizni yozib yuboring.": ['Пока я понимаю только текст. Напишите ваш вопрос.', 'For now I can only read text. Please write your question.'],
};

export const LANGUAGES = ['ru', 'uz', 'en'];
const COLUMN = { ru: 0, en: 1 };

/** The Uzbek text in the customer's language, with {names} filled in. */
export function t(language, text, values = {}) {
  const found = TEXTS[text]?.[COLUMN[language]] ?? text;
  return found.replace(/\{(\w+)\}/g, (_, name) => values[name]);
}

const UNITS = { dona: ['шт', 'pcs'], sm: ['см', 'cm'], kg: ['кг', 'kg'], l: ['л', 'l'] };
/** "8 dona" as "8 шт" or "8 pcs". */
export const sizeIn = (language, size) =>
  size.replace(/\p{L}+/gu, (unit) => UNITS[unit]?.[COLUMN[language]] ?? unit);
