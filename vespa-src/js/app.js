// Page controller for Vespa Pride 3D.
import {
  CURATED_PRESETS, FOCUS, LIVERIES, MODELS, PARTS, STOCK_STATE,
  buildRandomState, calcBudget, decodeStateFromHash, encodeStateToHash, findById, formatNTD, sanitizePlate
} from './config.js';
import { buildUsdz, supportsQuickLook } from './ar.js';
import {
  haptic, isMuted, playChime, playRev, playTick, setEngine, setMuted, startEngine, stopEngine, unlockAudio
} from './audio.js';
import { createCallouts, createRideHud, formatDistance } from './hud.js';
import { ICON_SOUND_OFF, ICON_SOUND_ON, ICON_TRASH } from './icons.js';
import { chipBackground, escapeHtml, renderBudgetBreakdown } from './markup.js';
import { downloadPoster, generatePoster, sharePoster } from './poster.js';
import { qrSvg } from './qr.js';
import { createBottomSheet } from './sheet.js';
import {
  addToGarage, loadCurrentState, loadGarage, loadPrefs, removeFromGarage, saveCurrentState, savePrefs
} from './storage.js';
import { applyTheme } from './theme.js';
import { createVespaScene } from './vespa-scene.js';

const $ = (id) => document.getElementById(id);
const isIframe = (() => {
  try { return window.self !== window.top; } catch { return true; }
})();
const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// Initial state: share link, then the last build, then the default
const params = new URLSearchParams(window.location.search);
const hashState = decodeStateFromHash(window.location.hash);
const prefs = loadPrefs();
let state = hashState || loadCurrentState();
let garage = loadGarage();
let activeTab = 'model';
let activeCam = 'hero'; // a camera id, 'part:<id>', or 'free' once the user has orbited
let mode = null; // null | 'explode' | 'show' | 'ride'
let autoSpin = prefs.autoSpin;
let undoState = null;
setMuted(prefs.muted);

let saveTimer = 0;
let toastTimer = 0;
let deferredPrompt = null;
let posterBlob = null;
let posterUrl = '';
let posterTicket = 0;
let sheetPx = 0;

const canvas = $('canvas3d');
const quickDock = document.querySelector('.quick-dock');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// The option grids are prerendered into index.html at build time, so every control already exists.
const ui = {
  cams: [...document.querySelectorAll('[data-cam]')],
  tabs: [...document.querySelectorAll('.tab-btn')],
  panes: [...document.querySelectorAll('.tab-pane')],
  sets: [...document.querySelectorAll('[data-set]')],
  toggles: [...document.querySelectorAll('[data-toggle]')].map((row) => ({ row, key: row.dataset.toggle }))
};

const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };

// With onUndo the toast stays longer and offers to take the change back.
function showToast(msg, onUndo = null) {
  const el = $('toast');
  setText($('toastText'), msg);
  undoState = onUndo;
  $('toastAction').hidden = !onUndo;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), onUndo ? 5200 : 2300);
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveTimer = 0; saveCurrentState(state); }, 220);
}
// Leaving right after a change must not lose it to the save debounce.
function flushSave() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  saveTimer = 0;
  saveCurrentState(state);
}

// Stand-in used when WebGL is unavailable: options, prices and the share link keep working.
function createFallbackScene() {
  const methods = ['applyState', 'setCameraPreset', 'setBottomInset', 'setAutoSpin', 'setSuspended', 'setExploded', 'startDirector', 'stopDirector', 'startRide', 'stopRide', 'setThrottle', 'setSteer', 'triggerRev', 'resize', 'refreshFonts', 'dispose'];
  return {
    ...Object.fromEntries(methods.map((m) => [m, () => {}])),
    isFallback: true,
    getPerf: () => null,
    captureFrame(w = 960, h = 620) {
      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      const ctx = out.getContext('2d');
      ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--stage') || '#f5b8cf';
      ctx.fillRect(0, 0, w, h);
      return out;
    }
  };
}

function markStageReady() {
  document.body.classList.add('stage-ready');
  const loader = $('stageLoader');
  if (loader) setTimeout(() => loader.remove(), 450);
  if (!prefs.hintSeen && !mode) setTimeout(() => { if (!mode && !prefs.hintSeen) $('tapHint').hidden = false; }, 3200);
}
function dismissHint() {
  if (prefs.hintSeen) return;
  prefs.hintSeen = true;
  savePrefs({ hintSeen: true });
  $('tapHint').hidden = true;
}

