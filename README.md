# Sushi & Wok: Telegram Mini App, Admin Panel va bot

Hammasi o'z kompyuteringizda ishlaydi. Buyruqlarni terminalda, loyiha papkasi ichida bering.

## 1. Bir marta tayyorlash

Kerak: [Node.js 22.12 yoki yangiroq](https://nodejs.org) va [ngrok](https://ngrok.com/download).

```
npm install
```

`.env.example` nusxasini `.env` deb nomlang va `BOT_TOKEN=` dan keyin BotFather tokenini yozing.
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
menyuni to'ldiradi. Uni qayta bersangiz ham, menyudagi o'zgarishlar o'chmaydi.

## 3. ngrok

[ngrok.com](https://ngrok.com) saytida ro'yxatdan o'ting, saytdagi authtoken bilan:

```
ngrok config add-authtoken SIZNING_TOKENINGIZ
ngrok http 3000
```

Chiqqan `https://...` manzilini `.env` faylida `MINI_APP_URL=` dan keyin yozing. Bu oynani yopmang.
Faqat 3000 portni oching: Admin Panel 3001 portda va unda parol yo'q.

## 4. Ishga tushirish

Ikkinchi terminal oynasida:

```
npm run build
npm start
```

- Telegramda botingizni ochib, `/start` bosing, keyin "Buyurtma berish" tugmasini bosing.
- Admin Panel: http://localhost:3001

To'xtatish uchun `Ctrl+C`. Keyingi safar faqat `ngrok http 3000` va `npm start` kerak.
ngrok manzili o'zgargan bo'lsa, avval `.env` dagi `MINI_APP_URL` ni yangilang.
