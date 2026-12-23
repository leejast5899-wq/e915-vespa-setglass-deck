// Main Mobile-First PWA controller for Vespa Pride 3D.
import {
  CALIPERS, CAMERAS, CURATED_PRESETS, DISCS, EXHAUSTS, LIVERIES, MIRRORS, MODELS,
  SHOCKS, SHOWROOMS, STOCK_STATE, WINDSHIELDS,
  buildRandomState, calcBudget, decodeStateFromHash, encodeStateToHash,
  findById, formatNTD, sanitizePlate
} from './config.js';
import { haptic, isMuted, playRev, playTick, setMuted, unlockAudio } from './audio.js';
import { ICON_SCOOTER, ICON_SOUND_OFF, ICON_SOUND_ON, ICON_TRASH } from './icons.js';
import { escapeHtml, renderBudgetBreakdown } from './markup.js';
import { downloadPoster, generatePoster, sharePoster } from './poster.js';
import { createBottomSheet } from './sheet.js';
import {
  addToGarage, loadCurrentState, loadGarage, loadPrefs, removeFromGarage, saveCurrentState, savePrefs
} from './storage.js';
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

// Load initial state: URL hash > localStorage > default
const hashState = decodeStateFromHash(window.location.hash);
const prefs = loadPrefs();
let state = hashState || loadCurrentState();
let garage = loadGarage();
let activeTab = 'model';
let activeCam = 'hero';
let zenMode = false;
let autoSpin = prefs.autoSpin;
setMuted(prefs.muted);

let saveTimer = 0;
let toastTimer = 0;
let deferredPrompt = null;
let currentPosterBlob = null;
let currentPosterUrl = '';
let posterTicket = 0;
let sheetPx = 0;

const canvas = $('canvas3d');
const sheetEl = $('consoleSheet');
const sheetHandle = $('sheetHandle');
const quickDock = document.querySelector('.quick-dock');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// The option grids are prerendered into index.html at build time, so every control already exists.
const ui = {
  cams: [...document.querySelectorAll('[data-cam]')],
  tabs: [...document.querySelectorAll('.tab-btn')],
  panes: [...document.querySelectorAll('.tab-pane')],
  sets: [...document.querySelectorAll('[data-set]')],
  toggles: [...document.querySelectorAll('[data-toggle]')].map((row) => ({
    row,
    key: row.dataset.toggle
  }))
};

function setText(el, text) {
  if (el.textContent !== text) el.textContent = text;
}

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = 0;
    saveCurrentState(state);
  }, 220);
}

// Leaving right after a change must not lose it to the save debounce.
function flushSave() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  saveTimer = 0;
  saveCurrentState(state);
}

// Stand-in used when WebGL is unavailable: the configurator, budget and share link keep working.
function createFallbackScene() {
  const noop = () => {};
  return {
    applyState: noop,
    setCameraPreset: noop,
    setBottomInset: noop,
    setAutoSpin: noop,
    setSuspended: noop,
    triggerRev: noop,
    resize: noop,
    dispose: noop,
    getPerf: () => null,
    captureFrame(w = 960, h = 620) {
      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      const ctx = out.getContext('2d');
      ctx.fillStyle = '#0c0816';
      ctx.fillRect(0, 0, w, h);
      return out;
    }
  };
}

function markStageReady() {
  document.body.classList.add('stage-ready');
  const loader = $('stageLoader');
  if (loader) setTimeout(() => loader.remove(), 450);
}

// Initialize 3D Scene
let vespaScene;
try {
  vespaScene = createVespaScene(canvas, {
    initialState: state,
    frostCanvas: $('sheetFrost'),
    onFirstFrame: markStageReady,
    onUserInteract: () => {
      unlockAudio();
      if (autoSpin) {
        autoSpin = false;
        vespaScene.setAutoSpin(false);
        syncUI();
      }
    }
  });
} catch (err) {
  console.error('3D stage unavailable:', err);
  vespaScene = createFallbackScene();
  document.body.classList.add('stage-failed');
  const loaderText = $('stageLoaderText');
  if (loaderText) loaderText.textContent = '此裝置無法啟用 3D 畫面，仍可調整配置與複製連結';
}
vespaScene.setAutoSpin(autoSpin);

// Initialize Mobile 3-Detent Bottom Sheet
const sheet = createBottomSheet(sheetEl, sheetHandle, {
  initialDetent: 'half',
  onHeightChange: (px, mode) => {
    sheetPx = px;
    if (!zenMode) {
      vespaScene.setBottomInset(px, mode === 'animated' && reduceMotion.matches ? 'instant' : mode);
    }
    // Lift the quick dock above the sheet. Scoped to the dock so the rest of the page is not restyled.
    quickDock.style.setProperty('--sheet-h', `${px}px`);
  }
});

