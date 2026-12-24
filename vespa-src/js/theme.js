// Page colours are derived from the paint and the showroom.
import { LIVERIES, SHOWROOMS, findById } from './config.js';

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => {
  const x = hex(a);
  const y = hex(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const alpha = (c, a) => `rgba(${hex(c).join(', ')}, ${a})`;

const FIXED = {
  ximen: { stage: '#1a1038', ink: '#ffe9f6', paper: '#21153f', card: '#2f2056', cta: '#ff4f9f', ctaInk: '#25062a', over: '#ffffff', scrim: 'rgba(14, 8, 34, 0.86)' },
  crosswalk: { stage: '#dcecf8', ink: '#16264f', paper: '#f3f8fc', card: '#ffffff', cta: '#16264f', ctaInk: '#ffffff', over: '#16264f', scrim: 'rgba(236, 245, 252, 0.86)' },
  sunset: { stage: '#3b1c4a', ink: '#ffeede', paper: '#42204f', card: '#573064', cta: '#ffb46b', ctaInk: '#3a1230', over: '#4a1440', scrim: 'rgba(255, 190, 150, 0.0)' }
};

export function themeFor(state) {
  const livery = findById(LIVERIES, state.livery);
  const light = Boolean(findById(SHOWROOMS, state.showroom).light);
  const t = FIXED[state.showroom] || {
    stage: livery.stage, ink: livery.ink, paper: mix(livery.stage, '#ffffff', 0.80), card: '#ffffff', cta: livery.ink, ctaInk: '#ffffff'
  };
  return { ...t, light };
}

export function applyTheme(state) {
  const t = themeFor(state);
  const s = document.body.style;
  s.setProperty('--stage', t.stage);
  s.setProperty('--ink', t.ink);
  s.setProperty('--paper', t.paper);
  s.setProperty('--card', t.card);
  s.setProperty('--cta', t.cta);
  s.setProperty('--cta-ink', t.ctaInk);
  // Text that sits directly on the picture
  s.setProperty('--over', t.over || t.ink);
  s.setProperty('--scrim', t.scrim || 'transparent');
  s.setProperty('--studio', findById(LIVERIES, state.livery).stage);
  s.setProperty('--soft', alpha(t.ink, t.light ? 0.74 : 0.78));
  s.setProperty('--line', alpha(t.ink, t.light ? 0.18 : 0.24));
  s.setProperty('--tint', alpha(t.ink, t.light ? 0.08 : 0.12));
  s.setProperty('--float', t.light ? 'rgba(255, 255, 255, 0.84)' : alpha(t.card, 0.90));
  document.body.classList.toggle('light-stage', t.light);
  const meta = document.getElementById('themeColorMeta');
  if (meta) meta.content = t.stage;
  return t;
}
