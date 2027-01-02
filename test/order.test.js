import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.BOT_TOKEN = '1:test';
process.env.DATABASE_URL = 'postgresql://x:x@127.0.0.1:1/x';
process.env.PAYME_TOKEN = 'test';
process.env.CLICK_TOKEN = '';
const { parseSettings } = await import('../src/controllers/adminController.js');
const { parseOrder, quoteDelivery } = await import('../src/controllers/cartController.js');
const { paymentProblem } = await import('../src/controllers/paymentController.js');
const { acceptOrder, priceDelivery, moveOrder, orderButtons, TIMES, timeText } = await import('../src/controllers/deliveryController.js');
const { readyAnswer } = await import('../src/controllers/chatController.js');
const { topicOf } = await import('../src/utils/questions.js');
const { orderText } = await import('../src/controllers/staffController.js');
const { nameLink } = await import('../src/utils/customer.js');
const { distanceKm, pointOf } = await import('../src/utils/distance.js');

test('distance is measured from the point in the order', () => {
  const body = { items: [{ id: 1, qty: 1 }], phone: '998901234567', address: 'Navoiy 5', lat: 41.3, lon: 69.2 };
  const point = pointOf(parseOrder(body).location);
  assert.deepEqual(point, { lat: 41.3, lon: 69.2 });
  // One degree of latitude is about 111 km.
  assert.ok(Math.abs(distanceKm({ lat: 42.3, lon: 69.2 }, point) - 111.2) < 0.1);
  assert.equal(pointOf('Navoiy 5'), null);
});

test('only payment methods that the restaurant set up are accepted', async () => {
  const body = { items: [{ id: 1, qty: 1 }], phone: '998901234567', address: 'Navoiy 5' };
  assert.equal(parseOrder(body).payment, 'naqd');
  assert.equal(parseOrder({ ...body, payment: 'payme' }).payment, 'payme');
  assert.throws(() => parseOrder({ ...body, payment: 'toString' }));
  // The tests have a token for Payme only.
  const { isOffered } = await import('../src/utils/payments.js');
  const settings = { cardNumber: '', paymeLink: '', clickLink: '' };
  assert.deepEqual(['naqd', 'karta', 'payme', 'click', 'toString'].map((p) => isOffered(p, settings)), [true, false, true, false, false]);
  assert.ok(isOffered('karta', { ...settings, cardNumber: '8600000000000000' }));
  assert.ok(isOffered('click', { ...settings, clickLink: 'https://my.click.uz/a' }));
});

test('a payment must match an unpaid order', () => {
  const paid = { currency: 'UZS', total_amount: 6500000 };
  assert.equal(paymentProblem({ total: 65000, paidAt: null }, paid), null);
  assert.ok(paymentProblem(null, paid));
  assert.ok(paymentProblem({ total: 65000, paidAt: new Date() }, paid));
  assert.ok(paymentProblem({ total: 70000, paidAt: null }, paid));
});

test('settings reject bad prices and places', () => {
  assert.deepEqual(parseSettings({ deliveryPaid: false }), { deliveryPaid: false });
  assert.deepEqual(parseSettings({ lat: 41.3, lon: 69.2 }), { lat: 41.3, lon: 69.2 });
  assert.throws(() => parseSettings({ deliveryPerKm: 0 }));
  assert.throws(() => parseSettings({ lat: 41.3 }));
  assert.throws(() => parseSettings({ lat: 141, lon: 69 }));
  assert.deepEqual(parseSettings({ cardNumber: '1111 2222 3333 4444', cardHolder: ' A B ' }), {
    cardNumber: '1111222233334444', cardHolder: 'A B',
  });
  assert.deepEqual(parseSettings({ cardNumber: '', cardHolder: 'A' }), { cardNumber: '', cardHolder: '' });
  assert.throws(() => parseSettings({ cardNumber: '1111 2222', cardHolder: 'A' }));
  assert.throws(() => parseSettings({ cardNumber: '1111222233334444' }));
});

