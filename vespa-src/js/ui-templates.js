// Build-time prerender of the option grids and default texts (used by tools/build-vespa.mjs only).
// Keeps exact attribute order `type="button" class="..." data-set="..." data-val="..."` for test/vespa-build.test.mjs.
import {
  CALIPERS, CAMERAS, CREATOR_CREDIT, DEFAULT_STATE, DISCS, EXHAUSTS, FINISHES, GRIPS, LIVERIES,
  MIRRORS, MODELS, RACKS, RIMS, SADDLES, SHOCKS, SHOWROOMS, STICKERS, TIRES, TRIMS, UNDERGLOWS,
  WINDSHIELDS, calcBudget, findById, formatNTD
} from './config.js';
import {
  ICON_CAMERA, ICON_CHECK, ICON_CLOSE, ICON_DOWNLOAD, ICON_EYE, ICON_GARAGE, ICON_LINK,
  ICON_RESET, ICON_REV, ICON_SAVE, ICON_SHARE, ICON_SHUFFLE, ICON_SOUND_ON, ICON_SPIN, STAGE_ICONS
} from './icons.js';
import { escapeHtml as esc, renderBudgetBreakdown } from './markup.js';

const DEFAULT_CAMERA = 'hero';

function option(state, key, item, className, inner, extra = '') {
  const active = String(state[key]) === String(item.id) ? ' active' : '';
  return `<button type="button" class="${className}${active}" data-set="${key}" data-val="${esc(item.id)}"${extra}>${inner}</button>`;
}

const pills = (state, key, list, text) =>
  list.map((item) => option(state, key, item, 'opt-btn', esc(text(item)))).join('');

// Apple Inset Grouped List rows: label left, tabular price + checkmark right.
const listRows = (state, key, list) =>
  list.map((item) => option(
    state, key, item, 'list-opt',
    `<span class="lo-label">${esc(item.label)}</span><span class="lo-meta"><span class="lo-price">${item.price ? '+' + formatNTD(item.price) : '標配'}</span><span class="lo-check">${ICON_CHECK}</span></span>`
  )).join('');

export function renderGrids(state = DEFAULT_STATE) {
  return {
    camBar: CAMERAS.map((c) =>
      `<button type="button" class="cam-btn${c.id === DEFAULT_CAMERA ? ' active' : ''}" data-cam="${esc(c.id)}">${esc(c.label)}</button>`
    ).join(''),

    modelGrid: MODELS.map((m) => option(
      state, 'model', m,
      `model-btn${m.wide ? ' wide' : ''}`,
      `<span class="mb-name">${esc(m.short)}</span><small>${esc(m.desc)}</small>`
    )).join(''),

    // Apple Store circular paint swatches
    liveryGrid: LIVERIES.map((l) => option(
      state, 'livery', l, 'livery-swatch',
      `<span class="swatch-ball" style="background:${esc(l.css)};"></span>`,
      ` aria-label="${esc(l.label)}" title="${esc(l.label)}"`
    )).join(''),

    finishGrid: pills(state, 'finish', FINISHES, (f) => f.label),

    saddleGrid: SADDLES.map((s) => option(
      state, 'saddle', s, 'opt-btn swatch-pill',
      `<i class="mini-dot" style="background:${esc(s.id)};"></i>${esc(s.short)}`
    )).join(''),

    caliperGrid: listRows(state, 'caliper', CALIPERS),
    discGrid: pills(state, 'disc', DISCS, (d) => d.short),
    shockGrid: listRows(state, 'shock', SHOCKS),
    exhaustGrid: listRows(state, 'exhaust', EXHAUSTS),
    rimGrid: pills(state, 'rim', RIMS, (r) => r.short),
    tireGrid: pills(state, 'tire', TIRES, (t) => t.short),
    mirrorGrid: listRows(state, 'mirror', MIRRORS),
    trimGrid: pills(state, 'trim', TRIMS, (t) => t.short),
    gripGrid: pills(state, 'grip', GRIPS, (g) => g.short),
    windshieldGrid: pills(state, 'windshield', WINDSHIELDS, (w) => w.short),
    rackGrid: pills(state, 'rack', RACKS, (r) => r.label),
    stickerGrid: pills(state, 'sticker', STICKERS, (s) => s.label),
    underglowGrid: pills(state, 'underglow', UNDERGLOWS, (u) => u.label),

    showroomList: SHOWROOMS.map((s) => option(
      state, 'showroom', s, 'stage-card',
      `<span class="sc-icon">${STAGE_ICONS[s.icon] || ''}</span><strong>${esc(s.label)}</strong><p>${esc(s.desc)}</p>`
    )).join(''),

    budgetBreakdown: renderBudgetBreakdown(calcBudget(state).items)
  };
}

export function renderDefaults(state = DEFAULT_STATE) {
  const short = (list, id) => esc(findById(list, id).short);
  return {
    model: short(MODELS, state.model),
    livery: esc(findById(LIVERIES, state.livery).label),
    total: esc(formatNTD(calcBudget(state).total)),
    plate: esc(state.plate),
    brake: `${short(CALIPERS, state.caliper)} / ${short(DISCS, state.disc)}`,
    shock: short(SHOCKS, state.shock),
    exhaust: short(EXHAUSTS, state.exhaust),
    mirror: `${short(MIRRORS, state.mirror)} / ${short(WINDSHIELDS, state.windshield)}`,
    paint: `${short(LIVERIES, state.livery)} / ${short(SHOWROOMS, state.showroom)}`,
    credit: esc(CREATOR_CREDIT),
    eyeIcon: ICON_EYE,
    soundIcon: ICON_SOUND_ON,
    spinIcon: ICON_SPIN,
    garageIcon: ICON_GARAGE,
    shuffleIcon: ICON_SHUFFLE,
    revIcon: ICON_REV,
    cameraIcon: ICON_CAMERA,
    shareIcon: ICON_SHARE,
    downloadIcon: ICON_DOWNLOAD,
    linkIcon: ICON_LINK,
    resetIcon: ICON_RESET,
    saveIcon: ICON_SAVE,
    closeIcon: ICON_CLOSE
  };
}
