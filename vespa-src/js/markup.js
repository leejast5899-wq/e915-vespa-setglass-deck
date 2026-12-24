// Small HTML helpers shared by the runtime (app.js) and the build-time prerender (ui-templates.js).
import { formatNTD } from './config.js';

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ENTITIES[ch]);
}

// Itemized budget rows for the spec sheet (items come from calcBudget in config.js).
export function renderBudgetBreakdown(items) {
  return items.length
    ? items.map((i) => `<div class="bd-row"><span>${i.category}　${i.label}</span><strong>+${formatNTD(i.price)}</strong></div>`).join('')
    : '<div class="bd-empty">目前是原廠配置，沒有加價項目。</div>';
}

// The chip is a real sample: base coat with the livery's own stripes across it.
export function chipBackground(l) {
  const w = 42 / l.stripes.length;
  const stops = l.stripes.map((c, i) => `${c} ${(29 + i * w).toFixed(1)}% ${(29 + (i + 1) * w).toFixed(1)}%`).join(',');
  return `linear-gradient(118deg,${l.base} 29%,${stops},${l.base} 71%)`;
}