applyTheme(state);
const callouts = createCallouts((id) => pickPart(id));
const rideHud = createRideHud();
const isAction = params.has('action');
const lastRide = { dist: 0, hearts: 0 };

const FONTS = { display: 'Shrikhand, Georgia, serif', ui: getComputedStyle(document.body).fontFamily };
let vespaScene;
try {
  vespaScene = createVespaScene(canvas, {
    initialState: state,
    reduceMotion: reduceMotion.matches,
    intro: !isAction && !params.has('still'),
    tier: params.get('tier') || undefined,
    fonts: FONTS,
    onFirstFrame: markStageReady,
    onUserInteract: () => {
      unlockAudio();
      closeCams();
      if (mode === 'show') setMode(null, { keepCamera: true });
      if (activeCam !== 'free') { activeCam = 'free'; applySpin(); syncCams(); }
    },
    onPickPart: (id) => pickPart(id),
    onLabels: (list, view) => callouts.update(list, view),
    onHeart: (n) => { rideHud.heart(n); playChime(n - 1); haptic('tap'); },
    onRideTick: (st, top) => { lastRide.dist = st.dist; lastRide.hearts = st.hearts; rideHud.update(st); setEngine(st.rpm, st.throttle, st.speed / top); }
  });
} catch (err) {
  console.error('3D stage unavailable:', err);
  vespaScene = createFallbackScene();
  document.body.classList.add('stage-failed');
  const loaderText = $('stageLoaderText');
  if (loaderText) loaderText.textContent = '這台裝置無法顯示 3D，但還是可以改配置和分享連結。';
}
// The display face is inlined, but canvases drawn before it is ready need a second pass.
if (document.fonts && !document.fonts.check('40px Shrikhand')) {
  document.fonts.load('40px Shrikhand').then(() => vespaScene.refreshFonts()).catch(() => {});
}

function applySpin() {
  vespaScene.setAutoSpin(autoSpin && !mode && (activeCam === 'hero' || activeCam === 'top'));
}
applySpin();

const sheet = createBottomSheet($('consoleSheet'), $('sheetHandle'), {
  initialDetent: 'half',
  onHeightChange: (px, how) => {
    sheetPx = px;
    if (!mode) vespaScene.setBottomInset(px, how === 'animated' && reduceMotion.matches ? 'instant' : how);
    // Scoped to the dock and hint so the rest of the page is not restyled while dragging.
    quickDock.style.setProperty('--sheet-h', `${px}px`);
    $('tapHint').style.setProperty('--sheet-h', `${px}px`);
  }
});

/* ------------------------------------------ modals ------------------------------------------ */
let returnFocus = null;
const openModals = () => document.querySelectorAll('.modal-backdrop.open');
// The stage rests while a modal covers it.
const syncModalState = () => vespaScene.setSuspended(openModals().length > 0);

function openModal(id) {
  returnFocus = document.activeElement;
  $(id).classList.add('open');
  syncModalState();
  $(id).querySelector('.modal-close').focus({ preventScroll: true });
}
function closeModal(target) {
  const el = typeof target === 'string' ? $(target) : target;
  if (!el || !el.classList.contains('open')) return;
  el.classList.remove('open');
  if (el.id === 'posterModal') releasePoster();
  syncModalState();
  if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
}
function releasePoster() {
  posterTicket++;
  if (posterUrl) URL.revokeObjectURL(posterUrl);
  posterUrl = '';
  posterBlob = null;
  $('posterPreviewWrap').textContent = '';
}

/* ------------------------------------------ sync ------------------------------------------ */
let shownMuted = null;
let shownBreakdown = null;

function syncCams() {
  // The title steps aside for close-ups.
  document.body.classList.toggle('closeup', !['hero', 'top', 'free'].includes(activeCam));
  for (const btn of ui.cams) btn.classList.toggle('active', btn.dataset.cam === activeCam);
}

