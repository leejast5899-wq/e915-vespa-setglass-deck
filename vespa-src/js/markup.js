// Small HTML helpers shared by the runtime (app.js) and the build-time prerender (ui-templates.js).
import { formatNTD } from './config.js';

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ENTITIES[ch]);
}

// Itemized budget rows for the spec sheet (items come from calcBudget in config.js).
export function renderBudgetBreakdown(items) {
  return items.length
    ? items.map((i) => `<div class="bd-row"><span>${i.category} · ${i.label}</span><strong>+${formatNTD(i.price)}</strong></div>`).join('')
    : '<div class="bd-empty">目前為原廠素車配置（NT$ 0）</div>';
}
