// DOM overlays drawn on top of the stage: exploded-view callouts and the test-ride instruments.
import * as CONFIG from './config.js';

const { PARTS, findById } = CONFIG;
const $ = (id) => document.getElementById(id);

export function optionLabel(partId, state) {
  const p = PARTS[partId];
  if (!p.list) return '';
  const item = findById(CONFIG[p.list], state[p.key]);
  return item.short || item.label;
}

/* Labels line up in a column on each side of the scooter, joined to their part by a line. */
export function createCallouts(onPick) {
  const box = $('callouts');
  const svg = $('callLines');
  const nodes = new Map();
  let names = {};

  function node(id) {
    let n = nodes.get(id);
    if (!n) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'callout';
      el.innerHTML = '<b></b><span></span>';
      el.addEventListener('click', () => onPick(id));
      box.append(el);
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '3.5');
      svg.append(line, dot);
      n = { el, line, dot, w: 0, h: 0 };
      nodes.set(id, n);
    }
    return n;
  }

  return {
    setState(state) {
      names = {};
      for (const id of Object.keys(PARTS)) names[id] = optionLabel(id, state);
      for (const [id, n] of nodes) paint(id, n);
    },
    update(list, view) {
      if (!list) {
        box.style.display = svg.style.display = 'none';
        return;
      }
      box.style.display = svg.style.display = '';
      box.style.opacity = svg.style.opacity = String(view.k);
      const narrow = view.w < 700;
      const shown = narrow ? list.filter((l) => !['disc', 'shield'].includes(l.id)) : list;
      for (const [id, n] of nodes) {
        const on = shown.some((l) => l.id === id);
        n.el.style.display = n.line.style.display = n.dot.style.display = on ? '' : 'none';
      }
      const midX = shown.reduce((a, l) => a + l.x, 0) / shown.length;
      const sides = { L: [], R: [] };
      for (const l of [...shown].sort((a, b) => a.x - b.x)) (l.x < midX ? sides.L : sides.R).push(l);
      const top = narrow ? 122 : 158;
      const bottom = view.h - (narrow ? 40 : 60);
      for (const side of ['L', 'R']) {
        const col = sides[side].sort((a, b) => a.y - b.y);
        for (const l of col) {
          const n = node(l.id);
          if (!n.w) paint(l.id, n);
          l.n = n;
        }
        // Keep each label near its part, then push overlapping neighbours apart.
        const gap = narrow ? 8 : 12;
        let y = top;
        for (const l of col) { l.ty = Math.max(y, l.y - l.n.h / 2); y = l.ty + l.n.h + gap; }
        let limit = bottom;
        for (const l of [...col].reverse()) { l.ty = Math.min(l.ty, limit - l.n.h); limit = l.ty - gap; }
        const inset = narrow ? 8 : Math.max(36, view.w * 0.13);
        for (const l of col) {
          const { el, line, dot, w, h } = l.n;
          const x = side === 'L' ? inset : view.w - inset - w;
          el.style.transform = `translate(${x.toFixed(1)}px, ${l.ty.toFixed(1)}px)`;
          const ex = side === 'L' ? x + w : x;
          const ey = l.ty + h / 2;
          const kx = side === 'L' ? Math.min(ex + 14, l.x) : Math.max(ex - 14, l.x);
          line.setAttribute('points', `${ex},${ey} ${kx},${ey} ${l.x.toFixed(1)},${l.y.toFixed(1)}`);
          dot.setAttribute('cx', l.x.toFixed(1));
          dot.setAttribute('cy', l.y.toFixed(1));
        }
      }
    }
  };

  function paint(id, n) {
    n.el.firstChild.textContent = PARTS[id].label;
    n.el.lastChild.textContent = names[id] || '';
    n.el.style.display = '';
    const r = n.el.getBoundingClientRect();
    n.w = r.width;
    n.h = r.height;
  }
}

/* Speedometer and score */
export function createRideHud() {
  const DIAL_MAX = 140;
  const ticks = $('spTicks');
  let html = '';
  for (let v = 0; v <= DIAL_MAX; v += 5) {
    const a = ((v / DIAL_MAX) * 270 - 225) * (Math.PI / 180);
    const major = v % 20 === 0;
    const p = (r) => `${(100 + Math.cos(a) * r).toFixed(1)}" y#="${(100 + Math.sin(a) * r).toFixed(1)}`;
    const [x1, x2] = [p(major ? 70 : 76), p(84)];
    html += `<line class="${major ? 'major' : ''}${v >= 110 ? ' hot' : ''}" x1="${x1.replace('y#', 'y1')}" x2="${x2.replace('y#', 'y2')}"/>`;
    if (major && v > 0 && v < DIAL_MAX) html += `<text x="${(100 + Math.cos(a) * 55).toFixed(1)}" y="${(100 + Math.sin(a) * 55).toFixed(1)}">${v}</text>`;
  }
  ticks.innerHTML = html;
  const needle = $('spNeedle');
  const speed = $('rideSpeed');
  const dist = $('rideDist');
  const hearts = $('rideHearts');
  const score = document.querySelector('.ride-score');
  const tip = $('rideTip');
  let shown = '';
  let shownDist = '';
  return {
    reset(text) {
      hearts.textContent = '0';
      tip.textContent = text;
      tip.classList.remove('gone');
    },
    hideTip() { tip.classList.add('gone'); },
    heart(n) {
      hearts.textContent = String(n);
      score.classList.remove('bump');
      void score.offsetWidth;
      score.classList.add('bump');
    },
    update(st) {
      const s = String(Math.round(st.speed));
      if (s !== shown) { shown = s; speed.textContent = s; }
      needle.style.transform = `rotate(${(Math.min(DIAL_MAX, st.speed) / DIAL_MAX) * 270 - 135}deg)`;
      const d = formatDistance(st.dist);
      if (d !== shownDist) { shownDist = d; dist.textContent = d; }
    }
  };
}

export const formatDistance = (m) => (m < 1000 ? `${Math.floor(m / 10) * 10} m` : `${(m / 1000).toFixed(2)} km`);
