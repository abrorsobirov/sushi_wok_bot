import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';

process.env.ADMIN_PASSWORD = 'test-password';
process.env.DATABASE_URL = 'postgresql://x:x@127.0.0.1:1/x';
const { parseProduct } = await import('../src/controllers/adminController.js');
const {
  adminOnly, createCashierSession, createSession, hashPassword, isAdminPassword, isCashierSession, isPassword,
  isSession, readInitData,
} = await import(
  '../src/middlewares/auth.middleware.js'
);

const TOKEN = '1:test';

function sign(fields) {
  const text = Object.entries(fields).map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const key = createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  const hash = createHmac('sha256', key).update(text).digest('hex');
  return new URLSearchParams({ ...fields, hash }).toString();
}
const fields = { user: '{"id":7,"first_name":"Ali"}', auth_date: '1000', signature: 'x' };

test('accepts data signed by Telegram', () => {
  assert.equal(readInitData(sign(fields), TOKEN, 1010).id, 7);
});

test('rejects forged, foreign, old and empty data', () => {
  const forged = sign(fields).replace('%3A7', '%3A8');
  assert.equal(readInitData(forged, TOKEN, 1010), null);
  assert.equal(readInitData(sign(fields), '2:other', 1010), null);
  assert.equal(readInitData(sign(fields), TOKEN, 1000 + 86401), null);
  assert.equal(readInitData('', TOKEN, 1010), null);
});

test('product needs a safe image address and whole prices', () => {
  const good = { name: 'A', category: 'B', description: 'C', imageUrl: 'https://x.uz/a.jpg', newPrice: 1 };
  assert.equal(parseProduct(good).oldPrice, null);
  assert.throws(() => parseProduct({ ...good, imageUrl: 'javascript:1' }));
  assert.throws(() => parseProduct({ ...good, newPrice: 1.5 }));
  assert.throws(() => parseProduct({ ...good, name: ' ' }));
});

test('admin session is accepted until it expires or is changed', () => {
  assert.equal(isAdminPassword('test-password'), true);
  assert.equal(isAdminPassword('wrong'), false);
  assert.equal(isAdminPassword(undefined), false);
  const session = createSession(1000);
  assert.equal(isSession(session, 2000), true);
  assert.equal(isSession(session, 1000 + 31 * 86400), false);
  assert.equal(isSession(session.replace(/^\d+/, '9999999999'), 2000), false);
  assert.equal(isSession('', 2000), false);
});

test('a cashier session works until the cashier password changes and is never an admin session', () => {
  const hash = hashPassword('kassir-parol');
  assert.equal(isPassword('kassir-parol', hash), true);
  assert.equal(isPassword('boshqa-parol', hash), false);
  assert.equal(isPassword('', ''), false);
  const session = createCashierSession(hash, 1000);
  assert.equal(isCashierSession(session, hash, 2000), true);
  assert.equal(isCashierSession(session, hashPassword('kassir-parol'), 2000), false);
  assert.equal(isCashierSession(session, '', 2000), false);
  assert.equal(isCashierSession(createSession(1000), hash, 2000), false);
  assert.equal(isSession(session, 2000), false);
  assert.equal(isSession(session.replace('cashier.', ''), 2000), false);
});

test('only the admin passes adminOnly', () => {
  const run = (role) => {
    let result;
    const res = { status: (code) => ({ json: () => { result = code; } }) };
    adminOnly({ role }, res, () => { result = 'ok'; });
    return result;
  };
  assert.equal(run('admin'), 'ok');
  assert.equal(run('cashier'), 403);
  assert.equal(run(undefined), 403);
});
