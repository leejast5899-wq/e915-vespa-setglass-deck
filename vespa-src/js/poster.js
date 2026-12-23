// 1080x1350 (4:5) Apple Product-Sheet style Build Spec Card + native Web Share helper.
import {
  CREATOR_CREDIT, CALIPERS, DISCS, EXHAUSTS, LIVERIES, MIRRORS,
  MODELS, SHOCKS, SHOWROOMS, WINDSHIELDS, calcBudget, findById, formatNTD
} from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function generatePoster(vespaScene, state) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const model = findById(MODELS, state.model);
  const liv = findById(LIVERIES, state.livery);
  const cal = findById(CALIPERS, state.caliper);
  const disc = findById(DISCS, state.disc);
  const shock = findById(SHOCKS, state.shock);
  const ex = findById(EXHAUSTS, state.exhaust);
  const mir = findById(MIRRORS, state.mirror);
  const ws = findById(WINDSHIELDS, state.windshield);
  const stage = findById(SHOWROOMS, state.showroom);
  const { total } = calcBudget(state);
  const isLight = Boolean(stage.light);

  // Adaptive Apple palette: Minimal White or Pro Graphite
  const palette = isLight ? {
    bg: '#f5f5f7',
    card: '#ffffff',
    frameBg: '#f0f1f4',
    textMain: '#1d1d1f',
    textSub: '#515154',
    textMuted: '#86868b',
    sep: 'rgba(0, 0, 0, 0.08)',
    accent: '#0071e3',
    pillBg: 'rgba(255, 255, 255, 0.86)',
    pillInk: '#1d1d1f',
    plateBg: '#f5f5f7',
    plateBorder: 'rgba(0, 0, 0, 0.14)',
    shadow: 'rgba(0, 0, 0, 0.08)'
  } : {
    bg: '#0b0b0d',
    card: '#1c1c1e',
    frameBg: '#121214',
    textMain: '#f5f5f7',
    textSub: '#aeaeb2',
    textMuted: '#8e8e93',
    sep: 'rgba(255, 255, 255, 0.10)',
    accent: '#0a84ff',
    pillBg: 'rgba(28, 28, 30, 0.82)',
    pillInk: '#f5f5f7',
    plateBg: '#2c2c2e',
    plateBorder: 'rgba(255, 255, 255, 0.16)',
    shadow: 'rgba(0, 0, 0, 0.45)'
  };

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  // Hair-thin Pride signature bar at top
  const pride = ctx.createLinearGradient(0, 0, W, 0);
  pride.addColorStop(0, '#ff3b5c');
  pride.addColorStop(0.2, '#ff9500');
  pride.addColorStop(0.4, '#ffcc00');
  pride.addColorStop(0.6, '#34c759');
  pride.addColorStop(0.8, '#007aff');
  pride.addColorStop(1, '#af52de');
  ctx.fillStyle = pride;
  ctx.fillRect(0, 0, W, 8);

  // Clean header
  ctx.fillStyle = palette.textMuted;
  ctx.font = '600 20px -apple-system, "PingFang TC", sans-serif';
  ctx.fillText('VESPA PRIDE 3D  ·  SPECIFICATION', 68, 86);

  ctx.fillStyle = palette.textMain;
  ctx.font = '700 54px -apple-system, "PingFang TC", sans-serif';
  ctx.fillText(model.short, 68, 148);

  ctx.fillStyle = palette.textSub;
  ctx.font = '500 26px -apple-system, "PingFang TC", sans-serif';
  ctx.fillText(liv.label, 68, 190);

  // Livery color ball on top-right
  const bx = 978;
  const by = 122;
  ctx.save();
  ctx.beginPath();
  ctx.arc(bx, by, 30, 0, Math.PI * 2);
  ctx.fillStyle = palette.card;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.sep;
  ctx.stroke();

  const swGrad = ctx.createLinearGradient(bx - 22, by - 22, bx + 22, by + 22);
  liv.colors.forEach((col, i) => swGrad.addColorStop(i / Math.max(1, liv.colors.length - 1), col));
  ctx.beginPath();
  ctx.arc(bx, by, 22, 0, Math.PI * 2);
  ctx.fillStyle = swGrad;
  ctx.fill();
  ctx.restore();

  // Centered 3D hero photo frame
  const fx = 60;
  const fy = 228;
  const fw = 960;
  const fh = 600;
  const snap = vespaScene.captureFrame(fw, fh);

  ctx.save();
  ctx.shadowColor = palette.shadow;
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, fx, fy, fw, fh, 32);
  ctx.fillStyle = palette.frameBg;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, fx, fy, fw, fh, 32);
  ctx.clip();
  ctx.drawImage(snap, fx, fy, fw, fh);
  ctx.restore();

  roundRect(ctx, fx, fy, fw, fh, 32);
  ctx.strokeStyle = palette.sep;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Clean stage pill (no emoji)
  ctx.save();
  ctx.font = '600 20px -apple-system, "PingFang TC", sans-serif';
  const tw = ctx.measureText(stage.short).width;
  roundRect(ctx, fx + 24, fy + 24, tw + 40, 42, 21);
  ctx.fillStyle = palette.pillBg;
  ctx.fill();
  ctx.strokeStyle = palette.sep;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = palette.pillInk;
  ctx.fillText(stage.short, fx + 44, fy + 52);
  ctx.restore();

  // Single white/graphite specification sheet card
  const cx = 60;
  const cy = 860;
  const cw = 960;
  const ch = 408;

  ctx.save();
  ctx.shadowColor = palette.shadow;
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, cx, cy, cw, ch, 28);
  ctx.fillStyle = palette.card;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, cx, cy, cw, ch, 28);
  ctx.strokeStyle = palette.sep;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const specs = [
    ['BRAKES', `${cal.short} / ${disc.short}`],
    ['SUSPENSION', shock.short],
    ['EXHAUST', ex.short],
    ['COCKPIT', `${mir.short} / ${ws.short}`]
  ];

  // 2x2 clean hairline spec grid
  const colW = cw / 2;
  specs.forEach(([k, v], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const tx = cx + 44 + col * colW;
    const ty = cy + 66 + row * 110;
    ctx.fillStyle = palette.textMuted;
    ctx.font = '600 17px -apple-system, "PingFang TC", sans-serif';
    ctx.fillText(k, tx, ty);
    ctx.fillStyle = palette.textMain;
    ctx.font = '700 28px -apple-system, "PingFang TC", sans-serif';
    ctx.fillText(v, tx, ty + 38);
  });

  // Subtle hairline dividers
  ctx.strokeStyle = palette.sep;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx + 44, cy + 136);
  ctx.lineTo(cx + cw - 44, cy + 136);
  ctx.moveTo(cx + colW, cy + 36);
  ctx.lineTo(cx + colW, cy + 236);
  ctx.moveTo(cx + 44, cy + 252);
  ctx.lineTo(cx + cw - 44, cy + 252);
  ctx.stroke();

  // Bottom bar: Plate badge left, Total Budget right
  const py = cy + 286;
  ctx.font = '700 26px "SF Mono", Menlo, monospace';
  const pw = Math.max(190, ctx.measureText(state.plate).width + 52);
  roundRect(ctx, cx + 44, py, pw, 72, 16);
  ctx.fillStyle = palette.plateBg;
  ctx.fill();
  ctx.strokeStyle = palette.plateBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = palette.textMain;
  ctx.textAlign = 'center';
  ctx.fillText(state.plate, cx + 44 + pw / 2, py + 45);

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.textMuted;
  ctx.font = '600 18px -apple-system, "PingFang TC", sans-serif';
  ctx.fillText('預估改裝總計', cx + cw - 44, py + 24);
  ctx.fillStyle = palette.accent;
  ctx.font = '700 44px -apple-system, "SF Pro Display", "SF Mono", sans-serif';
  ctx.fillText(formatNTD(total), cx + cw - 44, py + 68);
  ctx.textAlign = 'left';

  // Subtle footer credit
  ctx.fillStyle = palette.textMuted;
  ctx.font = '500 19px -apple-system, "PingFang TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${CREATOR_CREDIT}  ·  ${new Date().toISOString().slice(0, 10)}`, W / 2, 1316);
  ctx.textAlign = 'left';

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  return { blob, width: W, height: H };
}

export async function sharePoster(blob, plate) {
  const filename = `Vespa_Pride_3D_${plate}.png`;
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({
      title: `Vespa Pride 3D — ${plate}`,
      text: `我的 Vespa Pride 3D 改裝車牌 ${plate}`,
      files: [file]
    });
    return true;
  }
  return false;
}

export function downloadPoster(blob, plate) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.download = `Vespa_Pride_3D_${plate}.png`;
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
