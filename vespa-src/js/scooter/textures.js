// Every texture is drawn on a canvas at runtime: no image downloads, everything works offline.
import * as THREE from 'three';
import { PAINT_X, PAINT_Y } from './geo.js';

export const PRIDE = ['#e5232b', '#ff8a1f', '#ffd91a', '#12964b', '#2050c8', '#7a2a94'];

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function canvasTexture(canvas, { srgb = true, repeat = null, aniso = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(...repeat);
  }
  return tex;
}

export function whiteTexture() {
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// The stripe path in bike space (metres): across the legshield, under the floor, up over the cowl.
const STRIPE_PATH = [[1.10, 0.640], [0.62, 0.628], [0.44, 0.560], [0.30, 0.400], [0.14, 0.262], [-0.02, 0.236], [-0.20, 0.300], [-0.42, 0.424], [-0.66, 0.560], [-0.86, 0.668], [-1.10, 0.780]];

export function paintTexture(livery, graphic, size = 2048) {
  const W = size;
  const H = size / 2;
  const [c, ctx] = makeCanvas(W, H);
  const px = (x) => ((x - PAINT_X[0]) / (PAINT_X[1] - PAINT_X[0])) * W;
  const py = (y) => H - ((y - PAINT_Y[0]) / (PAINT_Y[1] - PAINT_Y[0])) * H;
  const unit = W / (PAINT_X[1] - PAINT_X[0]);

  if (graphic === 'fade') {
    // Front to back spectrum on a slight diagonal, so tall panels show the change too.
    const g = ctx.createLinearGradient(px(0.70), py(0.95), px(-0.95), py(0.35));
    const cols = livery.colors;
    cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = livery.base;
    ctx.fillRect(0, 0, W, H);
  }

  if (graphic === 'stripe') {
    const curve = new THREE.CatmullRomCurve3(STRIPE_PATH.map(([x, y]) => new THREE.Vector3(x, y, 0)));
    const pts = curve.getSpacedPoints(160);
    const cols = livery.stripes;
    const w = 0.132 / cols.length;
    ctx.lineJoin = 'round';
    cols.forEach((col, i) => {
      const off = (i - (cols.length - 1) / 2) * w;
      ctx.beginPath();
      pts.forEach((p, k) => {
        const a = pts[Math.max(0, k - 1)];
        const b = pts[Math.min(pts.length - 1, k + 1)];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const l = Math.hypot(dx, dy) || 1;
        // Path runs front to back, so the first colour ends up on top.
        const x = px(p.x + (dy / l) * -off);
        const y = py(p.y + (dx / l) * off);
        if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      });
      ctx.strokeStyle = col;
      ctx.lineWidth = w * unit * 1.03;
      ctx.stroke();
    });
  }
  return canvasTexture(c, { aniso: 8 });
}

export function titaniumTexture() {
  const [c, ctx] = makeCanvas(256, 64);
  const g = ctx.createLinearGradient(0, 0, 0, 64);
  [['#d9c9a4', 0], ['#e0a94a', 0.24], ['#c0568e', 0.44], ['#7a4fd0', 0.58], ['#3a7fe0', 0.74], ['#5cc7dc', 0.88], ['#d8dfe4', 1]].forEach(([col, t]) => g.addColorStop(t, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 64);
  return canvasTexture(c);
}

export function carbonTexture() {
  const [c, ctx] = makeCanvas(64, 64);
  ctx.fillStyle = '#15161a';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const up = (x + y) % 4 < 2;
    const g = up ? ctx.createLinearGradient(x * 16, 0, x * 16 + 16, 0) : ctx.createLinearGradient(0, y * 16, 0, y * 16 + 16);
    g.addColorStop(0, '#1c1d22');
    g.addColorStop(0.5, up ? '#4a4c55' : '#34363d');
    g.addColorStop(1, '#1c1d22');
    ctx.fillStyle = g;
    ctx.fillRect(x * 16, y * 16, 16, 16);
  }
  return canvasTexture(c, { repeat: [14, 10] });
}

export function dialTexture(fontFamily) {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  const m = S / 2;
  ctx.fillStyle = '#fbf6ea';
  ctx.beginPath(); ctx.arc(m, m, m, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#231a2c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI * 0.75 + (i / 24) * Math.PI * 1.5;
    const big = i % 4 === 0;
    ctx.strokeStyle = i >= 20 ? '#e5232b' : '#231a2c';
    ctx.lineWidth = big ? 5 : 2.5;
    ctx.beginPath();
    ctx.moveTo(m + Math.cos(a) * m * (big ? 0.76 : 0.83), m + Math.sin(a) * m * (big ? 0.76 : 0.83));
    ctx.lineTo(m + Math.cos(a) * m * 0.92, m + Math.sin(a) * m * 0.92);
    ctx.stroke();
    if (big) {
      ctx.font = `600 22px ${fontFamily}`;
      ctx.fillText(String(i * 5), m + Math.cos(a) * m * 0.56, m + Math.sin(a) * m * 0.56);
    }
  }
  const na = Math.PI * 0.75;
  ctx.strokeStyle = '#e5232b';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(m, m); ctx.lineTo(m + Math.cos(na) * m * 0.74, m + Math.sin(na) * m * 0.74); ctx.stroke();
  ctx.fillStyle = '#231a2c';
  ctx.beginPath(); ctx.arc(m, m, 13, 0, Math.PI * 2); ctx.fill();
  return canvasTexture(c);
}

export function stickerTexture(text, livery, display) {
  const [c, ctx] = makeCanvas(1024, 256);
  ctx.clearRect(0, 0, 1024, 256);
  let size = 168;
  ctx.font = `${size}px ${display}`;
  const w = ctx.measureText(text).width;
  if (w > 940) size *= 940 / w;
  ctx.font = `${size}px ${display}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 34;
  ctx.strokeText(text, 512, 134);
  ctx.fillStyle = livery.ink;
  ctx.fillText(text, 512, 134);
  return canvasTexture(c);
}

export function badgeTexture(display) {
  const [c, ctx] = makeCanvas(512, 224);
  ctx.font = `176px ${display}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Pride', 256, 120);
  return canvasTexture(c);
}

export function plateTexture(text) {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#fdfdfb';
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(0, 0, 512, 256, 26) : ctx.rect(0, 0, 512, 256); ctx.fill();
  PRIDE.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(34 + i * 74, 210, 74, 18); });
  ctx.strokeStyle = '#1b1620';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(13, 13, 486, 230, 18) : ctx.rect(13, 13, 486, 230); ctx.stroke();
  let size = 118;
  const face = '"DIN Alternate", "Roboto Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  ctx.font = `700 ${size}px ${face}`;
  const w = ctx.measureText(text).width;
  if (w > 430) size *= 430 / w;
  ctx.font = `700 ${size}px ${face}`;
  ctx.fillStyle = '#1b1620';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text || 'PRIDE-946', 256, 116);
  return canvasTexture(c);
}

export function flagTexture() {
  const [c, ctx] = makeCanvas(256, 192);
  PRIDE.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(0, i * 32, 256, 32); });
  return canvasTexture(c);
}

// Soft contact shadow: two wheel pools plus the body mass.
export function contactTexture() {
  const [c, ctx] = makeCanvas(512, 256);
  const blob = (x, y, rx, ry, a) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(0,0,0,${a})`);
    g.addColorStop(0.45, `rgba(0,0,0,${a * 0.52})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  };
  // 512 px spans 2.8 m along x, 256 px spans 1.4 m along z
  const X = (m) => 256 + (m / 2.8) * 512;
  blob(X(0), 128, 200, 84, 0.42);
  blob(X(-0.1), 128, 130, 50, 0.38);
  blob(X(-0.66), 128, 46, 22, 0.85);
  blob(X(0.72), 128, 42, 20, 0.85);
  return canvasTexture(c);
}

export function glowTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.16, 'rgba(255,255,255,0.62)');
  g.addColorStop(0.42, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return canvasTexture(c);
}
