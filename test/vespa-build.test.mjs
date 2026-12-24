// Integrity of the generated Vespa Pride 3D page (docs/vespa/, built from vespa-src/ by tools/build-vespa.mjs).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { gzipSync } from 'node:zlib';
import { computeSourceHash } from '../tools/vespa-source-hash.mjs';
import * as config from '../vespa-src/js/config.js';
import { renderDefaults, renderGrids } from '../vespa-src/js/ui-templates.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = new URL('../docs/vespa/', import.meta.url);
const read = (path) => readFileSync(new URL(path, OUT), 'utf8');
const html = read('index.html');
const sw = read('sw.js');
const build = JSON.parse(read('build.json'));
const bundle = read(build.bundle);
const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];

const OPTION_LISTS = {
  model: config.MODELS, livery: config.LIVERIES, graphic: config.GRAPHICS, finish: config.FINISHES, saddle: config.SADDLES,
  caliper: config.CALIPERS, disc: config.DISCS, shock: config.SHOCKS, exhaust: config.EXHAUSTS,
  rim: config.RIMS, tire: config.TIRES, mirror: config.MIRRORS, trim: config.TRIMS, grip: config.GRIPS,
  windshield: config.WINDSHIELDS, rack: config.RACKS, sticker: config.STICKERS,
  underglow: config.UNDERGLOWS, showroom: config.SHOWROOMS
};
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const optionButtons = [...html.matchAll(/<button type="button" class="([^"]*)" data-set="([^"]+)" data-val="([^"]*)"[^>]*>/g)]
  .map(([, className, key, value]) => ({ key, value: unescape(value), active: className.split(' ').includes('active') }));

test('docs/vespa is built from the current vespa-src (run `npm run build:vespa` after editing the sources)', () => {
  assert.equal(build.sourceHash, computeSourceHash(ROOT));
});

