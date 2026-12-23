// Main Mobile-First PWA controller for Vespa Pride 3D.
import {
  CALIPERS, CAMERAS, CREATOR_CREDIT, CURATED_PRESETS, DISCS, EXHAUSTS, FINISHES,
  GRIPS, LIVERIES, MIRRORS, MODELS, RACKS, RIMS, SADDLES, SHOCKS, SHOWROOMS,
  STICKERS, STOCK_STATE, TIRES, TRIMS, UNDERGLOWS, WINDSHIELDS,
  buildRandomState, calcBudget, decodeStateFromHash, encodeStateToHash,
  findById, formatNTD, sanitizePlate
} from './config.js';
import { haptic, isMuted, playRev, playTick, setMuted, unlockAudio } from './audio.js';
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

const stageWrap = $('stageWrap');
const canvas = $('canvas3d');
const sheetEl = $('consoleSheet');
const sheetHandle = $('sheetHandle');

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveCurrentState(state), 220);
}

// Initialize 3D Scene
const vespaScene = createVespaScene(canvas, {
  onUserInteract: () => {
    unlockAudio();
    if (autoSpin) {
      autoSpin = false;
      vespaScene.setAutoSpin(false);
      syncUI();
    }
  }
});
vespaScene.setAutoSpin(autoSpin);

// Initialize Mobile 3-Detent Bottom Sheet
const sheet = createBottomSheet(sheetEl, sheetHandle, {
  initialDetent: 'half',
  onHeightChange: (px) => {
    if (!zenMode) vespaScene.setBottomInset(px);
    // Lift quick dock smoothly above the bottom sheet on mobile
    document.documentElement.style.setProperty('--sheet-h', `${px}px`);
  }
});

