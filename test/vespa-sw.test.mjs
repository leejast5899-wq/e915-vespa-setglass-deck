// Offline cache behaviour of the built Vespa Pride 3D service worker (docs/vespa/sw.js),
// run inside a node:vm sandbox with in-memory stand-ins for caches, fetch and the worker scope.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const ROOT = new URL('..', import.meta.url);
const SW_SOURCE = readFileSync(new URL('docs/vespa/sw.js', ROOT), 'utf8');
const BUILD = JSON.parse(readFileSync(new URL('docs/vespa/build.json', ROOT), 'utf8'));
const SCOPE = 'https://example.test/e915-vespa-setglass-deck/vespa/';
const abs = (path) => new URL(path, SCOPE).href;
const BUNDLE_URL = abs(BUILD.bundle);

class FakeResponse {
  constructor(body = '', init = {}) {
    this.body = String(body);
    this.status = init.status ?? 200;
    this.statusText = init.statusText ?? '';
    this.ok = this.status >= 200 && this.status < 300;
    this.type = init.type ?? 'basic';
    this.redirected = init.redirected ?? false;
  }
  clone() { return Object.assign(new FakeResponse(), this); }
  async text() { return this.body; }
}

function createWorker(options = {}) {
  const shellHtml = options.shellHtml ?? `<html data-build="${BUILD.buildId}"></html>`;
  const network = new Map([
    [abs('index.html'), () => new FakeResponse(shellHtml)],
    [abs('manifest.webmanifest'), () => new FakeResponse('{"manifest":1}')],
    [abs('icons/icon.svg'), () => new FakeResponse('<svg v="1"/>')],
    [BUNDLE_URL, () => new FakeResponse('/* bundle */')],
    ...(options.network ? Object.entries(options.network) : [])
  ]);
  const stores = new Map(Object.entries(options.caches || {}).map(([name, entries]) => [name, new Map(Object.entries(entries))]));
  const fetched = [];
  const listeners = {};
  const flags = { skipWaiting: 0, claim: 0 };

  class FakeRequest {
    constructor(input, init = {}) {
      this.url = new URL(typeof input === 'string' ? input : input.url, SCOPE).href;
      this.method = init.method ?? 'GET';
      this.mode = init.mode ?? 'no-cors';
      this.cache = init.cache ?? 'default';
    }
  }
  const urlOf = (input) => new URL(typeof input === 'string' ? input : input.url, SCOPE).href;
  const openCache = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      async match(input) { const hit = store.get(urlOf(input)); return hit ? hit.clone() : undefined; },
      async put(input, response) { store.set(urlOf(input), response); }
    };
  };

  const context = vm.createContext({
    URL,
    Promise,
    console,
    Request: FakeRequest,
    Response: FakeResponse,
    caches: {
      open: async (name) => openCache(name),
      keys: async () => [...stores.keys()],
      delete: async (name) => stores.delete(name)
    },
    fetch: async (input) => {
      const url = urlOf(input);
      fetched.push({ url, cache: input.cache ?? 'default' });
      if (options.offline) throw new TypeError('offline');
      const make = network.get(url);
      return make ? make() : new FakeResponse('not found', { status: 404 });
    },
    self: {
      location: { href: abs('sw.js'), origin: new URL(SCOPE).origin },
      addEventListener: (type, fn) => { listeners[type] = fn; },
      skipWaiting: async () => { flags.skipWaiting++; },
      clients: { claim: async () => { flags.claim++; } }
    }
  });
  vm.runInContext(SW_SOURCE, context);

  async function lifecycle(type) {
    const waits = [];
    listeners[type]({ waitUntil: (p) => waits.push(p) });
    await Promise.all(waits);
  }
  // Returns the response, or null when the worker leaves the request to the browser.
  async function request(path, init = {}) {
    let answer = null;
    const waits = [];
    const event = {
      request: Object.assign(new FakeRequest(path, init), init.url ? { url: init.url } : {}),
      respondWith: (p) => { answer = p; },
      waitUntil: (p) => waits.push(p)
    };
    listeners.fetch(event);
    const response = answer ? await answer : null;
    await Promise.all(waits);
    return response;
  }
  return { lifecycle, request, stores, fetched, flags, network, cacheName: `vespa-pride-3d-${BUILD.buildId}` };
}

test('install precaches the whole app shell: fresh copies for unhashed files, HTTP cache allowed for hashed ones', async () => {
  const sw = createWorker();
  await sw.lifecycle('install');
  const cached = [...sw.stores.get(sw.cacheName).keys()].sort();
  assert.deepEqual(cached, BUILD.precache.map(abs).sort());
  const mode = Object.fromEntries(sw.fetched.map((f) => [f.url, f.cache]));
  assert.equal(mode[abs('index.html')], 'reload');
  assert.equal(mode[abs('manifest.webmanifest')], 'reload');
  assert.equal(mode[BUNDLE_URL], 'default');
  assert.equal(sw.flags.skipWaiting, 1);
});