// The 3D stage rests while a modal covers it.
function syncModalState() {
  vespaScene.setSuspended(Boolean(document.querySelector('.modal-backdrop.open')));
}

function openModal(id) {
  $(id).classList.add('open');
  syncModalState();
}

function closeModal(target) {
  const el = typeof target === 'string' ? $(target) : target;
  if (!el || !el.classList.contains('open')) return;
  el.classList.remove('open');
  if (el.id === 'posterModal') releasePoster();
  syncModalState();
}

function releasePoster() {
  posterTicket++;
  if (currentPosterUrl) URL.revokeObjectURL(currentPosterUrl);
  currentPosterUrl = '';
  currentPosterBlob = null;
  $('posterPreviewWrap').textContent = '';
}

const TAB_ORDER = ['model', 'chassis', 'exterior', 'spec'];
const tabNav = document.querySelector('.tab-nav');
let revPulseTimer = 0;
let shownMuted = null;
let shownBreakdown = null;

function syncUI() {
  const model = findById(MODELS, state.model);
  const liv = findById(LIVERIES, state.livery);
  const cal = findById(CALIPERS, state.caliper);
  const disc = findById(DISCS, state.disc);
  const shock = findById(SHOCKS, state.shock);
  const ex = findById(EXHAUSTS, state.exhaust);
  const mir = findById(MIRRORS, state.mirror);
  const ws = findById(WINDSHIELDS, state.windshield);
  const stage = findById(SHOWROOMS, state.showroom);
  const { total, items } = calcBudget(state);

  // Light theme adaptation + browser chrome theme-color
  const isLight = Boolean(stage.light);
  document.body.classList.toggle('light-stage', isLight);
  const metaTheme = $('themeColorMeta');
  if (metaTheme) metaTheme.content = isLight ? '#f5f5f7' : '#000000';

  // Top badges
  setText($('topModelTag'), model.short);
  setText($('topPriceTag'), formatNTD(total));
  const liveryTag = $('liveryNameTag');
  if (liveryTag) setText(liveryTag, liv.label);

  // Icon buttons (clean vector icons that render consistently across iOS/Android/Desktop)
  const muted = isMuted();
  const btnSound = $('btnSound');
  btnSound.classList.toggle('active', !muted);
  btnSound.setAttribute('aria-pressed', String(!muted));
  if (shownMuted !== muted) {
    shownMuted = muted;
    btnSound.innerHTML = muted ? ICON_SOUND_OFF : ICON_SOUND_ON;
  }
  $('btnSpin').classList.toggle('active', autoSpin);
  $('btnSpin').setAttribute('aria-pressed', String(autoSpin));
  setText($('garageBadge'), garage.length ? String(garage.length) : '');
  $('garageBadge').classList.toggle('show', garage.length > 0);

  // Camera buttons
  for (const btn of ui.cams) btn.classList.toggle('active', btn.dataset.cam === activeCam);

  // Tab buttons, sliding thumb & panes
  const tabIdx = Math.max(0, TAB_ORDER.indexOf(activeTab));
  if (tabNav) tabNav.style.setProperty('--tab-idx', String(tabIdx));
  for (const btn of ui.tabs) btn.classList.toggle('active', btn.dataset.tab === activeTab);
  for (const pane of ui.panes) pane.classList.toggle('active', pane.id === `pane-${activeTab}`);

  // All data-set selection buttons
  for (const btn of ui.sets) {
    btn.classList.toggle('active', String(state[btn.dataset.set]) === btn.dataset.val);
  }

  // Native iOS toggle switches
  for (const { row, key } of ui.toggles) {
    const on = Boolean(state[key]);
    row.classList.toggle('on', on);
    row.setAttribute('aria-pressed', String(on));
  }

  // Plate input (avoid overwriting while actively focused)
  const plateInput = $('plateInput');
  if (document.activeElement !== plateInput && plateInput.value !== state.plate) {
    plateInput.value = state.plate;
  }

  // Spec sheet
  setText($('specPlate'), state.plate);
  setText($('spModel'), model.short);
  setText($('spBrake'), `${cal.short} / ${disc.short}`);
  setText($('spShock'), shock.short);
  setText($('spExhaust'), ex.short);
  setText($('spMirror'), `${mir.short} / ${ws.short}`);
  setText($('spPaint'), `${liv.short} / ${stage.short}`);
  setText($('totalPriceOut'), formatNTD(total));

  // Itemized budget breakdown
  const breakdown = renderBudgetBreakdown(items);
  if (shownBreakdown !== breakdown) {
    shownBreakdown = breakdown;
    $('budgetBreakdown').innerHTML = breakdown;
  }
}

