#!/usr/bin/env node
// Build Vespa Pride 3D: vespa-src/ (sources) -> docs/vespa/ (what GitHub Pages serves).
//
//   node tools/build-vespa.mjs            production build into docs/vespa/
//   node tools/build-vespa.mjs --dev      readable bundle with source map into verify-out/vespa-dev/
//   node tools/build-vespa.mjs --out DIR  write somewhere else
//   node tools/build-vespa.mjs --check    only report whether docs/vespa/ matches the sources
//
// What it does:
//   - bundles js/app.js + three.js into one minified classic script (tree-shaken, content-hashed name),
//     so the page needs 1 script request instead of an 11-module import chain and also runs from file://
//   - minifies the stylesheet and inlines it
//   - prerenders the option grids and default texts from js/config.js into index.html
//   - writes sw.js with a per-build cache name and precache list
// The output is deterministic: the same sources and esbuild version give byte-identical files.
// Needs esbuild 0.25.x: $ESBUILD_BIN, tools/bin/esbuild, node_modules, PATH, a copy npx already
// downloaded, or `npx --yes esbuild@0.25` (same convention as engine/tools/build.py).
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { computeSourceHash } from './vespa-source-hash.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'vespa-src');
const TARGET = 'chrome90,firefox90,safari15';
const ESBUILD_SERIES = '0.25.';
// Files this script owns inside the output folder; nothing else is ever deleted.
const GENERATED = ['index.html', 'sw.js', 'manifest.webmanifest', 'build.json', 'assets', 'icons'];

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const option = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
const dev = flag('--dev');
const outDir = resolve(ROOT, option('--out') || (dev ? 'verify-out/vespa-dev' : 'docs/vespa'));

const sha = (data, length) => createHash('sha256').update(data).digest('hex').slice(0, length);
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

function readBuildInfo(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, 'build.json'), 'utf8'));
  } catch {
    return null;
  }
}

if (flag('--check')) {
  const info = readBuildInfo(outDir);
  const expected = computeSourceHash(ROOT);
  if (info && info.sourceHash === expected) {
    console.log(`up to date: ${relative(ROOT, outDir)} (build ${info.buildId})`);
    process.exit(0);
  }
  console.error(`stale: ${relative(ROOT, outDir)} does not match vespa-src/. Run: npm run build:vespa`);
  process.exit(1);
}

// ---------------------------------------------------------------------------------------------
// esbuild
function esbuildCandidates() {
  const list = [];
  if (process.env.ESBUILD_BIN) list.push([process.env.ESBUILD_BIN]);
  list.push([join(ROOT, 'tools', 'bin', 'esbuild')]);
  list.push([join(ROOT, 'node_modules', '.bin', 'esbuild')]);
  list.push(['esbuild']);
  const npxCache = join(homedir(), '.npm', '_npx');
  if (existsSync(npxCache)) {
    for (const entry of readdirSync(npxCache).sort()) {
      list.push([join(npxCache, entry, 'node_modules', '.bin', 'esbuild')]);
    }
  }
  list.push(['npx', '--yes', 'esbuild@0.25']);
  return list;
}

function findEsbuild() {
  const seen = [];
  for (const command of esbuildCandidates()) {
    const [bin, ...prefix] = command;
    if (bin.includes('/') && !existsSync(bin)) continue;
    const probe = spawnSync(bin, [...prefix, '--version'], { encoding: 'utf8' });
    const version = probe.status === 0 ? probe.stdout.trim() : '';
    if (version.startsWith(ESBUILD_SERIES)) return { command, version };
    if (version) seen.push(`${command.join(' ')} is ${version}`);
  }
  const detail = seen.length ? ` (found: ${seen.join('; ')})` : '';
  throw new Error(`esbuild ${ESBUILD_SERIES}x not found${detail}. Set ESBUILD_BIN or run: npx --yes esbuild@0.25 --version`);
}

function runEsbuild(esbuild, args) {
  const [bin, ...prefix] = esbuild.command;
  return execFileSync(bin, [...prefix, ...args, '--log-level=warning'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'inherit']
  });
}

