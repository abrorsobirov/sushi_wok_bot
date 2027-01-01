# Sushi & Wok: Telegram Mini App, Admin Panel va bot

Doimiy ishlashi uchun Vercel'ga qo'yiladi. O'z kompyuteringizda sinash ham mumkin (pastda).

## Vercel'ga qo'yish

1. [vercel.com/new](https://vercel.com/new) sahifasida GitHub bilan kiring va `sushi_wok_bot` ni **Import** qiling.
2. **Environment Variables** bo'limiga quyidagilarni kiriting:
   - `BOT_TOKEN`: BotFather tokeni
   - `ADMIN_PASSWORD`: Admin Panel paroli, kamida 10 ta belgi
   - `DATABASE_URL` va `DATABASE_URL_UNPOOLED`: Neon manzillari
   - Ixtiyoriy: `PAYME_TOKEN` va `CLICK_TOKEN`. Ularni BotFather beradi: botingiz > Bot Settings > Payments.
     Tokeni yo'q to'lov turi mijozga ko'rinmaydi.
3. **Deploy** ni bosing. Jadvallar, menyu va bot o'zi ulanadi.

- Mini App: `https://LOYIHA.vercel.app`
- Admin Panel: `https://LOYIHA.vercel.app/admin`

`main` ga qo'shilgan har bir o'zgarish Vercel'ga o'zi chiqadi. Sozlamani o'zgartirsangiz, **Redeploy** qiling.
Vercel'ning bepul (Hobby) tarifi tijorat uchun emas: haqiqiy savdo uchun Pro kerak.

# O'z kompyuteringizda ishga tushirish

Buyruqlarni terminalda, loyiha papkasi ichida bering. Bot Vercel'ga ulangan bo'lsa, u bu yerda
xabarlarga javob bermaydi. Sinov uchun BotFather'da alohida bot oching.

## 1. Bir marta tayyorlash

Kerak: [Node.js 22.12 yoki yangiroq](https://nodejs.org) va [ngrok](https://ngrok.com/download).

```
npm install
```

`.env.example` nusxasini `.env` deb nomlang va `BOT_TOKEN=` dan keyin BotFather tokenini,
`ADMIN_PASSWORD=` dan keyin kamida 10 ta belgili parol yozing.
Bu faylni hech kimga yubormang.

## 2. Neon bazasi

```
npm i -g neon@latest
neon login
neon init -y --org-id org-dawn-wave-69977725 --project-id cold-bird-21444097 --branch production --services postgres
neon deploy
npm run db:setup
```

`neon login` brauzerni ochadi, o'sha yerda kiring. `npm run db:setup` jadvallarni yaratadi va
menyuni bir marta to'ldiradi. Uni qayta bersangiz ham, menyudagi o'zgarishlar o'chmaydi.

## 3. ngrok

[ngrok.com](https://ngrok.com) saytida ro'yxatdan o'ting, saytdagi authtoken bilan:

```
ngrok config add-authtoken SIZNING_TOKENINGIZ
ngrok http 3000
```

Chiqqan `https://...` manzilini `.env` faylida `MINI_APP_URL=` dan keyin yozing. Bu oynani yopmang.

## 4. Ishga tushirish

Ikkinchi terminal oynasida:

```
npm run build
npm start
```

- Telegramda botingizni ochib, `/start` bosing, keyin "Buyurtma berish" tugmasini bosing.
- Admin Panel: http://localhost:3000/admin

To'xtatish uchun `Ctrl+C`. Keyingi safar faqat `ngrok http 3000` va `npm start` kerak.
ngrok manzili o'zgargan bo'lsa, avval `.env` dagi `MINI_APP_URL` ni yangilang.
