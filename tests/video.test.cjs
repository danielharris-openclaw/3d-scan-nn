const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const catalog = require('../assets/video/catalog.json');

const read = file => readFileSync(join(__dirname, '..', file), 'utf8');
const gallery = read('video/index.html');
const service = read('uslugi/video-po-oblaku-tochek/index.html');
const schema = page => JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);

test('static video sections and metadata agree with the local catalog', () => {
  execFileSync(process.execPath, [join(__dirname, '..', 'scripts/update-videos.cjs'), '--check']);
  assert.equal(gallery.match(/<video /g).length, catalog.length);
  assert.equal(schema(service)['@type'], 'Service');
  assert.doesNotMatch(service, /20\s*000/);
  const videos = schema(gallery)['@graph'];
  for (const v of catalog.filter(v => v.uploadDate)) {
    const entry = videos.find(item => item.contentUrl.endsWith('/' + v.id + '.mp4'));
    assert.equal(entry['@type'], 'VideoObject');
    assert.equal(entry.uploadDate, v.uploadDate);
    assert.equal(entry.duration, 'PT' + v.seconds + 'S');
    assert.ok(entry.thumbnailUrl.endsWith('/' + v.id + '.webp'));
  }
});

test('the opening flight stays separate from the project cards, and the gallery includes both', () => {
  const home = read('index.html');
  const videos = html => [...html.matchAll(/data-video="([^"]+)"/g)].map(m => m[1]);
  const primary = catalog.find(v => v.hero);
  const selection = catalog.filter(v => v.featured && !v.hero).map(v => v.id);
  assert.deepEqual(videos(home), [primary.id, ...selection]);
  assert.deepEqual(videos(service), [primary.id]);
  assert.deepEqual(videos(gallery), catalog.map(v => v.id));
  assert.equal(new Set(videos(home)).size, videos(home).length);
  for (const id of ['marins', primary.id, ...selection]) {
    assert.equal(home.split('id="' + id + '"').length, 2);
  }
  const times = [...gallery.matchAll(/class="film-time">(\d{2}):(\d{2})<\/span>/g)];
  assert.deepEqual(times.map(([, m, s]) => Number(m) * 60 + Number(s)), catalog.map(v => Math.round(v.seconds)));
  assert.equal(catalog.find(v => v.id === 'dk-chkalovsk').seconds, 102.5);
  for (const page of [home, gallery]) assert.match(page, /class="film-time">01:43</);
});

test('all gallery and service links are tracked, native videos wait for interaction', () => {
  for (const page of [gallery, service, read('index.html'), read('uslugi/skanirovanie-fasadov/index.html'), read('uslugi/obmery-pomeshcheniy/index.html')]) {
    for (const [link, url] of page.matchAll(/<a [^>]*href="(\/video\/|\/uslugi\/video-po-oblaku-tochek\/)"[^>]*>/g)) {
      assert.ok(link.includes(url === '/video/' ? 'data-goal="video_gallery"' : 'data-goal="video_service"'), link);
    }
    for (const [video] of page.matchAll(/<video [^>]+>/g)) {
      assert.match(video, /preload="none"/);
      assert.match(video, /playsinline/);
      assert.match(video, /controls/);
      assert.doesNotMatch(video, /autoplay/);
    }
  }
});

test('playing, resuming, switching players and replaying count distinct views', () => {
  const calls = [];
  function player(id) {
    const events = {};
    const video = { addEventListener(name, fn) { events[name] = fn; }, pause() { this.paused = true; } };
    return { events, video, dataset: { video: id }, querySelector: tag => tag === 'video' ? video : { addEventListener() {} } };
  }
  const first = player('first'), second = player('second');
  const context = { document: { querySelectorAll: () => [first, second] }, METRIKA_ID: 'local',
    ym: (counter, type, goal, params) => calls.push([goal, params.video]) };
  context.window = context;
  vm.runInNewContext(read('assets/video/project.js'), context);
  assert.equal(calls.length, 0);
  first.events.playing();
  first.events.playing();
  second.events.playing();
  assert.equal(first.video.paused, true);
  second.events.ended();
  second.events.playing();
  assert.deepEqual(calls, [['video_start','first'], ['video_start','second'], ['video_complete','second'], ['video_start','second']]);
});