test('staff see what was ordered, by whom, where and how far', () => {
  const text = orderText(
    {
      id: 7, total: 105000, deliveryFee: 15000, payment: 'karta', paidAt: null,
      items: [{ name: 'Pepperoni, 38 sm', qty: 1 }], location: 'Navoiy 5 https://maps.google.com/?q=41.3,69.2',
    },
    { name: 'Ali', phone: '+998901234567' }, { lat: 41.31, lon: 69.2 },
  );
  for (const part of ['№7', 'Pepperoni, 38 sm × 1', "105 000 so'm", "15 000 so'm", "to'lanmagan", '+998901234567', 'Navoiy 5', '1,1 km']) {
    assert.ok(text.includes(part), part);
  }
});

test('staff promise only the offered times', async () => {
  assert.deepEqual(TIMES.map(timeText), ['30 daqiqa', '40 daqiqa', '1 soat', '1,5 soat']);
  await assert.rejects(acceptOrder(1, 5));
  await assert.rejects(acceptOrder(1, '40'));
});

test("the customer's comment reaches the staff", () => {
  const body = { items: [{ id: 1, qty: 1 }], phone: '998901234567', address: 'Navoiy 5' };
  assert.equal(parseOrder(body).comment, '');
  assert.equal(parseOrder({ ...body, comment: { a: 1 } }).comment, '');
  assert.equal(parseOrder({ ...body, comment: 'x'.repeat(400) }).comment.length, 300);
  const { comment, location } = parseOrder({ ...body, comment: ' Eshik kodi 25 ' });
  const order = { id: 7, total: 1, deliveryFee: 0, payment: 'naqd', items: [{ name: 'Fri', qty: 1 }], location };
  const user = { name: 'Ali', phone: '+998901234567' };
  assert.ok(orderText({ ...order, comment }, user, { lat: null }).startsWith('🔔 Yangi zakaz №7\n💬 Izoh: Eshik kodi 25\n\nFri × 1'));
  assert.ok(orderText({ ...order, comment: '' }, user, { lat: null }).startsWith('🔔 Yangi zakaz №7\n\nFri × 1'));
});

test('staff price the delivery before they accept an order', async () => {
  const order = { id: 7, status: 'kutilmoqda', total: 45000, deliveryFee: 0, feePending: true, payment: 'naqd', items: [{ name: 'Fri', qty: 1 }], location: 'Navoiy 5' };
  const data = (changes, ...rest) =>
    orderButtons({ ...order, ...changes }, ...rest).inline_keyboard.flat().map((b) => b.callback_data).filter(Boolean);
  assert.ok(data().every((d) => /^fee:7:\d+:yoq$/.test(d)));
  const priced = { feePending: false, deliveryFee: 15000, feeBy: 'Admin' };
  assert.deepEqual(data(priced), ['ok:7:30', 'ok:7:40', 'ok:7:60', 'ok:7:90', 'fee:7:edit']);
  assert.ok(data(priced, true).includes('fee:7:20000:15000'));
  assert.ok(!data({ ...priced, paidAt: new Date() }).includes('fee:7:edit'));
  assert.match(orderText(order, { name: 'Ali', phone: '+998901234567' }, { lat: null }), /yetkazishsiz[\s\S]*Yetkazish narxini tanlang/);
  // Each is refused before the database is asked.
  for (const fee of [-1, 15, 1.5, '15000', 6_000_000]) await assert.rejects(priceDelivery(7, fee, null, 'Admin'), /narxi/);
});

test('an order moves one stage at a time', async () => {
  // Each is refused before the database is asked.
  for (const [from, to] of [
    ['kutilmoqda', 'tasdiqlandi'], ['tasdiqlandi', 'yetkazildi'], ['yolda', 'yolda'], [undefined, 'yolda'], ['yolda', 'x'],
  ]) await assert.rejects(moveOrder(1, from, to), /holat/);
  const data = (status) => orderButtons({ id: 7, status }).inline_keyboard.flat().map((b) => b.callback_data).filter(Boolean);
  assert.deepEqual(data('kutilmoqda'), ['ok:7:30', 'ok:7:40', 'ok:7:60', 'ok:7:90']);
  assert.deepEqual(data('kuryer'), ['st:7:kuryer:yolda', 'st:7:kuryer:tasdiqlandi']);
  assert.deepEqual(data('yetkazildi'), ['st:7:yetkazildi:yolda']);
});