// Render dynamic control grids once from single source of truth
function renderControls() {
  $('camBar').innerHTML = CAMERAS.map((c) => `
    <button type="button" class="cam-btn" data-cam="${c.id}">${c.label}</button>
  `).join('');

  $('modelGrid').innerHTML = MODELS.map((m) => `
    <button type="button" class="model-btn${m.wide ? ' wide' : ''}" data-set="model" data-val="${m.id}">
      <span>${m.short}</span>
      <small>${m.desc}</small>
    </button>
  `).join('');

  $('liveryGrid').innerHTML = LIVERIES.map((l) => `
    <button type="button" class="livery-btn" data-set="livery" data-val="${l.id}">
      <span class="swatch-dot" style="background:${l.css};"></span>
      <span>${l.label}</span>
    </button>
  `).join('');

  $('finishGrid').innerHTML = FINISHES.map((f) => `
    <button type="button" class="opt-btn" data-set="finish" data-val="${f.id}">${f.label}</button>
  `).join('');

  $('saddleGrid').innerHTML = SADDLES.map((s) => `
    <button type="button" class="opt-btn swatch-pill" data-set="saddle" data-val="${s.id}">
      <i class="mini-dot" style="background:${s.id};"></i>${s.short}
    </button>
  `).join('');

  $('caliperGrid').innerHTML = CALIPERS.map((c) => `
    <button type="button" class="opt-btn${c.hot ? ' hot' : ''}" data-set="caliper" data-val="${c.id}">
      <span>${c.label}</span>
      <small class="price-tag">${c.price ? '+' + formatNTD(c.price) : '原廠'}</small>
    </button>
  `).join('');

  $('discGrid').innerHTML = DISCS.map((d) => `
    <button type="button" class="opt-btn" data-set="disc" data-val="${d.id}">${d.short}</button>
  `).join('');

  $('shockGrid').innerHTML = SHOCKS.map((s) => `
    <button type="button" class="opt-btn" data-set="shock" data-val="${s.id}">
      <span>${s.label}</span>
      <small class="price-tag">${s.price ? '+' + formatNTD(s.price) : '原廠'}</small>
    </button>
  `).join('');

  $('exhaustGrid').innerHTML = EXHAUSTS.map((e) => `
    <button type="button" class="opt-btn" data-set="exhaust" data-val="${e.id}">
      <span>${e.label}</span>
      <small class="price-tag">${e.price ? '+' + formatNTD(e.price) : '原廠'}</small>
    </button>
  `).join('');

  $('rimGrid').innerHTML = RIMS.map((r) => `
    <button type="button" class="opt-btn" data-set="rim" data-val="${r.id}">${r.short}</button>
  `).join('');

  $('tireGrid').innerHTML = TIRES.map((t) => `
    <button type="button" class="opt-btn" data-set="tire" data-val="${t.id}">${t.short}</button>
  `).join('');

  $('mirrorGrid').innerHTML = MIRRORS.map((m) => `
    <button type="button" class="opt-btn" data-set="mirror" data-val="${m.id}">
      <span>${m.label}</span>
      <small class="price-tag">${m.price ? '+' + formatNTD(m.price) : '原廠'}</small>
    </button>
  `).join('');

  $('trimGrid').innerHTML = TRIMS.map((t) => `
    <button type="button" class="opt-btn" data-set="trim" data-val="${t.id}">${t.short}</button>
  `).join('');

  $('gripGrid').innerHTML = GRIPS.map((g) => `
    <button type="button" class="opt-btn" data-set="grip" data-val="${g.id}">${g.short}</button>
  `).join('');

  $('windshieldGrid').innerHTML = WINDSHIELDS.map((w) => `
    <button type="button" class="opt-btn" data-set="windshield" data-val="${w.id}">${w.short}</button>
  `).join('');

  $('rackGrid').innerHTML = RACKS.map((r) => `
    <button type="button" class="opt-btn" data-set="rack" data-val="${r.id}">${r.label}</button>
  `).join('');

  $('stickerGrid').innerHTML = STICKERS.map((s) => `
    <button type="button" class="opt-btn" data-set="sticker" data-val="${s.id}">${s.label}</button>
  `).join('');

  $('underglowGrid').innerHTML = UNDERGLOWS.map((u) => `
    <button type="button" class="opt-btn" data-set="underglow" data-val="${u.id}">${u.label}</button>
  `).join('');

  $('showroomList').innerHTML = SHOWROOMS.map((s) => `
    <button type="button" class="stage-card" data-set="showroom" data-val="${s.id}">
      <strong>${s.icon} ${s.label}</strong>
      <p>${s.desc}</p>
    </button>
  `).join('');

  $('creditText').textContent = CREATOR_CREDIT;
}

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

  // Light theme adaptation for Studio White stage
  document.body.classList.toggle('light-stage', Boolean(stage.light));

  // Top badges
  $('topModelTag').textContent = model.short;
  $('topPriceTag').textContent = formatNTD(total);

  // Icon buttons (clean vector icons that render consistently across iOS/Android/Desktop)
  const iconSoundOn = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
  const iconSoundOff = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
  $('btnSound').classList.toggle('active', !isMuted());
  $('btnSound').setAttribute('aria-pressed', String(!isMuted()));
  $('btnSound').innerHTML = isMuted() ? iconSoundOff : iconSoundOn;
  $('btnSpin').classList.toggle('active', autoSpin);
  $('btnSpin').setAttribute('aria-pressed', String(autoSpin));
  $('garageBadge').textContent = garage.length ? String(garage.length) : '';
  $('garageBadge').classList.toggle('show', garage.length > 0);

  // Camera buttons
  document.querySelectorAll('[data-cam]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cam === activeCam);
  });

  // Tab buttons & panes
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === activeTab);
  });
  document.querySelectorAll('.tab-pane').forEach((pane) => {
    pane.classList.toggle('active', pane.id === `pane-${activeTab}`);
  });

  // All data-set selection buttons
  document.querySelectorAll('[data-set]').forEach((btn) => {
    btn.classList.toggle('active', String(state[btn.dataset.set]) === btn.dataset.val);
  });

  // Toggles
  document.querySelectorAll('[data-toggle]').forEach((row) => {
    const on = Boolean(state[row.dataset.toggle]);
    row.classList.toggle('on', on);
    row.setAttribute('aria-pressed', String(on));
    row.querySelector('.toggle-pill').textContent = on ? 'ON' : 'OFF';
  });

  // Plate input (avoid overwriting while actively focused)
  const plateInput = $('plateInput');
  if (document.activeElement !== plateInput) {
    plateInput.value = state.plate;
  }

  // Spec sheet
  $('specPlate').textContent = state.plate;
  $('spModel').textContent = model.short;
  $('spBrake').textContent = `${cal.short} / ${disc.short}`;
  $('spShock').textContent = shock.short;
  $('spExhaust').textContent = ex.short;
  $('spMirror').textContent = `${mir.short} / ${ws.short}`;
  $('spPaint').textContent = `${liv.short} / ${stage.short}`;
  $('totalPriceOut').textContent = formatNTD(total);

  // Itemized budget breakdown
  $('budgetBreakdown').innerHTML = items.length
    ? items.map((i) => `<div class="bd-row"><span>${i.category} · ${i.label}</span><strong>+${formatNTD(i.price)}</strong></div>`).join('')
    : '<div class="bd-empty">目前為原廠素車配置（NT$ 0）</div>';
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
  if (zenMode) {
    vespaScene.setBottomInset(0);
  } else {
    sheet.refresh();
  }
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
  const ex = findById(EXHAUSTS, state.exhaust);
  showToast(`🔥 ${ex.short} 拉轉爆裂聲浪`);
}