function syncUI() {
  const model = findById(MODELS, state.model);
  const { total, items } = calcBudget(state);
  applyTheme(state);
  callouts.setState(state);

  setText($('topModelTag'), model.short);
  setText($('topPriceTag'), formatNTD(total));
  setText($('totalPriceOut'), formatNTD(total));

  const muted = isMuted();
  $('btnSound').setAttribute('aria-pressed', String(!muted));
  if (shownMuted !== muted) {
    shownMuted = muted;
    $('btnSound').innerHTML = muted ? ICON_SOUND_OFF : ICON_SOUND_ON;
  }
  $('btnSpin').classList.toggle('on', autoSpin);
  $('btnSpin').setAttribute('aria-pressed', String(autoSpin));
  setText($('garageBadge'), garage.length ? String(garage.length) : '');
  $('garageBadge').classList.toggle('show', garage.length > 0);

  syncCams();
  for (const btn of ui.tabs) {
    btn.classList.toggle('active', btn.dataset.tab === activeTab);
    if (btn.dataset.tab === activeTab) btn.setAttribute('aria-current', 'true'); else btn.removeAttribute('aria-current');
  }
  for (const pane of ui.panes) pane.classList.toggle('active', pane.id === `pane-${activeTab}`);
  for (const btn of ui.sets) {
    const on = String(state[btn.dataset.set]) === btn.dataset.val;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  }
  for (const { row, key } of ui.toggles) {
    const on = Boolean(state[key]);
    row.classList.toggle('on', on);
    row.setAttribute('aria-pressed', String(on));
  }

  const plateInput = $('plateInput');
  if (document.activeElement !== plateInput && plateInput.value !== state.plate) plateInput.value = state.plate;

  const breakdown = renderBudgetBreakdown(items);
  if (shownBreakdown !== breakdown) {
    shownBreakdown = breakdown;
    $('budgetBreakdown').innerHTML = breakdown;
  }
  scheduleAR();
}

function commitState(next, { silent = false } = {}) {
  state = { ...next };
  vespaScene.applyState(state);
  syncUI();
  scheduleSave();
  if (!silent) {
    playTick();
    haptic('tap');
  }
}

// A change that replaces many options at once can be taken back from its toast.
function replaceState(next, message) {
  const before = { ...state };
  commitState(next, { silent: true });
  showToast(message, () => commitState(before));
}

/* ------------------------------------------ camera and parts ------------------------------------------ */
function goToCamera(id) {
  activeCam = id;
  vespaScene.setCameraPreset(id, reduceMotion.matches);
  applySpin();
  syncCams();
}

// Changing something small brings it into view; paint and stage changes only pull back from a close-up.
function focusOption(key) {
  const goal = FOCUS[key];
  if (!goal || mode || goal === activeCam) return;
  if (goal === 'hero' && activeCam === 'free') return;
  goToCamera(goal);
}

function closeCams() {
  document.body.classList.remove('cams-open');
  $('btnCams').setAttribute('aria-expanded', 'false');
}

function setTab(tabId) {
  activeTab = tabId;
  syncUI();
  document.querySelector('.sheet-body').scrollTop = 0;
}