function commitState(next, options = {}) {
  state = { ...next };
  vespaScene.applyState(state);
  syncUI();
  scheduleSave();
  if (!options.silent) {
    playTick();
    haptic('tap');
  }
}

function setZenMode(enabled) {
  zenMode = Boolean(enabled);
  document.body.classList.toggle('zen-mode', zenMode);
  // The sheet fades over 0.2 s: the scene keeps drawing behind it while the camera glides.
  vespaScene.setBottomInset(zenMode ? 0 : sheetPx, reduceMotion.matches ? 'instant' : 'animated');
}

function setTab(tabId) {
  activeTab = tabId;
  syncUI();
  if (sheet.getDetent() === 'collapsed') {
    sheet.setDetent('half', true);
  }
  playTick();
  haptic('tap');
}

function setCamera(camId) {
  activeCam = camId;
  const cfg = CAMERAS.find((c) => c.id === camId);
  if (cfg && cfg.alignBike && autoSpin) {
    autoSpin = false;
    vespaScene.setAutoSpin(false);
  }
  vespaScene.setCameraPreset(camId, false);
  syncUI();
  playTick();
  haptic('tap');
}

function triggerRevBurst() {
  unlockAudio();
  vespaScene.triggerRev();
  playRev(state.exhaust);
  const revBtn = $('btnRev');
  if (revBtn) {
    revBtn.classList.remove('is-revving');
    void revBtn.offsetWidth;
    revBtn.classList.add('is-revving');
    clearTimeout(revPulseTimer);
    revPulseTimer = setTimeout(() => revBtn.classList.remove('is-revving'), 950);
  }
  const ex = findById(EXHAUSTS, state.exhaust);
  showToast(`已觸發 ${ex.short} 拉轉聲浪`);
}

function randomizeBuild() {
  unlockAudio();
  const next = buildRandomState(state);
  commitState(next, { silent: true });
  vespaScene.triggerRev();
  playRev(next.exhaust);
  showToast(`${findById(MODELS, next.model).short} · ${findById(LIVERIES, next.livery).short}`);
}

function resetStock() {
  commitState({ ...STOCK_STATE }, { silent: true });
  vespaScene.setCameraPreset('hero', false);
  activeCam = 'hero';
  syncUI();
  showToast('已重置為原廠標準配置');
}

async function copyShareLink() {
  const hash = encodeStateToHash(state);
  const shareUrl = `${location.origin}${location.pathname}${hash}`;
  history.replaceState(null, '', hash);
  try {
    await navigator.clipboard.writeText(shareUrl);
    showToast('已複製改裝連結');
  } catch {
    showToast('已更新網址列連結');
  }
  haptic('tap');
}

async function openPosterModal() {
  const previewWrap = $('posterPreviewWrap');
  releasePoster();
  const ticket = posterTicket;
  openModal('posterModal');
  previewWrap.innerHTML = '<div class="poster-loading">正在合成 1080×1350 高清海報…</div>';
  $('btnSharePoster').disabled = true;
  $('btnDownloadPoster').disabled = true;

  try {
    const { blob } = await generatePoster(vespaScene, state);
    if (ticket !== posterTicket) return; // closed (or reopened) while the poster was being composed
    currentPosterBlob = blob;
    currentPosterUrl = URL.createObjectURL(blob);
    previewWrap.innerHTML = `<img src="${currentPosterUrl}" alt="Vespa Pride 3D 改裝規格海報" />`;
    $('btnSharePoster').disabled = false;
    $('btnDownloadPoster').disabled = false;
    const canShareFile = Boolean(
      navigator.canShare &&
      navigator.canShare({ files: [new File([blob], 'test.png', { type: 'image/png' })] })
    );
    $('btnSharePoster').style.display = canShareFile ? '' : 'none';
  } catch (err) {
    console.error(err);
    if (ticket !== posterTicket) return;
    previewWrap.innerHTML = '<div class="poster-loading">海報產生失敗，請稍後再試</div>';
  }
}

