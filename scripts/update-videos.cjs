// Update only marked sections. GitHub Pages serves the resulting HTML directly.
const fs = require('node:fs');
const path = require('node:path');
const catalog = require('../assets/video/catalog.json');
const root = path.resolve(__dirname, '..');
const origin = 'https://3d-scan-nn.ru';
const ids = new Set();
for (const v of catalog) {
  if (!v.id || !/^[a-z0-9-]+$/.test(v.id) || ids.has(v.id) || !v.title || !v.description || !v.object || !v.type ||
      !Number.isFinite(v.seconds) || v.seconds < 1 || (v.uploadDate && !/^\d{4}-\d{2}-\d{2}$/.test(v.uploadDate))) {
    throw Error('Проверьте запись в каталоге: ' + v.id);
  }
  ids.add(v.id);
  for (const ext of ['mp4', 'webp']) fs.accessSync(path.join(root, 'assets/video', v.id + '.' + ext));
}

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const pad = n => String(n).padStart(2, '0');
const location = v => escape([v.type, v.city].filter(Boolean).join(' · '));
const heroes = catalog.filter(v => v.hero === true);
if (heroes.length !== 1) throw Error('Выберите одно видео для первого экрана.');
const [primary] = heroes;
const featured = catalog.filter(v => v.featured === true && v !== primary);
if (!featured.length) throw Error('Выберите хотя бы одно видео для главной.');

function player(v, eager) {
  const base = '/assets/video/' + v.id;
  const title = escape(v.title);
  const seconds = Math.round(v.seconds);
  const duration = pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60);
  return `<div class="project-player film" data-video="${v.id}">
    <video controls playsinline preload="none" src="${base}.mp4" aria-label="${title}"></video>
    <button type="button" hidden aria-label="Смотреть видео «${title}», ${duration}">
      <img src="${base}.webp" width="1280" height="720" ${eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'} alt="">
      <span class="film-time">${duration}</span>
    </button>
  </div>`;
}

function hero(v, home) {
  return `<figure class="film-hero"${home ? ' id="' + v.id + '"' : ''}>
  ${player(v, true)}
  <figcaption><div><strong>${escape(v.type + ' ' + v.object)}</strong>${v.city ? '<small>' + escape(v.city) + '</small>' : ''}</div>
    ${home ? `<a class="start-rate desktop-video" href="?service=video#leadform" data-order="video">3D-ролик по готовому облаку точек&nbsp;— <strong data-price="video">от ${rubles("video")}</strong></a>
    <div class="film-actions">
      <a href="?service=video#leadform" data-order="video">Хочу такой ролик <span aria-hidden="true">→</span></a>
      <a href="/video/" data-goal="video_gallery">Другие 3D-ролики</a>
    </div>` : '<a href="/video/" data-goal="video_gallery">Посмотреть примеры <span aria-hidden="true">↗</span></a>'}
  </figcaption>
</figure>`;
}

function cards(videos, heading, gallery) {
  return videos.map((v, i) => `<article class="film-card" id="${v.id}">
  ${player(v, gallery && i === 0)}
  <div class="film-info">
    <div class="film-meta">${pad(i + 1)} / ${location(v)}</div>
    <${heading}>${escape(v.title)}</${heading}>
    <p>${escape(v.description)}</p>
  </div>
</article>`).join('\n');
}

const schema = catalog.filter(v => v.uploadDate).map(v => ({
  '@type': 'VideoObject', '@id': origin + '/video/#' + v.id, name: v.title, description: v.description,
  thumbnailUrl: origin + '/assets/video/' + v.id + '.webp',
  contentUrl: origin + '/assets/video/' + v.id + '.mp4',
  uploadDate: v.uploadDate, duration: 'PT' + v.seconds + 'S'
}));
const data = JSON.stringify({'@context': 'https://schema.org', '@graph': schema}).replaceAll('<', '\\u003c');
// Keep the static prices available without JavaScript on every landing page.
const prices = {scan: 20000, video: 5000, facade: 25000};
const rubles = key => prices[key].toLocaleString('ru-RU').replaceAll('\u00a0', ' ') + ' ₽';
const pages = {
  'uslugi/obmery-pomeshcheniy/index.html': {},
  'uslugi/skanirovanie-fasadov/index.html': {},
  'index.html': {hero: hero(primary, true), selection: cards(featured, 'h3', false)},
  'video/index.html': {schema: schema.length ? `<script type="application/ld+json">${data}</script>` : '', gallery: cards(catalog, 'h2', true)},
  'uslugi/video-po-oblaku-tochek/index.html': {hero: hero(primary, false)}
};
for (const [file, blocks] of Object.entries(pages)) {
  const dest = path.join(root, file);
  const before = fs.readFileSync(dest, 'utf8');
  const nl = before.includes('\r\n') ? '\r\n' : '\n';
  let html = before;
  for (const [name, content] of Object.entries(blocks)) {
    const start = '<!-- video:' + name + ' -->';
    const end = '<!-- /video:' + name + ' -->';
    const i = html.indexOf(start), j = html.indexOf(end);
    if (i < 0 || j < i) throw Error('Нет блока ' + name + ' в ' + file);
    html = html.slice(0, i + start.length) + nl + content.replaceAll('\n', nl) + nl + html.slice(j);
  }
  html = html.replace(/(data-price="(\w+)">)(от )?[\d ]+ ₽/g,
    (_, tag, key, from) => tag + (from || '') + rubles(key));
  const minimum = file.includes('skanirovanie-fasadov') ? 'facade' : 'scan';
  html = html.replace(/(Минимальный заказ — (?:от )?)[\d ]+ ₽/g, (_, label) => label + rubles(minimum));
  if (html !== before) {
    if (process.argv.includes('--check')) throw Error('Обновите видео и цены в ' + file);
    fs.writeFileSync(dest, html);
    console.log(file);
  }
}