function pickPart(id) {
  const part = PARTS[id];
  dismissHint();
  if (mode) setMode(null, { keepCamera: true });
  setTab(part.tab);
  if (sheet.getDetent() !== 'half') sheet.setDetent('half', true);
  goToCamera(part.view ? `part:${id}` : part.cam);
  const block = document.querySelector(`.tab-pane.active [data-sec="${part.sec}"]`);
  if (block) {
    block.scrollIntoView({ block: 'start', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    block.classList.remove('flash');
    void block.offsetWidth;
    block.classList.add('flash');
  }
  playTick();
  haptic('tap');
}

/* ------------------------------------------ modes ------------------------------------------ */
const EXIT_TEXT = { explode: '裝回去', show: '結束賞車', ride: '結束試騎' };

function setMode(next, { keepCamera = false } = {}) {
  if (mode === next) return;
  const was = mode;
  let summary = null;
  if (was === 'ride') {
    summary = { ...lastRide };
    vespaScene.stopRide();
    stopEngine();
    releasePads();
  }
  if (was === 'show') vespaScene.stopDirector();

  mode = next;
  if (next) document.body.dataset.mode = next; else delete document.body.dataset.mode;
  closeCams();
  $('btnExplode').setAttribute('aria-pressed', String(next === 'explode'));
  $('rideHud').setAttribute('aria-hidden', String(next !== 'ride'));
  if (next) setText($('modeExitText'), EXIT_TEXT[next]);

  // The stage changes size with the mode, and the camera is fitted to that size.
  vespaScene.resize();
  vespaScene.setBottomInset(next ? 0 : sheetPx, 'instant');

  if (was === 'explode') vespaScene.setExploded(false);
  if (next === 'explode') { dismissHint(); vespaScene.setExploded(true); }
  if (next === 'show') vespaScene.startDirector();
  if (next === 'ride') {
    dismissHint();
    unlockAudio();
    startEngine(state.exhaust);
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    rideHud.reset(fine ? '按住 ↑ 加速，← → 轉彎，去撿愛心' : '按住油門加速，左右傾車去撿愛心');
    vespaScene.startRide();
  }
  if (!next && !keepCamera) goToCamera('hero');
  else applySpin();
  if (next) $('btnModeExit').focus({ preventScroll: true });
  if (summary && summary.dist > 30) showToast(`騎了 ${formatDistance(summary.dist)}，撿到 ${summary.hearts} 顆愛心`);
}

/* ride input */
const held = { go: false, left: false, right: false };
function applyPads() {
  vespaScene.setThrottle(held.go ? 1 : 0);
  vespaScene.setSteer((held.right ? 1 : 0) - (held.left ? 1 : 0));
  $('padGo').classList.toggle('held', held.go);
  $('padLeft').classList.toggle('held', held.left);
  $('padRight').classList.toggle('held', held.right);
  if (held.go) setTimeout(() => rideHud.hideTip(), 1800);
}
function releasePads() {
  held.go = held.left = held.right = false;
  applyPads();
}
function bindPad(id, key) {
  const el = $(id);
  const set = (on) => (e) => {
    if (e.cancelable) e.preventDefault();
    if (on) { try { el.setPointerCapture(e.pointerId); } catch { /* synthetic event */ } }
    if (held[key] === on) return;
    held[key] = on;
    if (on) haptic('tap');
    applyPads();
  };
  el.addEventListener('pointerdown', set(true));
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, set(false));
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
const RIDE_KEYS = { ArrowUp: 'go', KeyW: 'go', Space: 'go', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };

/* ------------------------------------------ actions ------------------------------------------ */
let revTimer = 0;
function rev() {
  unlockAudio();
  vespaScene.triggerRev();
  playRev(state.exhaust);
  const btn = $('btnRev');
  btn.classList.remove('is-revving');
  void btn.offsetWidth;
  btn.classList.add('is-revving');
  clearTimeout(revTimer);
  revTimer = setTimeout(() => btn.classList.remove('is-revving'), 950);
}

function randomize() {
  unlockAudio();
  const next = buildRandomState(state);
  replaceState(next, `${findById(MODELS, next.model).short}，${findById(LIVERIES, next.livery).short}`);
  if (!mode && activeCam !== 'hero') goToCamera('hero');
  vespaScene.triggerRev();
  playRev(next.exhaust);
}

const shareUrl = () => `${location.origin === 'null' ? '' : location.origin}${location.pathname}${encodeStateToHash(state)}`;

function openShare() {
  $('shareQr').innerHTML = qrSvg(shareUrl());
  openModal('shareModal');
}

async function copyLink() {
  history.replaceState(null, '', encodeStateToHash(state));
  try {
    await navigator.clipboard.writeText(shareUrl());
    showToast('已複製連結');
  } catch {
    showToast('無法自動複製，請複製網址列的連結');
  }
  haptic('tap');
}

async function openPoster() {
  const wrap = $('posterPreviewWrap');
  releasePoster();
  const ticket = posterTicket;
  openModal('posterModal');
  wrap.innerHTML = '<p class="poster-loading">正在製作海報</p>';
  $('btnSharePoster').disabled = true;
  $('btnDownloadPoster').disabled = true;
  try {
    await new Promise((r) => setTimeout(r, 30)); // let the dialog paint first
    const { blob } = await generatePoster(vespaScene, state, shareUrl());
    if (ticket !== posterTicket) return; // closed (or reopened) meanwhile
    posterBlob = blob;
    posterUrl = URL.createObjectURL(blob);
    wrap.innerHTML = `<img src="${posterUrl}" alt="改裝海報：${escapeHtml(findById(MODELS, state.model).short)}" />`;
    $('btnSharePoster').disabled = false;
    $('btnDownloadPoster').disabled = false;
    const canShare = Boolean(navigator.canShare && navigator.canShare({ files: [new File([blob], 'a.png', { type: 'image/png' })] }));
    $('btnSharePoster').style.display = canShare ? '' : 'none';
    $('btnDownloadPoster').classList.toggle('primary', !canShare);
  } catch (err) {
    console.error(err);
    if (ticket === posterTicket) wrap.innerHTML = '<p class="poster-loading">海報沒有做成功，請關掉再試一次。</p>';
  }
}

function renderGarage() {
  $('garageCountLabel').textContent = `${garage.length} / 12`;
  $('garageList').innerHTML = garage.length
    ? garage.map((item) => `
      <div class="garage-card">
        ${item.thumb ? `<img class="g-thumb" src="${item.thumb}" alt="" />` : '<span class="g-thumb"></span>'}
        <div class="g-info"><strong>${escapeHtml(item.name)}</strong><small>${findById(MODELS, item.state.model).short}，${formatNTD(calcBudget(item.state).total)}</small></div>
        <div class="g-actions">
          <button type="button" class="btn-chip" data-load-garage="${escapeHtml(item.id)}">載入</button>
          <button type="button" class="btn-chip icon" data-del-garage="${escapeHtml(item.id)}" aria-label="刪除 ${escapeHtml(item.name)}">${ICON_TRASH}</button>
        </div>
      </div>`).join('')
    : '<p class="garage-empty">還沒有存車。改到喜歡的樣子，按上面的「存進車庫」。</p>';
  $('presetList').innerHTML = CURATED_PRESETS.map((p) => `
    <button type="button" class="preset-card" data-load-preset="${p.id}">
      <span class="preset-chip" style="background:${chipBackground(findById(LIVERIES, p.state.livery))}"></span>
      <span><strong>${p.name}</strong><small>${p.tag}，${formatNTD(calcBudget(p.state).total)}</small></span>
    </button>`).join('');
}

function openGarage() {
  $('garageNameInput').value = `${findById(MODELS, state.model).short} ${state.plate}`;
  renderGarage();
  openModal('garageModal');
}

function saveToGarage() {
  const name = ($('garageNameInput').value || '').trim() || `${findById(MODELS, state.model).short} ${state.plate}`;
  const thumb = vespaScene.captureFrame(264, 180, { view: 'hero' }).toDataURL('image/jpeg', 0.82);
  const res = addToGarage({ name, thumb, state });
  garage = res.list;
  renderGarage();
  syncUI();
  haptic('heavy');
  showToast(`已存進車庫：${res.item.name}`);
}

/* ------------------------------------------ AR (iPhone, iPad) ------------------------------------------ */
const hasAR = !vespaScene.isFallback && supportsQuickLook();
let arTimer = 0;
let arKey = '';
let arUrl = '';
// Quick Look must open straight from the tap, so the file is prepared while the pane is open.
function scheduleAR() {
  if (!hasAR) return;
  const link = $('linkAR');
  link.hidden = false;
  const key = encodeStateToHash({ ...state, showroom: 'studio' });
  if (activeTab !== 'spec' || key === arKey) return;
  link.removeAttribute('href');
  setText($('arText'), '正在準備 AR 模型');
  clearTimeout(arTimer);
  arTimer = setTimeout(async () => {
    try {
      const blob = await buildUsdz(state, FONTS);
      if (arUrl) URL.revokeObjectURL(arUrl);
      arUrl = URL.createObjectURL(blob);
      arKey = key;
      link.href = `${arUrl}#allowsContentScaling=1`;
      link.download = 'vespa-pride.usdz';
      setText($('arText'), '用 AR 把車停在你面前');
    } catch (err) {
      console.error('AR export failed:', err);
      link.hidden = true;
    }
  }, 700);
}

/* ------------------------------------------ install prompt ------------------------------------------ */
function initInstallBanner() {
  if (isIframe || isStandalone() || prefs.installDismissed) return;
  const banner = $('installBanner');
  const installBtn = $('btnInstallApp');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.hidden = false;
    banner.hidden = false;
  });
  // On iOS the banner waits until the visitor has come back at least once.
  if (isIOS() && prefs.visits > 1) {
    $('installHint').textContent = '按分享，選「加入主畫面」，沒網路也能改車';
    banner.hidden = false;
  }
  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    banner.hidden = true;
    if (outcome === 'accepted') showToast('已加到主畫面');
  });
  $('btnDismissInstall').addEventListener('click', () => {
    banner.hidden = true;
    savePrefs({ installDismissed: true });
  });
}