function renderGarageList() {
  const modelShort = (id) => findById(MODELS, id).short;
  $('garageCountLabel').textContent = `${garage.length} / 12`;
  $('garageList').innerHTML = garage.length
    ? garage.map((item) => {
        const b = calcBudget(item.state).total;
        return `
          <div class="garage-card">
            ${item.thumb ? `<img class="g-thumb" src="${item.thumb}" alt="${escapeHtml(item.name)}" />` : `<div class="g-thumb g-empty">${ICON_SCOOTER}</div>`}
            <div class="g-info">
              <strong>${escapeHtml(item.name)}</strong>
              <small>${modelShort(item.state.model)} · ${escapeHtml(item.state.plate)}</small>
              <span class="g-price">${formatNTD(b)}</span>
            </div>
            <div class="g-actions">
              <button type="button" class="btn-chip primary" data-load-garage="${item.id}">載入</button>
              <button type="button" class="btn-chip icon danger" data-del-garage="${item.id}" aria-label="刪除">${ICON_TRASH}</button>
            </div>
          </div>`;
      }).join('')
    : '<div class="garage-empty">尚未儲存愛車，按下上方「存進車庫」保留你的設計！</div>';

  $('presetList').innerHTML = CURATED_PRESETS.map((p) => `
    <button type="button" class="preset-card" data-load-preset="${p.id}">
      <div class="preset-dot" style="background:${findById(LIVERIES, p.state.livery).css};"></div>
      <div>
        <strong>${p.name}</strong>
        <small>${p.tag} · ${findById(MODELS, p.state.model).short} · ${formatNTD(calcBudget(p.state).total)}</small>
      </div>
    </button>
  `).join('');
}

function openGarageModal() {
  const nameInput = $('garageNameInput');
  nameInput.value = `${findById(MODELS, state.model).short} ${state.plate}`;
  renderGarageList();
  openModal('garageModal');
}

function saveCurrentToGarage() {
  const name = ($('garageNameInput').value || '').trim() || `${findById(MODELS, state.model).short} ${state.plate}`;
  const thumbCanvas = vespaScene.captureFrame(240, 165);
  const thumb = thumbCanvas.toDataURL('image/jpeg', 0.8);
  const res = addToGarage({ name, thumb, state });
  garage = res.list;
  renderGarageList();
  syncUI();
  haptic('heavy');
  showToast(`已存進車庫：${res.item.name}`);
}

// Install prompt handling (never shown inside iframe or standalone)
function initInstallBanner() {
  if (isIframe || isStandalone() || prefs.installDismissed) return;
  const banner = $('installBanner');
  const installBtn = $('btnInstallApp');
  const hint = $('installHint');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    hint.textContent = '安裝到主畫面，離線也能隨時改車';
    installBtn.hidden = false;
    banner.hidden = false;
  });

  if (isIOS()) {
    hint.textContent = '點 Safari 分享 →「加入主畫面」離線使用';
    installBtn.hidden = true;
    banner.hidden = false;
  }

  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    banner.hidden = true;
    if (outcome === 'accepted') showToast('✅ 已加入主畫面');
  });

  $('btnDismissInstall').addEventListener('click', () => {
    banner.hidden = true;
    savePrefs({ installDismissed: true });
  });
}

