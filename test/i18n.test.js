import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const filesIn = (folder) =>
  readdirSync(folder, { recursive: true }).filter((f) => /\.jsx?$/.test(f)).map((f) => `${folder}/${f}`);

/** Every text passed to t(), say() or BadRequest in these files. */
function textsIn(files, call) {
  const quoted = `'((?:[^'\\\\]|\\\\.)*)'|"((?:[^"\\\\]|\\\\.)*)"`;
  return files.flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(new RegExp(`${call}(?:${quoted})`, 'g'))]
      .map((m) => (m[1] ?? m[2]).replace(/\\n/g, '\n').replace(/\\(.)/g, '$1')));
}

test('every text in the app is translated', async () => {
  globalThis.document = { documentElement: {} };
  const { setLanguage, t } = await import('../miniapp/src/i18n.js');
  const texts = textsIn(filesIn('miniapp/src'), '\\bt\\(\\s*');
  assert.ok(texts.length > 80, String(texts.length));
  setLanguage('ru');
  for (const text of texts) assert.match(t(text), /[а-яё]/i, text);
  setLanguage('en');
  for (const text of texts) assert.ok(text === 'Ramen' || t(text) !== text, text);
  setLanguage('uz');
  assert.equal(t('Tayyor, {sum}', { sum: 5 }), 'Tayyor, 5');
});

test('everything the server tells a customer is translated', async () => {
  const { sizeIn, t } = await import('../src/utils/i18n.js');
  const files = ['bot', 'cart', 'chat', 'delivery', 'payment', 'receipt'].map((name) => `src/controllers/${name}Controller.js`);
  const texts = [
    ...textsIn(files, '\\bt\\([^,\'"]+,\\s*'), ...textsIn(files, '\\bsay\\(\\s*'),
    ...textsIn(['src/controllers/cartController.js', 'src/controllers/paymentController.js', 'src/controllers/receiptController.js'], 'BadRequest\\('),
    ...textsIn(['src/controllers/paymentController.js'], '\\breturn '),
  ].filter((text) => text !== "Noto'g'ri til.");
  assert.ok(texts.length > 45, String(texts.length));
  for (const text of texts) {
    assert.match(t('ru', text), /[а-яё]/i, text);
    assert.notEqual(t('en', text), text);
  }
  assert.equal(t(undefined, 'Jami'), 'Jami');
  assert.equal(sizeIn('ru', '38 sm'), '38 см');
  assert.equal(sizeIn('en', '8 dona'), '8 pcs');
});

test('every menu picture has a small copy', () => {
  assert.deepEqual(readdirSync('public/images/small').sort(), readdirSync('public/images/menu').sort());
});