function randomizeBuild() {
  unlockAudio();
  const next = buildRandomState(state);
  commitState(next, { silent: true });
  vespaScene.triggerRev();
  playRev(next.exhaust);
  showToast(`🎲 已生成：${findById(MODELS, next.model).short} · ${findById(LIVERIES, next.livery).short}`);
}

function resetStock() {
  commitState({ ...STOCK_STATE }, { silent: true });
  vespaScene.setCameraPreset('hero', false);
  activeCam = 'hero';
  syncUI();
  showToast('↺ 已重置為原廠素車');
}

async function copyShareLink() {
  const hash = encodeStateToHash(state);
  const shareUrl = `${location.origin}${location.pathname}${hash}`;
  history.replaceState(null, '', hash);
  try {
    await navigator.clipboard.writeText(shareUrl);
    showToast('🔗 已複製專屬改裝連結');
  } catch {
    showToast('已更新網址列連結，可直接複製分享');
  }
  haptic('tap');
}

async function openPosterModal() {
  const modal = $('posterModal');
  const previewWrap = $('posterPreviewWrap');
  modal.classList.add('open');
  previewWrap.innerHTML = '<div class="poster-loading">正在合成 1080×1350 高清海報…</div>';
  $('btnSharePoster').disabled = true;
  $('btnDownloadPoster').disabled = true;

  try {
    if (currentPosterUrl) URL.revokeObjectURL(currentPosterUrl);
    const { blob } = await generatePoster(vespaScene, state);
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
            ${item.thumb ? `<img class="g-thumb" src="${item.thumb}" alt="${escapeHtml(item.name)}" />` : '<div class="g-thumb g-empty">🛵</div>'}
            <div class="g-info">
              <strong>${escapeHtml(item.name)}</strong>
              <small>${modelShort(item.state.model)} · ${escapeHtml(item.state.plate)}</small>
              <span class="g-price">${formatNTD(b)}</span>
            </div>
            <div class="g-actions">
              <button type="button" class="btn-chip primary" data-load-garage="${item.id}">載入</button>
              <button type="button" class="btn-chip danger" data-del-garage="${item.id}" aria-label="刪除">🗑</button>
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

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function openGarageModal() {
  const nameInput = $('garageNameInput');
  nameInput.value = `${findById(MODELS, state.model).short} ${state.plate}`;
  renderGarageList();
  $('garageModal').classList.add('open');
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
  showToast(`💾 已存進車庫：${res.item.name}`);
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
    hint.textContent = '點 Safari 底部分享 ⬆️ →「加入主畫面」全螢幕使用';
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
        $('garageModal').classList.remove('open');
        showToast(`🛵 已載入：${entry.name}`);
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
        $('garageModal').classList.remove('open');
        showToast(`✨ 已套用範本：${preset.name}`);
      }
      return;
    }

    const closeModal = e.target.closest('[data-close-modal]');
    if (closeModal) {
      $(closeModal.dataset.closeModal).classList.remove('open');
    }
  });

  // Close modal when tapping backdrop
  document.querySelectorAll('.modal-backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) bd.classList.remove('open');
    });
  });

  $('plateInput').addEventListener('input', (e) => {
    const cleaned = e.target.value.toUpperCase().replace(/[^A-Z0-9\-\s]/g, '').slice(0, 10);
    if (e.target.value !== cleaned) e.target.value = cleaned;
    state = { ...state, plate: sanitizePlate(cleaned) };
    vespaScene.applyState(state);
    $('specPlate').textContent = state.plate;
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
    showToast(nextMuted ? '🔇 音效已靜音' : '🔊 引擎聲浪已開啟');
  });

  $('btnSpin').addEventListener('click', () => {
    autoSpin = !autoSpin;
    vespaScene.setAutoSpin(autoSpin);
    savePrefs({ autoSpin });
    syncUI();
    showToast(autoSpin ? '⟳ 已開啟展台旋轉' : '⏸ 已暫停展台旋轉');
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
    showToast('📥 已下載 1080×1350 海報 PNG');
  });

  // Escape closes modals / exits zen mode
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
      if (zenMode) setZenMode(false);
    }
  });

  // React to hash changes (same-page share link navigation)
  window.addEventListener('hashchange', () => {
    const next = decodeStateFromHash(window.location.hash);
    if (next) {
      commitState(next, { silent: true });
      showToast('🔗 已套用分享連結改裝配置');
    }
  });
}

// Register Service Worker for offline PWA support
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    return;
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((err) => {
      console.warn('SW register failed:', err);
    });
  });
}

// Boot
renderControls();
vespaScene.applyState(state);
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
  isAutoSpin: () => autoSpin
};