/* ------------------------------------------ events ------------------------------------------ */
function bindEvents() {
  document.addEventListener('click', (e) => {
    const t = (sel) => e.target.closest(sel);
    let el;
    if ((el = t('[data-cam]'))) { goToCamera(el.dataset.cam); playTick(); return; }
    if ((el = t('.tab-btn'))) {
      setTab(el.dataset.tab);
      if (sheet.getDetent() === 'collapsed') sheet.setDetent('half', true);
      playTick();
      return;
    }
    if ((el = t('[data-set]'))) {
      const key = el.dataset.set;
      unlockAudio();
      commitState({ ...state, [key]: el.dataset.val });
      focusOption(key);
      if (key === 'exhaust') rev();
      return;
    }
    if ((el = t('[data-toggle]'))) { const k = el.dataset.toggle; commitState({ ...state, [k]: !state[k] }); return; }
    if ((el = t('[data-load-garage]'))) {
      const entry = garage.find((x) => x.id === el.dataset.loadGarage);
      if (entry) { closeModal('garageModal'); replaceState({ ...entry.state }, `已載入 ${entry.name}`); }
      return;
    }
    if ((el = t('[data-del-garage]'))) {
      const gone = garage.find((x) => x.id === el.dataset.delGarage);
      garage = removeFromGarage(el.dataset.delGarage);
      renderGarage();
      syncUI();
      if (gone) {
        showToast(`已刪除 ${gone.name}`, () => {
          garage = addToGarage(gone).list;
          renderGarage();
          syncUI();
        });
      }
      return;
    }
    if ((el = t('[data-load-preset]'))) {
      const preset = CURATED_PRESETS.find((x) => x.id === el.dataset.loadPreset);
      if (preset) { closeModal('garageModal'); replaceState({ ...preset.state }, `已套用 ${preset.name}`); goToCamera('hero'); }
      return;
    }
    if ((el = t('[data-close-modal]'))) closeModal(el.dataset.closeModal);
  });

  document.querySelectorAll('.modal-backdrop').forEach((bd) => bd.addEventListener('click', (e) => { if (e.target === bd) closeModal(bd); }));

  $('plateInput').addEventListener('input', (e) => {
    const cleaned = e.target.value.toUpperCase().replace(/[^A-Z0-9\-\s]/g, '').slice(0, 10);
    if (e.target.value !== cleaned) e.target.value = cleaned;
    state = { ...state, plate: sanitizePlate(cleaned) };
    vespaScene.applyState(state);
    if (activeCam !== 'rear') goToCamera('rear');
    scheduleSave();
    scheduleAR();
  });
  $('plateInput').addEventListener('blur', () => syncUI());

  const on = (id, fn) => $(id).addEventListener('click', fn);
  on('btnRide', () => setMode('ride'));
  on('btnExplode', () => { setMode('explode'); playTick(); });
  on('btnRev', rev);
  on('btnRandom', randomize);
  on('btnCams', () => {
    const open = document.body.classList.toggle('cams-open');
    $('btnCams').setAttribute('aria-expanded', String(open));
  });
  on('btnModeExit', () => setMode(null));
  on('btnShow', () => setMode('show'));
  on('btnPoster', openPoster);
  on('btnSpecPoster', openPoster);
  on('btnShare', openShare);
  on('btnSpecShare', openShare);
  on('btnCopyLink', copyLink);
  on('btnGarage', openGarage);
  on('btnSaveGarageQuick', openGarage);
  on('btnSaveToGarage', saveToGarage);
  on('btnReset', () => { replaceState({ ...STOCK_STATE, showroom: state.showroom, plate: state.plate }, '已改回原廠'); goToCamera('hero'); });
  on('toastAction', () => {
    const undo = undoState;
    undoState = null;
    $('toast').classList.remove('show');
    if (undo) undo();
  });
  on('btnSound', () => {
    const next = !isMuted();
    setMuted(next);
    savePrefs({ muted: next });
    if (!next) { unlockAudio(); playTick(); }
    syncUI();
    showToast(next ? '聲音已關閉' : '聲音已打開');
  });
  on('btnSpin', () => {
    autoSpin = !autoSpin;
    savePrefs({ autoSpin });
    if (autoSpin && activeCam !== 'hero') goToCamera('hero'); else applySpin();
    syncUI();
  });
  on('btnSharePoster', async () => {
    if (!posterBlob) return;
    try {
      if (!(await sharePoster(posterBlob, state.plate, shareUrl()))) downloadPoster(posterBlob, state.plate);
    } catch {
      // The user closed the share sheet
    }
  });
  on('btnDownloadPoster', () => {
    if (!posterBlob) return;
    downloadPoster(posterBlob, state.plate);
    showToast('海報已下載');
  });

  bindPad('padGo', 'go');
  bindPad('padLeft', 'left');
  bindPad('padRight', 'right');

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const open = openModals();
      if (open.length) open.forEach((m) => closeModal(m));
      else if (mode) setMode(null);
      return;
    }
    // Keep Tab inside an open dialog
    if (e.key === 'Tab' && openModals().length) {
      const f = [...openModals()[0].querySelectorAll('button:not(:disabled), input')].filter((x) => x.offsetParent);
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    }
    if (mode === 'ride' && RIDE_KEYS[e.code]) {
      e.preventDefault();
      if (!e.repeat) { held[RIDE_KEYS[e.code]] = true; applyPads(); }
    }
  });
  window.addEventListener('keyup', (e) => {
    if (mode === 'ride' && RIDE_KEYS[e.code]) { e.preventDefault(); held[RIDE_KEYS[e.code]] = false; applyPads(); }
  });
  window.addEventListener('blur', () => { if (mode === 'ride') releasePads(); });

  $('sheetHandle').addEventListener('keydown', (e) => {
    const order = ['collapsed', 'half', 'expanded'];
    const i = order.indexOf(sheet.getDetent());
    if (e.key === 'ArrowUp') sheet.setDetent(order[Math.min(2, i + 1)], true);
    else if (e.key === 'ArrowDown') sheet.setDetent(order[Math.max(0, i - 1)], true);
    else if (e.key === 'Enter' || e.key === ' ') sheet.setDetent(order[(i + 1) % 3], true);
    else return;
    e.preventDefault();
  });

  // Opening another share link on the same page
  window.addEventListener('hashchange', () => {
    const next = decodeStateFromHash(window.location.hash);
    if (next) replaceState(next, '已打開分享的車');
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    flushSave();
    if (mode === 'ride') setMode(null);
  });
  window.addEventListener('pagehide', flushSave);
}