test('the bot knows what a question is about', () => {
  const cases = {
    order: ['Zakazim qani?', 'Буюртмам қачон келади', 'где мой заказ', 'qachon yetib keladi', 'soat nechada keladi', 'Where is my order?'],
    hours: ['Ish vaqtingiz qanday', 'soat nechagacha ishlaysizlar?', 'Сиз очиқмисиз', 'до скольки работаете', 'When are you open'],
    address: ['Manzilingiz qayerda', 'qaerdasiz', 'адрес?'],
    delivery: ['Yetkazib berish qancha', 'dostafka pullikmi', 'Доставка бесплатно?'],
    payment: ["karta orqali to'lasa bo'ladimi", 'To‘lov qanday', 'тўлов'],
    menu: ['menyu', 'setlar narxi', 'Сколько стоит сет', 'how much is a set'],
    hello: ['Salom', 'Assalomu alaykum', 'Здравствуйте!'],
    thanks: ['Rahmat!', 'katta raxmat', 'спасибо', 'Thank you'],
    kassir: [
      'my order is cold', 'отмените заказ', 'Cashier, a question',
      'Salom, tug\'ilgan kunga 20 kishilik joy bormi', 'Zakazim sovuq keldi', 'zakazni bekor qiling', 'Kassir, menyu haqida savol',
      `menyu ${'a'.repeat(130)}`, '👍',
    ],
  };
  for (const [topic, texts] of Object.entries(cases)) {
    for (const text of texts) assert.equal(topicOf(text), topic, text);
  }
});