// Delegated event bindings
function bindEvents() {
  document.addEventListener('click', (e) => {
    const camBtn = e.target.closest('[data-cam]');
    if (camBtn) { setCamera(camBtn.dataset.cam); return; }

    const tabBtn = e.target.closest('.tab-btn');
    if (tabBtn) { setTab(tabBtn.dataset.tab); return; }

    const setBtn = e.target.closest('[data-set]');
    if (setBtn) {
      unlockAudio();
      commitState({ ...state, [setBtn.dataset.set]: setBtn.dataset.val });
      return;
    }

    const togRow = e.target.closest('[data-toggle]');
    if (togRow) {
      const key = togRow.dataset.toggle;
      commitState({ ...state, [key]: !state[key] });
      return;
    }

    const loadG = e.target.closest('[data-load-garage]');
    if (loadG) {
      const entry = garage.find((x) => x.id === loadG.dataset.loadGarage);
      if (entry) {
        commitState({ ...entry.state });
        closeModal('garageModal');
        showToast(`已載入：${entry.name}`);
      }
      return;
    }

    const delG = e.target.closest('[data-del-garage]');
    if (delG) {
      garage = removeFromGarage(delG.dataset.delGarage);
      renderGarageList();
      syncUI();
      showToast('已從車庫移除');
      return;
    }

    const loadP = e.target.closest('[data-load-preset]');
    if (loadP) {
      const preset = CURATED_PRESETS.find((x) => x.id === loadP.dataset.loadPreset);
      if (preset) {
        commitState({ ...preset.state });
        closeModal('garageModal');
        showToast(`已套用範本：${preset.name}`);
      }
      return;
    }

    const closeBtn = e.target.closest('[data-close-modal]');
    if (closeBtn) closeModal(closeBtn.dataset.closeModal);
  });

  // Close modal when tapping backdrop
  document.querySelectorAll('.modal-backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) closeModal(bd);
    });
  });

  $('plateInput').addEventListener('input', (e) => {
    const cleaned = e.target.value.toUpperCase().replace(/[^A-Z0-9\-\s]/g, '').slice(0, 10);
    if (e.target.value !== cleaned) e.target.value = cleaned;
    state = { ...state, plate: sanitizePlate(cleaned) };
    vespaScene.applyState(state);
    setText($('specPlate'), state.plate);
    scheduleSave();
  });

  $('btnRev').addEventListener('click', triggerRevBurst);
  $('btnRandom').addEventListener('click', randomizeBuild);
  $('btnPoster').addEventListener('click', openPosterModal);
  $('btnZen').addEventListener('click', () => setZenMode(true));
  $('btnExitZen').addEventListener('click', () => setZenMode(false));
  $('btnZenSnap').addEventListener('click', openPosterModal);
  $('btnReset').addEventListener('click', resetStock);
  $('btnSaveGarageQuick').addEventListener('click', openGarageModal);
  $('btnSpecPoster').addEventListener('click', openPosterModal);
  $('btnCopyLink').addEventListener('click', copyShareLink);

  $('btnSound').addEventListener('click', () => {
    const nextMuted = !isMuted();
    setMuted(nextMuted);
    savePrefs({ muted: nextMuted });
    if (!nextMuted) { unlockAudio(); playTick(); }
    syncUI();
    showToast(nextMuted ? '音效已靜音' : '引擎聲浪已開啟');
  });

  $('btnSpin').addEventListener('click', () => {
    autoSpin = !autoSpin;
    vespaScene.setAutoSpin(autoSpin);
    savePrefs({ autoSpin });
    syncUI();
    showToast(autoSpin ? '已開啟展台旋轉' : '已暫停展台旋轉');
  });

  $('btnGarage').addEventListener('click', openGarageModal);
  $('btnSaveToGarage').addEventListener('click', saveCurrentToGarage);

  $('btnSharePoster').addEventListener('click', async () => {
    if (!currentPosterBlob) return;
    try {
      const ok = await sharePoster(currentPosterBlob, state.plate);
      if (!ok) downloadPoster(currentPosterBlob, state.plate);
    } catch {
      // User cancelled share sheet
    }
  });

  $('btnDownloadPoster').addEventListener('click', () => {
    if (!currentPosterBlob) return;
    downloadPoster(currentPosterBlob, state.plate);
    showToast('已下載 1080×1350 規格卡');
  });

  // Escape closes modals / exits zen mode
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.open').forEach((m) => closeModal(m));
      if (zenMode) setZenMode(false);
    }
  });

  // React to hash changes (same-page share link navigation)
  window.addEventListener('hashchange', () => {
    const next = decodeStateFromHash(window.location.hash);
    if (next) {
      commitState(next, { silent: true });
      showToast('已套用分享連結配置');
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushSave();
  });
  window.addEventListener('pagehide', flushSave);
}

// Register Service Worker for offline PWA support
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    return;
  }
  // A controller that changes while the page is open means a newer build was just cached.
  if (navigator.serviceWorker.controller && !isIframe) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      showToast('已下載新版本，重新整理即可套用');
    }, { once: true });
  }
  const register = () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((err) => {
      console.warn('SW register failed:', err);
    });
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

// Boot (the scene already received the initial state when it was created)
syncUI();
bindEvents();
initInstallBanner();
registerSW();

// Handle PWA shortcut query params (?action=random / ?action=garage)
const params = new URLSearchParams(window.location.search);
if (params.get('action') === 'random') {
  randomizeBuild();
} else if (params.get('action') === 'garage') {
  openGarageModal();
}

// Expose read-only state hook for automated verification
window.__VESPA_APP__ = {
  getState: () => ({ ...state }),
  getBudget: () => calcBudget(state),
  getDetent: () => sheet.getDetent(),
  setDetent: (d) => sheet.setDetent(d, false),
  getGarageCount: () => garage.length,
  isAutoSpin: () => autoSpin,
  getPerf: () => vespaScene.getPerf()
};
