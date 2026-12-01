import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import vm from 'node:vm';

const client = await readFile(new URL('../assets/atlas-metrics-v0.2.0.js', import.meta.url), 'utf8');
const site = 'cmpon-atlas';
const consents = 'cmpon.metrics.consent.' + site;
const browserConsent = 'cmpon.metrics.browser-consent.v1.' + site;
const browserKey = 'cmpon.metrics.browser.v1.' + site;
const endpoint = 'https://stats.example.test/api/collect';
const drain = () => new Promise(resolve => setImmediate(resolve));

function store() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

function launch(local = store(), protection = {}) {
  const sent = [];
  const handlers = new Map();
  const options = { site, route: 'map', routes: ['map', 'methods'], events: ['page_view', 'engagement', 'open_question'], endpoint };
  let now = Date.UTC(2026, 11, 1), tick;
  const root = {
    localStorage: local, sessionStorage: store(), navigator: protection,
    document: { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} },
    crypto: { randomUUID }, URL, AbortController,
    Date: class extends Date { static now() { return now; } },
    addEventListener: (key, cb) => handlers.set(key, cb),
    removeEventListener: key => handlers.delete(key),
    setInterval: cb => { tick = cb; return 1; }, clearInterval() {},
    fetch(url, init) { sent.push(JSON.parse(init.body)); return Promise.resolve(); }
  };
  vm.runInNewContext(client, root);
  const api = root.AtlasMetrics.init(options);
  return { api, sent, local, protection, tick: () => tick(), advance: ms => { now += ms; },
    storageEvent: args => handlers.get('storage')(args) };
}

test('existing session consent stays anonymous, including events queued before browser consent', async () => {
  const local = store(); local.setItem(consents, 'allow');
  const app = launch(local);
  app.api.event('open_question');
  app.api.consent('allow-browser');
  await drain();
  assert.equal(app.sent.length, 2);
  assert.ok(app.sent.every(e => !('visitor' in e)));
  assert.equal(app.local.getItem(browserKey), null);
  app.api.event('open_question'); await drain();
  assert.match(app.sent.at(-1).visitor, /^[0-9a-f]{8}-/);
  assert.equal(app.sent.filter(e => e.event === 'page_view').length, 1);
});

test('one project browser ID lasts up to 90 days across tabs; sessions stay independent', async () => {
  const app = launch();
  app.api.consent('allow-browser'); await drain();
  const first = app.sent[0];
  const next = launch(app.local); await drain();
  assert.equal(next.sent[0].visitor, first.visitor);
  assert.notEqual(next.sent[0].session, first.session);
  next.advance(89 * 86400000);
  next.api.event('open_question'); await drain();
  assert.equal(next.sent.at(-1).visitor, first.visitor);
  next.advance(86400000);
  next.api.event('open_question'); await drain();
  assert.notEqual(next.sent.at(-1).visitor, first.visitor);
});

test('downgrade retains anonymous sessions; denial stops all sending; DNT removes the ID', async () => {
  const app = launch();
  assert.equal(app.sent.length, 0);
  app.api.consent('allow-browser'); await drain();
  assert.ok(app.local.getItem(browserKey));
  app.api.consent('allow'); app.api.event('open_question'); await drain();
  assert.equal(app.local.getItem(browserKey), null);
  assert.ok(!('visitor' in app.sent.at(-1)));
  app.api.consent('allow-browser'); app.api.event('open_question'); await drain();
  app.protection.doNotTrack = '1';
  app.tick();
  assert.equal(app.local.getItem(browserKey), null);
  assert.notEqual(app.local.getItem(browserConsent), 'allow');
  const before = app.sent.length;
  app.api.event('open_question'); await drain(); assert.equal(app.sent.length, before);
  app.protection.doNotTrack = '0';
  app.api.consent('allow-browser'); app.api.event('open_question'); await drain();
  app.api.consent('deny'); await drain();
  const denied = app.sent.length;
  app.api.event('open_question'); app.tick(); await drain();
  assert.equal(app.sent.length, denied);
  assert.equal(app.local.getItem(browserKey), null);
});

test('separate tab denial cancels queued traffic and browser preference is never inferred', async () => {
  const app = launch();
  app.api.consent('allow-browser'); await drain();
  const before = app.sent.length;
  app.api.event('open_question');
  app.local.setItem(consents, 'deny');
  app.storageEvent({key:consents, oldValue:'allow', newValue:'deny'});
  await drain();
  assert.equal(app.sent.length, before);
  assert.equal(app.local.getItem(browserKey), null);
  app.api.consent('allow'); await drain();
  assert.ok(!('visitor' in app.sent.at(-1)));
});

test('DNT and GPC at startup clear an existing browser ID before any traffic', async () => {
  for (const protection of [{doNotTrack:'1'},{globalPrivacyControl:true}]) {
    const normal = launch();
    normal.api.consent('allow-browser'); await drain();
    const app = launch(normal.local, protection); await drain();
    assert.equal(app.sent.length, 0);
    assert.equal(app.local.getItem(browserKey), null);
  }
});