// Offline support
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
  // A controller that changes while the page is open means a newer build was just cached.
  if (navigator.serviceWorker.controller && !isIframe) {
    navigator.serviceWorker.addEventListener('controllerchange', () => showToast('有新版本，重新整理就會更新'), { once: true });
  }
  const register = () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((err) => console.warn('SW register failed:', err));
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

/* ------------------------------------------ boot ------------------------------------------ */
prefs.visits = (prefs.visits || 0) + 1;
savePrefs({ visits: prefs.visits });
syncUI();
bindEvents();
initInstallBanner();
registerSW();

// Home-screen shortcuts
const action = params.get('action');
if (action === 'random') randomize();
else if (action === 'garage') openGarage();
else if (action === 'ride') setMode('ride');

// Read-only hooks for automated checks
window.__VESPA_APP__ = {
  getState: () => ({ ...state }),
  getBudget: () => calcBudget(state),
  getDetent: () => sheet.getDetent(),
  setDetent: (d) => sheet.setDetent(d, false),
  getGarageCount: () => garage.length,
  isAutoSpin: () => autoSpin,
  getMode: () => mode,
  getCamera: () => activeCam,
  scene: vespaScene,
  buildUsdz: () => buildUsdz(state, FONTS),
  getPerf: () => vespaScene.getPerf()
};