test('install is all-or-nothing: a missing file leaves no partial cache and the old worker in charge', async () => {
  const sw = createWorker({ network: { [BUNDLE_URL]: () => new FakeResponse('gone', { status: 404 }) } });
  await assert.rejects(sw.lifecycle('install'), /precache failed/);
  assert.equal(sw.stores.get(sw.cacheName)?.size ?? 0, 0);
  assert.equal(sw.flags.skipWaiting, 0);
});

test('install refuses an index.html from another build (CDN serving a mixed deploy)', async () => {
  const sw = createWorker({ shellHtml: '<html data-build="someoldbuild"></html>' });
  await assert.rejects(sw.lifecycle('install'), /different build/);
  assert.equal(sw.stores.get(sw.cacheName)?.size ?? 0, 0);
  assert.equal(sw.flags.skipWaiting, 0);
});

test('activate removes only older caches of this app and leaves other projects on the origin alone', async () => {
  const sw = createWorker({
    caches: {
      'vespa-pride-3d-v1': { [abs('js/app.js')]: new FakeResponse('old') },
      'vespa-pride-3d-0123456789ab': {},
      'cinematic-deck-cache': { 'https://example.test/x': new FakeResponse('other project') }
    }
  });
  await sw.lifecycle('install');
  await sw.lifecycle('activate');
  assert.deepEqual([...sw.stores.keys()].sort(), ['cinematic-deck-cache', sw.cacheName].sort());
  assert.equal(sw.flags.claim, 1);
});

test('the page opens from the precache without touching the network, whatever the query string', async () => {
  const sw = createWorker();
  await sw.lifecycle('install');
  sw.fetched.length = 0;
  for (const path of ['', 'index.html', '?action=random', 'index.html?action=garage']) {
    const res = await sw.request(path, { mode: 'navigate' });
    assert.match(await res.text(), new RegExp(`data-build="${BUILD.buildId}"`), path);
  }
  assert.deepEqual(sw.fetched, []);
});

test('fully offline after install: page and script still load', async () => {
  const sw = createWorker();
  await sw.lifecycle('install');
  const offline = createWorker({ offline: true, caches: Object.fromEntries([...sw.stores].map(([k, v]) => [k, Object.fromEntries(v)])) });
  assert.equal((await offline.request('', { mode: 'navigate' })).status, 200);
  assert.equal(await (await offline.request(BUILD.bundle)).text(), '/* bundle */');
  assert.equal((await offline.request('icons/icon.svg')).status, 200);
  assert.equal((await offline.request('icons/icon-512.png')).status, 503);
});

test('hashed assets are cache-first; an uncached one is fetched once and kept', async () => {
  const sw = createWorker({ network: { [abs('assets/app.feedface00.js')]: () => new FakeResponse('next build') } });
  await sw.lifecycle('install');
  sw.fetched.length = 0;
  await sw.request(BUILD.bundle);
  assert.deepEqual(sw.fetched, []);
  assert.equal(await (await sw.request('assets/app.feedface00.js')).text(), 'next build');
  assert.equal(await (await sw.request('assets/app.feedface00.js')).text(), 'next build');
  assert.equal(sw.fetched.length, 1);
});

test('icons and manifest are served from cache and refreshed in the background', async () => {
  const sw = createWorker();
  await sw.lifecycle('install');
  sw.network.set(abs('icons/icon.svg'), () => new FakeResponse('<svg v="2"/>'));
  assert.equal(await (await sw.request('icons/icon.svg')).text(), '<svg v="1"/>');
  assert.equal(await (await sw.request('icons/icon.svg')).text(), '<svg v="2"/>');
});

test('error and opaque responses are never stored', async () => {
  const sw = createWorker({
    network: {
      [abs('icons/missing.png')]: () => new FakeResponse('nope', { status: 404 }),
      [abs('icons/moved.png')]: () => new FakeResponse('moved', { redirected: true })
    }
  });
  await sw.lifecycle('install');
  assert.equal((await sw.request('icons/missing.png')).status, 404);
  await sw.request('icons/moved.png');
  const cached = [...sw.stores.get(sw.cacheName).keys()];
  assert.ok(!cached.includes(abs('icons/missing.png')));
  assert.ok(!cached.includes(abs('icons/moved.png')));
});

test('requests that are none of its business go straight to the browser', async () => {
  const sw = createWorker();
  await sw.lifecycle('install');
  assert.equal(await sw.request('index.html', { method: 'POST' }), null);
  assert.equal(await sw.request('sw.js'), null);
  assert.equal(await sw.request('x', { url: 'https://example.test/e915-vespa-setglass-deck/index.html' }), null);
  assert.equal(await sw.request('x', { url: 'https://cdn.example.org/lib.js' }), null);
});
