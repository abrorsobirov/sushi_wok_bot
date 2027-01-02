import { createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import config from '../config/default.js';
import { t } from '../utils/i18n.js';
import { Cashier } from '../models/Cashier.js';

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
    return res.status(401).json({ error: t(req.get('X-Language'), 'Ilovani Telegramdagi bot orqali qayta oching.') });
  }
  req.telegramUser = {
    id: user.id,
    name: [user.first_name, user.last_name].filter(Boolean).join(' ') || 'Mijoz',
    username: user.username,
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

export function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return `${salt}:${scryptSync(password, salt, 32).toString('hex')}`;
}

export function isPassword(password, hash) {
  if (!hash || typeof password !== 'string') return false;
  return timingSafeEqual(Buffer.from(hashPassword(password, hash.split(':')[0])), Buffer.from(hash));
}

// A cashier's session also depends on their password, so changing it signs them out.
const signCashier = (id, expires, hash) =>
  digest(`${config.adminPassword}:${config.botToken}`, `cashier:${id}:${expires}:${hash}`).toString('hex');

export function createCashierSession({ id, passwordHash }, now = Date.now() / 1000) {
  const expires = Math.floor(now) + SESSION_SECONDS;
  return `cashier.${id}.${expires}.${signCashier(id, expires, passwordHash)}`;
}

export function isCashierSession(value, cashier, now = Date.now() / 1000) {
  const [role, id, expires, signature] = String(value ?? '').split('.');
  if (role !== 'cashier' || Number(id) !== cashier?.id) return false;
  if (!config.adminPassword || !signature || !(Number(expires) > now)) return false;
  const expected = signCashier(id, expires, cashier.passwordHash);
  return timingSafeEqual(digest('session', signature), digest('session', expected));
}

const CODE_SECONDS = 15 * 60;
const signCode = (id, expires) =>
  digest(`${config.adminPassword}:${config.botToken}`, `code:${id}:${expires}`).toString('hex').slice(0, 32);

/** A short-lived code for the bot's start link, which allows letters, digits, _ and - only. */
export function createStaffCode(id, now = Date.now() / 1000) {
  const expires = Math.floor(now) + CODE_SECONDS;
  return `staff-${id}-${expires}-${signCode(id, expires)}`;
}

/** Returns the id in the code, or null if the code is wrong or too old. */
export function readStaffCode(code, now = Date.now() / 1000) {
  const [, id, expires, signature] = String(code).match(/^staff-(\d{1,9})-(\d{1,12})-([0-9a-f]{32})$/) ?? [];
  if (!signature || !config.adminPassword || !(Number(expires) > now)) return null;
  return timingSafeEqual(Buffer.from(signature), Buffer.from(signCode(id, expires))) ? Number(id) : null;
}

const keyed = (kind, text) => digest(`${config.adminPassword}:${config.botToken}`, `${kind}:${text}`).toString('hex');

/** Six digits to type into the Admin Panel. */
export const createSiteCode = () => String(randomInt(1_000_000)).padStart(6, '0');
/** The code inside what was typed, spaces allowed, or null. Passwords are longer. */
export const siteCodeIn = (text) => (/^\d{3}\s?\d{3}$/.test(text.trim()) ? text.replace(/\s/g, '') : null);
// Without the key, a six-digit code could be found from its hash.
export const hashSiteCode = (code) => keyed('site-code', code);
/** Vercel writes the visitor's own address in this header, whatever they send themselves. */
export const hashAddress = (req) => keyed('address', req.get('X-Real-IP') ?? req.ip);

export function setSession(res, value) {
  res.cookie('admin', value, {
    httpOnly: true,
    sameSite: 'strict',
    secure: Boolean(process.env.VERCEL),
    path: '/api/admin',
    maxAge: value ? SESSION_SECONDS * 1000 : 0,
  });
}

/** Lets in the admin and the cashier, and notes which one it is. */
export async function staffAuth(req, res, next) {
  const cookie = req.get('Cookie')?.match(/(?:^|;\s*)admin=([^;]+)/)?.[1];
  if (isSession(cookie)) req.role = 'admin';
  else {
    const id = Number(cookie?.match(/^cashier\.(\d{1,9})\./)?.[1]);
    const cashier = id ? await Cashier.byId(id) : null;
    if (!isCashierSession(cookie, cashier)) return res.status(401).json({ error: 'Parolni kiriting.' });
    Object.assign(req, { role: 'cashier', cashier });
  }
  next();
}

export function adminOnly(req, res, next) {
  if (req.role === 'admin') return next();
  res.status(403).json({ error: 'Buni faqat admin qila oladi.' });
}

export class BadRequest extends Error {
  status = 400;
}

export function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) throw new BadRequest("Noto'g'ri raqam.");
  return id;
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.code === 'P2025') return res.status(404).json({ error: 'Topilmadi.' });
  const status = error.status ?? 500;
  if (status >= 500) console.error(error);
  // The Admin Panel sends no language and gets Uzbek.
  const message = error instanceof BadRequest ? error.message : "Xatolik yuz berdi. Qayta urinib ko'ring.";
  res.status(status).json({ error: t(req.get('X-Language'), message) });
}
