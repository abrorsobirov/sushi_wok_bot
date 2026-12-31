import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import { parseProduct } from '../src/controllers/adminController.js';
import { readInitData } from '../src/middlewares/auth.middleware.js';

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
