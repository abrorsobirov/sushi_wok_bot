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

const SESSION_SECONDS = 30 * 24 * 60 * 60;

const digest = (key, text) => createHmac('sha256', key).update(text).digest();

// Changing the password or the bot token signs everyone out.
const signSession = (expires) =>
  digest(`${config.adminPassword}:${config.botToken}`, `admin:${expires}`).toString('hex');

export function isAdminPassword(password) {
  if (!config.adminPassword || typeof password !== 'string') return false;
  return timingSafeEqual(digest('login', password), digest('login', config.adminPassword));
}

export function createSession(now = Date.now() / 1000) {
  const expires = Math.floor(now) + SESSION_SECONDS;
  return `${expires}.${signSession(expires)}`;
}

export function isSession(value, now = Date.now() / 1000) {
  const [expires, signature] = String(value ?? '').split('.');
  if (!config.adminPassword || !signature || !(Number(expires) > now)) return false;
  return timingSafeEqual(digest('session', signature), digest('session', signSession(expires)));
}

export function setSession(res, value) {
  res.cookie('admin', value, {
    httpOnly: true,
    sameSite: 'strict',
    secure: Boolean(process.env.VERCEL),
    path: '/api/admin',
    maxAge: value ? SESSION_SECONDS * 1000 : 0,
  });
}

export function adminAuth(req, res, next) {
  const cookie = req.get('Cookie')?.match(/(?:^|;\s*)admin=([^;]+)/)?.[1];
  if (isSession(cookie)) return next();
  res.status(401).json({ error: 'Parolni kiriting.' });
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
