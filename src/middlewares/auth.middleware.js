import { createHmac, timingSafeEqual } from 'node:crypto';
import config from '../config/default.js';

const MAX_AGE_SECONDS = 24 * 60 * 60;

/** Checks Telegram's signature: https://core.telegram.org/bots/webapps */
export function readInitData(initData, botToken, now = Date.now() / 1000) {
  const params = new URLSearchParams(initData);
  const hash = Buffer.from(params.get('hash') ?? '', 'hex');
  params.delete('hash');
  const text = [...params].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const key = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const expected = createHmac('sha256', key).update(text).digest();
  if (hash.length !== expected.length || !timingSafeEqual(hash, expected)) return null;
  if (now - Number(params.get('auth_date')) > MAX_AGE_SECONDS) return null;
  try {
    return JSON.parse(params.get('user'));
  } catch {
    return null;
  }
}

export function telegramAuth(req, res, next) {
  const user = readInitData(req.get('X-Telegram-Init-Data') ?? '', config.botToken);
  if (!user?.id) {
    return res.status(401).json({ error: 'Ilovani Telegramdagi bot orqali qayta oching.' });
  }
  req.telegramUser = {
    id: user.id,
    name: [user.first_name, user.last_name].filter(Boolean).join(' ') || 'Mijoz',
  };
  next();
}

/** The admin panel has no password, so it only answers this computer's own address. */
export function localOnly(req, res, next) {
  if (['localhost', '127.0.0.1'].includes(req.hostname)) return next();
  res.status(403).json({ error: 'Admin panel faqat shu kompyuterda ochiladi.' });
}

export class BadRequest extends Error {
  status = 400;
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.code === 'P2025') return res.status(404).json({ error: 'Topilmadi.' });
  const status = error.status ?? 500;
  if (status >= 500) console.error(error);
  const message = error instanceof BadRequest ? error.message : "Xatolik yuz berdi. Qayta urinib ko'ring.";
  res.status(status).json({ error: message });
}
