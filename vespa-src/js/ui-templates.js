// Build-time prerender of the option grids and default texts (used by tools/build-vespa.mjs only).
// Keeps exact attribute order `type="button" class="..." data-set="..." data-val="..."` for test/vespa-build.test.mjs.
import {
  CALIPERS, CAMERAS, CREATOR_CREDIT, DEFAULT_STATE, DISCS, EXHAUSTS, FINISHES, GRAPHICS, GRIPS, LIVERIES,
  MIRRORS, MODELS, RACKS, RIMS, SADDLES, SHOCKS, SHOWROOMS, STICKERS, TIRES, TRIMS, UNDERGLOWS,
  WINDSHIELDS, calcBudget, findById, formatNTD
} from './config.js';
import * as ICONS from './icons.js';
import { chipBackground, escapeHtml as esc, renderBudgetBreakdown } from './markup.js';

const DEFAULT_CAMERA = 'hero';

function option(state, key, item, className, inner, extra = '') {
  const active = String(state[key]) === String(item.id) ? ' active' : '';
  return `<button type="button" class="${className}${active}" data-set="${key}" data-val="${esc(item.id)}"${extra}>${inner}</button>`;
}

const pills = (state, key, list, text) =>
  list.map((item) => option(state, key, item, 'opt-btn', esc(text(item)))).join('');

const listRows = (state, key, list) =>
  list.map((item) => option(
    state, key, item, 'list-opt',
    `<span class="lo-check">${ICONS.ICON_CHECK}</span><span class="lo-label">${esc(item.label)}</span><span class="lo-price">${item.price ? '+' + formatNTD(item.price) : '標配'}</span>`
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

    liveryGrid: LIVERIES.map((l) => option(
      state, 'livery', l, 'paint-chip',
      `<span class="chip-face" style="background:${esc(chipBackground(l))}"></span><span class="chip-name">${esc(l.short)}</span>`
    )).join(''),

    graphicGrid: pills(state, 'graphic', GRAPHICS, (g) => g.short),
    finishGrid: pills(state, 'finish', FINISHES, (f) => f.label),

    saddleGrid: SADDLES.map((s) => option(
      state, 'saddle', s, 'opt-btn swatch-pill',
      `<i class="mini-dot" style="background:${esc(s.id)}"></i>${esc(s.short)}`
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
      `<span class="sc-view" data-view="${esc(s.id)}"></span><strong>${esc(s.label)}</strong><small>${esc(s.desc)}</small>`
    )).join(''),

    budgetBreakdown: renderBudgetBreakdown(calcBudget(state).items)
  };
}

export function renderDefaults(state = DEFAULT_STATE) {
  const short = (list, id) => esc(findById(list, id).short);
  const icons = Object.fromEntries(Object.entries(ICONS).map(([k, v]) => [
    k.replace(/^ICON_/, '').toLowerCase().replace(/_(\w)/g, (_, c) => c.toUpperCase()) + 'Icon', v
  ]));
  return {
    model: short(MODELS, state.model),
    livery: esc(findById(LIVERIES, state.livery).label),
    total: esc(formatNTD(calcBudget(state).total)),
    plate: esc(state.plate),
    credit: esc(CREATOR_CREDIT),
    ...icons
  };
}