// ---------------------------------------------------------------------------------------------
const esbuild = findEsbuild();
const work = mkdtempSync(join(tmpdir(), 'vespa-build-'));
try {
  // 1. JavaScript: one classic script. `three` resolves to the vendored r181 build.
  const bundleTmp = join(work, 'app.js');
  runEsbuild(esbuild, [
    'vespa-src/js/app.js',
    '--bundle',
    '--format=iife',
    `--target=${TARGET}`,
    '--charset=utf8',
    '--alias:three=./vespa-src/vendor/three/three.module.js',
    '--legal-comments=none',
    ...(dev ? ['--sourcemap=inline'] : ['--minify']),
    `--outfile=${bundleTmp}`
  ]);
  const threeRevision = (readFileSync(join(SRC, 'vendor/three/three.core.js'), 'utf8').match(/REVISION = '(\d+)'/) || [])[1] || '?';
  const banner = `/*! Vespa Pride 3D | bundles three.js r${threeRevision} (c) 2010-2025 three.js authors, fflate (c) Arjun Barrett, qrcode-generator (c) Kazuhiko Arase, MIT License: see three.LICENSE.txt next to this file */\n`;
  const bundle = banner + readFileSync(bundleTmp, 'utf8');
  const bundleName = `app.${sha(bundle, 10)}.js`;

  // 2. CSS: minified and inlined (one request less, no render-blocking round trip).
  let css = runEsbuild(esbuild, [
    'vespa-src/styles/app.css',
    `--target=${TARGET}`,
    ...(dev ? [] : ['--minify'])
  ]).trim();
  if (/<\/style/i.test(css)) throw new Error('stylesheet contains </style');
  // The display face is a small Latin subset, inlined so titles and canvas textures never wait for it.
  const font = readFileSync(join(SRC, 'fonts/shrikhand-subset.woff2')).toString('base64');
  if (!css.includes('__FONT_DISPLAY__')) throw new Error('stylesheet has no __FONT_DISPLAY__ placeholder');
  css = css.replace('__FONT_DISPLAY__', `data:font/woff2;base64,${font}`);

  // 3. HTML: fill the template. Option grids and default texts come from the same config.js the app uses.
  const templates = await import(pathToFileURL(join(SRC, 'js/ui-templates.js')).href);
  const grids = templates.renderGrids();
  const texts = templates.renderDefaults();
  const template = readFileSync(join(SRC, 'index.html'), 'utf8');
  const swTemplate = readFileSync(join(SRC, 'sw.js'), 'utf8');
  const manifest = readFileSync(join(SRC, 'manifest.webmanifest'));
  const icons = readdirSync(join(SRC, 'icons')).filter((name) => !name.startsWith('.')).sort();

  const scriptUrl = `./assets/${bundleName}`;
  const onScriptError = "document.body.classList.add('stage-failed');document.getElementById('stageLoaderText').textContent='程式載入失敗，請重新整理頁面'";
  const fill = (buildId) => {
    const values = {
      notice: 'Generated from vespa-src/ by tools/build-vespa.mjs. Do not edit: change the sources and run `npm run build:vespa`.',
      buildId,
      headAssets: `<link rel="preload" href="${scriptUrl}" as="script" />\n  <style>${css}</style>`,
      appScript: `<script defer src="${scriptUrl}" onerror="${onScriptError}"></script>`
    };
    const used = new Set();
    const html = template.replace(/\{\{([\w:]+)\}\}/g, (match, key) => {
      const [kind, name] = key.includes(':') ? key.split(':') : ['value', key];
      const table = kind === 'grid' ? grids : kind === 'text' ? texts : values;
      if (!(name in table)) throw new Error(`index.html: unknown placeholder ${match}`);
      used.add(`${kind}:${name}`);
      return table[name];
    });
    for (const name of Object.keys(grids)) {
      if (!used.has(`grid:${name}`)) throw new Error(`index.html has no {{grid:${name}}} placeholder`);
    }
    return html;
  };

  // The build id covers every byte the service worker precaches or the page depends on.
  const buildHash = createHash('sha256');
  for (const part of [bundle, fill(''), swTemplate, manifest, ...icons.map((name) => readFileSync(join(SRC, 'icons', name)))]) {
    buildHash.update(part);
    buildHash.update('\0');
  }
  const buildId = dev ? 'dev' : buildHash.digest('hex').slice(0, 12);
  const html = fill(buildId);

  // 4. Service worker
  const precacheFresh = ['./index.html', './manifest.webmanifest', './icons/icon.svg'];
  const precacheHashed = [scriptUrl];
  const sw = swTemplate
    .replace("'__BUILD_ID__'", JSON.stringify(buildId))
    .replace('__PRECACHE_FRESH__', JSON.stringify(precacheFresh))
    .replace('__PRECACHE_HASHED__', JSON.stringify(precacheHashed));
  if (/__[A-Z_]+__/.test(sw)) throw new Error('sw.js still contains a placeholder');

  // 5. Write the output folder
  for (const name of GENERATED) rmSync(join(outDir, name), { recursive: true, force: true });
  mkdirSync(join(outDir, 'assets'), { recursive: true });
  mkdirSync(join(outDir, 'icons'), { recursive: true });
  writeFileSync(join(outDir, 'assets', bundleName), bundle);
  writeFileSync(join(outDir, 'assets', 'three.LICENSE.txt'), `${readFileSync(join(SRC, 'vendor/three/LICENSE'), 'utf8').trimEnd()}\n\n${readFileSync(join(SRC, 'vendor/NOTICE.txt'), 'utf8')}`);
  copyFileSync(join(SRC, 'fonts/Shrikhand-OFL.txt'), join(outDir, 'assets', 'Shrikhand-OFL.txt'));
  writeFileSync(join(outDir, 'index.html'), html);
  writeFileSync(join(outDir, 'sw.js'), sw);
  writeFileSync(join(outDir, 'manifest.webmanifest'), manifest);
  for (const name of icons) copyFileSync(join(SRC, 'icons', name), join(outDir, 'icons', name));

  const gz = (data) => gzipSync(data, { level: 9 }).length;
  const sizes = {
    'index.html': { bytes: Buffer.byteLength(html), gzip: gz(html) },
    [`assets/${bundleName}`]: { bytes: Buffer.byteLength(bundle), gzip: gz(bundle) },
    'sw.js': { bytes: Buffer.byteLength(sw), gzip: gz(sw) }
  };
  const info = {
    buildId,
    sourceHash: computeSourceHash(ROOT),
    bundle: `assets/${bundleName}`,
    three: `r${threeRevision}`,
    esbuild: esbuild.version,
    precache: [...precacheFresh, ...precacheHashed],
    sizes
  };
  writeFileSync(join(outDir, 'build.json'), JSON.stringify(info, null, 2) + '\n');

  console.log(`Vespa Pride 3D ${dev ? 'dev ' : ''}build ${buildId} -> ${relative(ROOT, outDir) || '.'} (esbuild ${esbuild.version}, three ${info.three})`);
  for (const [name, size] of Object.entries(sizes)) {
    console.log(`  ${name.padEnd(28)} ${kb(size.bytes).padStart(10)}   gzip ${kb(size.gzip).padStart(9)}`);
  }
  const firstLoad = sizes['index.html'].gzip + sizes[`assets/${bundleName}`].gzip;
  console.log(`  first load (page + script)   gzip ${kb(firstLoad).padStart(9)}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