test('ready answers say only what is true now', () => {
  const settings = { deliveryPaid: false, deliveryPerKm: 6000, lat: 40.78, lon: 72.34, cardNumber: '', hours: '', address: '', phone: '' };
  const say = (topic, changes, orders) => readyAnswer(topic, { settings: { ...settings, ...changes }, orders, now: 60 * 60000 });
  assert.match(say('delivery'), /bepul/);
  assert.match(say('delivery', { deliveryPaid: true }), /1 km uchun 6 000 so'm/);
  assert.match(say('delivery', { deliveryPaid: true, lat: null }), /kassir narxini qo'shib/);
  assert.match(say('delivery', { deliveryPaid: true, cashierPrices: true }), /kassir narxini qo'shib/);
  assert.doesNotMatch(say('payment'), /kartaga/);
  assert.match(say('payment', { cardNumber: '1' }), /kartaga/);
  assert.equal(say('hours'), null);
  assert.match(say('hours', { hours: '10:00-23:00' }), /10:00-23:00/);
  const week = say('hours', { hours: 'Du 10:00–22:00, Se–Ya 10:00–23:00' });
  assert.match(week, /Dushanba: 10:00–22:00\nSeshanba: 10:00–23:00[\s\S]*Yakshanba: 10:00–23:00$/);
  assert.match(say('hours', { hours: 'Du 10:00–22:00' }), /: Du 10:00/);
  const order = { id: 7, status: 'yolda', minutes: 40, acceptedAt: new Date(30 * 60000) };
  assert.match(say('order', {}, [order, { id: 6, status: 'yetkazildi' }]), /№7: kuryer yo'lda\. Taxminan 10 daqiqada/);
  assert.match(say('order', {}, [{ ...order, minutes: 30 }]), /vaqt o'tibdi/);
  assert.match(say('order', {}, [{ id: 6, status: 'yetkazildi' }]), /zakazingiz yo'q/);
  assert.equal(say('kassir'), null);
  const russian = readyAnswer('order', { settings, language: 'ru', orders: [order], now: 60 * 60000 });
  assert.match(russian, /№7: курьер в пути\. Приедет примерно через 10 мин/);
});

test('a receipt goes to the newest unpaid transfer without one', async () => {
  const { fileKind, orderForReceipt } = await import('../src/controllers/receiptController.js');
  const order = (id, more) => ({ id, payment: 'karta', paidAt: null, receiptId: null, ...more });
  const orders = [order(5, { payment: 'naqd' }), order(4, { receiptId: 'x' }), order(3), order(2, { paidAt: new Date() })];
  assert.equal(orderForReceipt(orders).id, 3);
  assert.equal(orderForReceipt(orders.slice(0, 2)).id, 4);
  assert.equal(orderForReceipt([orders[0], orders[3]]), null);
  assert.equal(fileKind(Buffer.from('%PDF-1.7')), 'pdf');
  assert.equal(fileKind(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'jpg');
  assert.equal(fileKind(Buffer.from('<html>')), null);
  assert.equal(fileKind({}), null);
});

test('delivery costs 6 000 a km from the restaurant', () => {
  const settings = { deliveryPaid: true, deliveryPerKm: 6000, lat: 40.78, lon: 72.34 };
  const north = (km) => ({ lat: 40.78 + km / 111.195, lon: 72.34 });
  assert.deepEqual(quoteDelivery(settings, north(3)), { km: 3, fee: 18000 });
  assert.deepEqual(quoteDelivery(settings, north(3.42)), { km: 3.4, fee: 20400 });
  assert.deepEqual(quoteDelivery(settings, north(0.3)), { km: 0.3, fee: 6000 });
  assert.deepEqual(quoteDelivery(settings, north(60)), { km: 60, fee: 360000 }); // No place is too far.
  assert.deepEqual(quoteDelivery({ ...settings, cashierPrices: true }, north(3)), { km: 3, fee: 0 });
  assert.deepEqual(quoteDelivery(settings, null), { km: null, fee: 0 });
  assert.deepEqual(quoteDelivery({ ...settings, deliveryPaid: false }, north(3)), { km: 3, fee: 0 });
  assert.deepEqual(quoteDelivery({ ...settings, deliveryPaid: false }, null), { km: null, fee: 0 });
  assert.deepEqual(quoteDelivery({ ...settings, lat: null }, null), { km: null, fee: 0 });
});

test('a typed address is found among the saved streets', async () => {
  const { findPlace, readStreets } = await import('../src/utils/places.js');
  const streets = readStreets([
    { name: "Alisher Navoiy shoh ko‘chasi", houses: [['5', 40.77, 72.358], ['12А', 40.771, 72.3587]], points: [[40.77, 72.358]] },
    { name: "Alisher Navoiy koʻchasi", houses: [['30-uy', 40.772, 72.359]], points: [] },
    { name: "Navoiy tor koʻchasi", houses: [], points: [[40.79, 72.33]] },
    { name: "Bobur shoh koʻchasi", houses: [], points: [[40.74, 72.32], [40.765, 72.34], [40.8, 72.37]] },
    { name: '4-mikrorayon', houses: [['12', 40.76, 72.37]], points: [] },
  ]);
  const find = (text) => findPlace(text, streets);
  for (const text of ['Navoiy 5', 'ул. Навои 5, кв 12', "Andijon, Alisher Navoiy shoh ko'chasi 5"]) {
    assert.equal(find(text).place?.lat, 40.77, text);
    assert.equal(find(text).place.exact, true);
  }
  assert.equal(find('Навои 12 а').place.lat, 40.771);
  assert.equal(find('Navoiy 30').place.lat, 40.772);
  assert.equal(find('4 мкр 12').place.lat, 40.76);
  assert.equal(find("Alisher Navoiy 7").place.exact, false);
  assert.equal(find("Navoiy tor ko'chasi 3").place.lat, 40.79);
  // Two streets may be meant, or the street is too long to guess.
  assert.deepEqual(find('Navoiy 300, kv 2'), { place: null, streets: ["Navoiy tor koʻchasi", "Alisher Navoiy shoh ko‘chasi"], house: '300, kv 2' });
  assert.equal(find('Navo').streets.length, 2);
  assert.equal(find('Ali 5').place, null);
  assert.deepEqual(find('Bobur 10'), { place: null, streets: [], house: '' });
  // Another town's street of the same name is not ours.
  for (const text of ["Namangan, Navoiy ko'chasi 5", 'г. Наманган, Навои 5', 'Navoiy 5, Toshkent', "Farg'ona shahri Navoiy 5"]) {
    assert.deepEqual(find(text), { place: null, streets: [], house: '' }, text);
  }
  assert.ok(find("Navoiy 5, Toshkent ko'chasi yonida").place);
  for (const text of ['Amir Temur 5', '5', '', '12 mikrorayon 4']) assert.equal(find(text).place, null, text);
});

test("the dollar rate is read from the Central Bank's answer", async () => {
  const { readRate } = await import('../src/utils/rate.js');
  assert.equal(readRate([{ Ccy: 'USD', Nominal: '1', Rate: '12500.50' }]), 12500.5);
  for (const bad of [null, {}, [], [{ Ccy: 'EUR', Nominal: '1', Rate: '13000' }], [{ Ccy: 'USD', Rate: 'x' }]]) {
    assert.equal(readRate(bad), null);
  }
});

test("the customer's name in an order opens their Telegram", () => {
  const order = { id: 7, total: 1, deliveryFee: 0, payment: 'naqd', items: [{ name: 'Fri', qty: 1 }], location: 'Navoiy 5' };
  const user = { name: 'Ali 🍣', username: 'ali_uz', phone: '+998901234567', telegramId: 42n };
  const text = orderText(order, user, { lat: null });
  assert.ok(text.includes('Ali 🍣, @ali_uz, +998901234567'));
  const [link] = nameLink(text, user);
  assert.equal(text.slice(link.offset, link.offset + link.length), 'Ali 🍣');
  assert.equal(link.user.id, 42);
  assert.ok(!orderText(order, { ...user, username: null }, { lat: null }).includes('@'));
});

test("payment links lead only to Payme's and Click's own sites", async () => {
  const { parseSettings } = await import('../src/controllers/adminController.js');
  assert.equal(parseSettings({ paymeLink: ' https://payme.uz/abc ' }).paymeLink, 'https://payme.uz/abc');
  assert.equal(parseSettings({ clickLink: 'https://my.click.uz/services/pay?a=1' }).clickLink, 'https://my.click.uz/services/pay?a=1');
  assert.equal(parseSettings({ paymeLink: '' }).paymeLink, '');
  for (const paymeLink of [
    'http://payme.uz/a', 'payme.uz/a', 'https://payme.uz.evil.com/a', 'https://notpayme.uz/a', 'https://payme.uz@evil.com/a',
    'https://click.uz/a', 'javascript:alert(1)',
  ]) assert.throws(() => parseSettings({ paymeLink }), /havolasi/, paymeLink);
});

test('only the bare word opens the staff sign-in', async () => {
  const { roleIn } = await import('../src/controllers/loginController.js');
  assert.deepEqual(['admin', ' Админ ', '/admin', 'Kassir', 'КАССИР.'].map(roleIn), ['admin', 'admin', 'admin', 'kassir', 'kassir']);
  assert.deepEqual(["Kassir, sous qo'shib berasizmi?", 'administrator', '', 'menyu'].map(roleIn), [null, null, null, null]);
});

test('six digits are a code from the bot, anything else is a password', async () => {
  const { createSiteCode, siteCodeIn } = await import('../src/middlewares/auth.middleware.js');
  assert.match(createSiteCode(), /^\d{6}$/);
  assert.deepEqual(['012345', ' 012 345 ', '12345', '12345678', 'parol1'].map(siteCodeIn), ['012345', '012345', null, null, null]);
});

test('the link page shows what the admin filled in, safely', async () => {
  const { linkPage } = await import('../src/controllers/linkController.js');
  const empty = { instagram: '', telegram: '', phone: '', address: '', hours: '', lat: null, lon: null };
  const page = (changes) => linkPage({ settings: { ...empty, ...changes }, language: 'uz', username: 'test_bot' });
  assert.match(page({}), /t\.me\/test_bot\?startapp/);
  assert.doesNotMatch(page({}), /<li>/);
  const full = page({ phone: '+998 90 123-45-67, 2-yo\'lak', hours: '<script>', lat: 40.8, lon: 72.3 });
  assert.match(full, /href="tel:\+998901234567"/);
  assert.match(page({ hours: '24/7' }), /class="neon always"[^>]*>24\/7</);
  assert.match(page({ hours: 'Du 10:00–22:00, Se–Ya 10:00–23:00' }), /class="neon"[^>]*>10:00\n22:00</);
  assert.doesNotMatch(page({ hours: '10:00' }), /class="neon/);
  const two = page({ phone: '+998 90 123 45 67, +998 97 765-43-21' });
  assert.match(two, /tel:\+998901234567[\s\S]*tel:\+998977654321/);
  assert.match(page({ phone: '+998901234567 +998977654321' }), /tel:\+998901234567"[\s\S]*tel:\+998977654321"/);
  assert.match(full, /query=40\.8,72\.3/);
  assert.match(full, /&#60;script&#62;/);
  assert.doesNotMatch(full, /Biz haqimizda/);
  const about = page({ foundedYear: 2019, founder: 'Temur', servedCount: 1500, halal: false });
  assert.match(about, /2019-yildan beri[\s\S]*Temur[\s\S]*Asoschimiz/);
  assert.doesNotMatch(about, /halol|yetkazib berdik/);
  assert.throws(() => parseSettings({ foundedYear: 20190 }));
  assert.throws(() => parseSettings({ servedCount: -1 }));
  assert.throws(() => parseSettings({ googleRating: 6 }));
  assert.doesNotMatch(page({ googleRating: 4.2, googleCount: 0 }), /class="rating"/);
  assert.match(page({ googleRating: 4.2, googleCount: 15, googleFive: 10 }), /15 kishidan 10 tasi/);
  const reviews = page({ reviews: 'Aziz: Zo\'r <b>10:10</b>' });
  assert.match(reviews, /<b>Aziz<\/b>[\s\S]*★★★★★[\s\S]*Zo&#39;r &#60;b&#62;10:10/);
  assert.match(page({ reviews: 'Ali (4): Yaxshi' }), /<b>Ali<\/b> <span[^>]*4\/5">★★★★<i>★<\/i>/);
  const linked = page({ reviews: 'Lola: https://maps.app.goo.gl/abc1\nAli: Mazali https://maps.app.goo.gl/abc2' });
  assert.match(linked, /<b>Lola<\/b>[\s\S]*?href="https:\/\/maps\.app\.goo\.gl\/abc1"[\s\S]*<p>Mazali<\/p>[\s\S]*abc2"/);
  assert.equal(parseSettings({ reviews: ' Aziz: Mazali \n\n Lola: Rahmat' }).reviews, 'Aziz: Mazali\nLola: Rahmat');
  assert.throws(() => parseSettings({ reviews: 'ismi yo\'q' }));
  assert.match(page({ googleRating: 4.2, googleCount: 15 }), /width:84%.*[\s\S]*4,2.*15 ta baho/);
});

test('social accounts are saved as links to their own site', () => {
  assert.equal(parseSettings({ instagram: '@sushi.wok' }).instagram, 'https://www.instagram.com/sushi.wok');
  assert.equal(parseSettings({ instagram: 'instagram.com/sushi_wok/?igsh=1' }).instagram, 'https://www.instagram.com/sushi_wok');
  assert.equal(parseSettings({ telegram: 'https://t.me/+AbCd' }).telegram, 'https://t.me/+AbCd');
  assert.equal(parseSettings({ telegram: '' }).telegram, '');
  for (const bad of ['https://evil.uz/a', 'javascript:alert(1)', 'a b']) assert.throws(() => parseSettings({ instagram: bad }));
});
