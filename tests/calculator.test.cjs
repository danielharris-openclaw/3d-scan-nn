const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

const vm = require('node:vm');
const pages = ['index.html', 'privacy.html', 'video/index.html',
  'uslugi/obmery-pomeshcheniy/index.html', 'uslugi/skanirovanie-fasadov/index.html',
  'uslugi/video-po-oblaku-tochek/index.html'].map(file => readFileSync(join(__dirname, '..', file), 'utf8'));
const [home,, gallery, room, facade, partner] = pages;

test('no public calculation interface, transfer, field or goal remains', () => {
  for (const page of pages) {
    assert.doesNotMatch(page, /калькулятор|Указать параметры объекта|Рассчитать онлайн|Перейти к заявке на расчёт|lfQuote|calc-|#calc|quote-request|requestSummary|sendQuoteBtn|validateQuote|['"]calc['"]|LOD\d/i);
  }
});

test('starting prices match each service and video orders default to the existing cloud', () => {
  for (const page of [home, gallery, partner]) assert.match(page, /data-price="video">от 5 000 ₽/);
  for (const page of [home, room]) assert.match(page, /data-price="scan">(?:от )?20 000 ₽/);
  for (const page of [home, facade]) assert.match(page, /data-price="facade">(?:от )?25 000 ₽/);
  assert.doesNotMatch(partner, /20 000/);
  assert.match(home, /data-order="video">Хочу такой ролик/);
  assert.equal(home.match(/data-order="industry">Обсудить промышленный объект/g).length, 2);
  assert.equal(home.match(/>Ролик по облаку точек</g).length, 2);
  assert.match(home, /id="price"[\s\S]*?Узнать стоимость[\s\S]*?tel:\+79036060054/);
});

test('legacy links resolve before analytics and only campaign tags follow internal links', () => {
  const script = readFileSync(join(__dirname, '..', 'assets/navigation.js'), 'utf8');
  for (const hash of ['#calc', '#calculator', '#price']) {
    const location = new URL('https://example.org/?utm_campaign=test&area=22&price=999' + hash);
    const link = new URL('/?service=video#leadform', location);
    link.getAttribute = () => link.href;
    const context = {
      URL, URLSearchParams, location, window: { addEventListener() {} },
      history: { replaceState(_, title, url) { location.href = url; } },
      document: { addEventListener(_, ready) { ready(); }, querySelectorAll() { return [link]; } }
    };
    vm.runInNewContext(script, context);
    assert.equal(location.href, 'https://example.org/?utm_campaign=test#price');
    assert.equal(link.href, 'https://example.org/?service=video&utm_campaign=test#leadform');
  }
  for (const page of pages) {
    assert.match(page, /src="\/assets\/navigation.js"/);
    if (page.includes('mc.yandex.ru')) assert.ok(page.indexOf('navigation.js') < page.indexOf('mc.yandex.ru'));
  }
});