test('the page loads exactly one classic, content-hashed script and nothing from the old module layout', () => {
  const scripts = [...html.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
  assert.equal(scripts.length, 1);
  assert.match(scripts[0], new RegExp(`^<script defer src="\\./${build.bundle.replace('.', '\\.')}" onerror=`));
  assert.doesNotMatch(html, /type="module"|importmap|vendor\/three|\.\/js\/|styles\/app\.css/);
  assert.match(html, new RegExp(`<link rel="preload" href="\\./${build.bundle.replace('.', '\\.')}" as="script" />`));

  const [, hash] = build.bundle.match(/^assets\/app\.([0-9a-f]{10})\.js$/);
  assert.equal(createHash('sha256').update(bundle).digest('hex').slice(0, 10), hash);
  assert.doesNotThrow(() => new vm.Script(bundle), 'the bundle must parse as a classic script (file:// and old WebViews cannot load modules)');
  assert.match(bundle.slice(0, 200), /three\.js r\d+ .*MIT License/);
  assert.ok(existsSync(new URL('assets/three.LICENSE.txt', OUT)));
});

test('no template placeholder survives the build', () => {
  assert.doesNotMatch(html, /\{\{[\w:]+\}\}/);
  assert.doesNotMatch(sw, /__[A-Z_]+__/);
});

test('page, service worker and build.json agree on the build id', () => {
  assert.match(build.buildId, /^[0-9a-f]{12}$/);
  assert.ok(html.includes(`<html lang="zh-Hant" data-build="${build.buildId}">`));
  assert.ok(sw.includes(`const BUILD_ID = "${build.buildId}";`));
});

test('the precache list is exactly the app shell and every listed file exists', () => {
  assert.deepEqual(build.precache, ['./index.html', './manifest.webmanifest', './icons/icon.svg', `./${build.bundle}`]);
  for (const file of build.precache) {
    assert.ok(existsSync(new URL(file, OUT)), file);
    assert.ok(sw.includes(JSON.stringify(file)), `sw.js must precache ${file}`);
  }
  // big PNG icons are fetched on demand, not on every install
  assert.doesNotMatch(sw.match(/PRECACHE_FRESH = (.*);/)[1] + sw.match(/PRECACHE_HASHED = (.*);/)[1], /\.png/);
});

test('every local file the page or the manifest points at exists', () => {
  const refs = [...html.matchAll(/(?:href|src)="(\.\/[^"#?]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length >= 5);
  for (const ref of refs) assert.ok(existsSync(new URL(ref, OUT)), ref);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  const icons = [...manifest.icons, ...manifest.shortcuts.flatMap((s) => s.icons)];
  for (const icon of icons) assert.ok(existsSync(new URL(icon.src, OUT)), icon.src);
});

test('option grids are prerendered from config.js: every option once, nothing extra', () => {
  for (const [id, markup] of Object.entries(renderGrids())) {
    assert.ok(markup.length > 0, id);
    assert.ok(html.includes(`>${markup}</div>`), `#${id} is not the current prerender`);
  }
  const expected = Object.entries(OPTION_LISTS).flatMap(([key, list]) => list.map((item) => `${key}=${item.id}`));
  assert.deepEqual(optionButtons.map((b) => `${b.key}=${b.value}`).sort(), expected.sort());
  assert.equal([...html.matchAll(/data-cam="/g)].length, config.CAMERAS.length);
});

test('the prerendered selection and texts are the default build', () => {
  const active = Object.fromEntries(optionButtons.filter((b) => b.active).map((b) => [b.key, b.value]));
  assert.equal(optionButtons.filter((b) => b.active).length, Object.keys(OPTION_LISTS).length);
  for (const key of Object.keys(OPTION_LISTS)) assert.equal(active[key], String(config.DEFAULT_STATE[key]), key);

  const total = config.formatNTD(config.calcBudget(config.DEFAULT_STATE).total);
  assert.equal(renderDefaults().total, total);
  assert.ok(html.includes(`<strong id="topPriceTag">${total}</strong>`));
  assert.ok(html.includes(`<strong id="totalPriceOut">${total}</strong>`));
  assert.ok(html.includes(`value="${config.DEFAULT_STATE.plate}"`));
  assert.ok(html.includes(`<p id="creditText" class="credit-footer">${config.CREATOR_CREDIT}</p>`));
});

test('share links survive a round trip through the URL codec', () => {
  for (const state of [config.DEFAULT_STATE, config.STOCK_STATE, ...config.CURATED_PRESETS.map((p) => p.state)]) {
    assert.deepEqual(config.decodeStateFromHash(config.encodeStateToHash(state)), config.sanitizeState(state));
  }
});

test('links from the first version (#b=...) still open, with the gradient paint they were made with', () => {
  const old = '#b=' + encodeURIComponent('m=gts&l=mint&f=matte&sa=#1a1d24&c=brembo_gold&d=drilled&sh=ti&e=polini&r=silver&t=neon&mi=hex_ti&tr=gold&g=purple&w=tall&rk=case&st=PROUD&cb=0&hl=1&ug=off&sr=sunset&p=OLD-1');
  const s = config.decodeStateFromHash(old);
  assert.equal(s.model, 'gts');
  assert.equal(s.livery, 'mint');
  assert.equal(s.graphic, 'fade');
  assert.equal(s.crashbar, false);
  assert.equal(s.plate, 'OLD-1');
});

test('the share code is short enough for a small QR code, and damaged codes are ignored', () => {
  const code = config.encodeStateToHash({ ...config.DEFAULT_STATE, plate: 'ABCDE-1234' });
  assert.ok(code.length <= 40, code);
  for (const bad of ['', '#', '#c=2', '#c=2zz.X', '#c=1000.X', '#b=%', '#other']) {
    const s = config.decodeStateFromHash(bad);
    assert.ok(s === null || config.MODELS.some((m) => m.id === s.model), bad);
  }
});

test('every part that can be tapped leads to a section and a camera that exist', () => {
  const cams = new Set(config.CAMERAS.map((c) => c.id));
  for (const [id, part] of Object.entries(config.PARTS)) {
    const pane = html.match(new RegExp(`id="pane-${part.tab}"[\\s\\S]*?</section>`));
    assert.ok(pane && pane[0].includes(`data-sec="${part.sec}"`), `${id}: ${part.tab}/${part.sec}`);
    assert.ok(part.view || cams.has(part.cam), `${id}: camera`);
    if (part.list) assert.ok(Array.isArray(config[part.list]), `${id}: ${part.list}`);
  }
  for (const [key, goal] of Object.entries(config.FOCUS)) {
    assert.ok(goal.startsWith('part:') ? config.PARTS[goal.slice(5)] : cams.has(goal), `${key}: ${goal}`);
  }
});

test('stylesheet keeps the GPU-friendly sheet and dock rules', () => {
  const sheetRule = css.match(/(?<=\})\.console-sheet\{[^}]*\}/)[0];
  assert.doesNotMatch(sheetRule, /backdrop-filter/, 'the sheet must not blur the 3D canvas behind it');
  assert.match(sheetRule, /height:45vh;height:var\(--sheet-h\)/);
  const dockRule = css.match(/(?<=\})\.quick-dock\{[^}]*\}/)[0];
  assert.match(dockRule, /transform:translate3d\(0,calc\(-1 \* var\(--sheet-h\)\),0\)/);
  assert.doesNotMatch(dockRule, /transition:[^;}]*bottom/);
  assert.match(css, /height:100vh;height:100dvh/, 'dvh needs its vh fallback for older WebViews');
  assert.doesNotMatch(css, /<\/style/i);
  assert.doesNotMatch(css, /__FONT_DISPLAY__/, 'the display face must be inlined');
  assert.match(css, /src:url\("?data:font\/woff2;base64,/);
  assert.ok(existsSync(new URL('assets/Shrikhand-OFL.txt', OUT)), 'the font licence ships with the font');
});

test('transfer size stays inside the budget', () => {
  const gz = (text) => gzipSync(text, { level: 9 }).length;
  const bundleGz = gz(bundle);
  const htmlGz = gz(html);
  assert.ok(bundleGz < 232 * 1024, `script is ${bundleGz} bytes gzipped`);
  assert.ok(htmlGz < 25 * 1024, `page is ${htmlGz} bytes gzipped`);
  assert.equal(build.sizes[build.bundle].gzip, bundleGz);
});
