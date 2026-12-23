// 1080x1350 (4:5 IG-ready) Build Spec Poster generator + native Web Share helper.
import {
  APP_TITLE, CREATOR_CREDIT, CALIPERS, DISCS, EXHAUSTS, LIVERIES, MIRRORS,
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

  // Rich night gradient background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#140c2b');
  bg.addColorStop(0.5, '#0c081a');
  bg.addColorStop(1, '#09111f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Ambient aura glows
  const g1 = ctx.createRadialGradient(200, 260, 20, 200, 260, 420);
  g1.addColorStop(0, 'rgba(255, 59, 141, 0.28)');
  g1.addColorStop(1, 'rgba(255, 59, 141, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createRadialGradient(880, 920, 20, 880, 920, 440);
  g2.addColorStop(0, 'rgba(34, 211, 238, 0.22)');
  g2.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // Top pride ribbon
  const pride = ctx.createLinearGradient(0, 0, W, 0);
  pride.addColorStop(0, '#ff3b5c');
  pride.addColorStop(0.2, '#ff8a3d');
  pride.addColorStop(0.4, '#ffd43b');
  pride.addColorStop(0.6, '#34d399');
  pride.addColorStop(0.8, '#38bdf8');
  pride.addColorStop(1, '#a855f7');
  ctx.fillStyle = pride;
  ctx.fillRect(0, 0, W, 14);

  // Header
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 22px -apple-system, "PingFang TC", sans-serif';
  ctx.fillText('TAIPEI PRIDE CUSTOM BUILD SHEET', 64, 78);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 48px -apple-system, "PingFang TC", sans-serif';
  ctx.fillText(APP_TITLE, 64, 134);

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

  // Model subtitle
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 28px -apple-system, "PingFang TC", sans-serif';
  ctx.fillText(model.label, 64, 180);

  // Simulated License Plate on top-right
  const px = 768;
  const py = 74;
  const pw = 248;
  const ph = 112;
  ctx.save();
  roundRect(ctx, px, py, pw, ph, 16);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = pride;
  ctx.fillRect(px, py, pw, 16);
  ctx.restore();
  roundRect(ctx, px, py, pw, ph, 16);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '700 13px "SF Mono", Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PRIDE PLATE', px + pw / 2, py + 38);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 36px "SF Mono", Menlo, monospace';
  ctx.fillText(state.plate, px + pw / 2, py + 79);
  ctx.textAlign = 'left';

  // Hero 3D Frame (960x620)
  const fx = 60;
  const fy = 224;
  const fw = 960;
  const fh = 620;
  const snap = vespaScene.captureFrame(fw, fh);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  roundRect(ctx, fx, fy, fw, fh, 30);
  ctx.fillStyle = '#0a0814';
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, fx, fy, fw, fh, 30);
  ctx.clip();
  ctx.drawImage(snap, fx, fy, fw, fh);
  ctx.restore();

  roundRect(ctx, fx, fy, fw, fh, 30);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Stage pill inside photo corner
  ctx.save();
  roundRect(ctx, fx + 24, fy + 24, 210, 46, 23);
  ctx.fillStyle = 'rgba(10, 8, 20, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 22px -apple-system, "PingFang TC", sans-serif';
  ctx.fillText(`${stage.icon} ${stage.short}`, fx + 44, fy + 55);
  ctx.restore();

  // 6 Spec Cards
  const specs = [
    ['MODEL 車型', model.short],
    ['LIVERY 烤漆', liv.short],
    ['BRAKES 制動', `${cal.short} / ${disc.short}`],
    ['SUSPENSION 避震', shock.short],
    ['EXHAUST 排氣管', ex.short],
    ['COCKPIT 後鏡風鏡', `${mir.short} / ${ws.short}`]
  ];
  const cardGap = 20;
  const cardW = (fw - cardGap) / 2;
  const cardH = 92;
  const startY = 882;

  specs.forEach(([k, v], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = fx + col * (cardW + cardGap);
    const cy = startY + row * (cardH + 16);

    roundRect(ctx, cx, cy, cardW, cardH, 20);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 18px "SF Mono", -apple-system, sans-serif';
    ctx.fillText(k, cx + 26, cy + 36);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 27px -apple-system, "PingFang TC", sans-serif';
    ctx.fillText(v, cx + 26, cy + 72);
  });

  // Total Budget Highlight Bar
  const by = 1208;
  roundRect(ctx, fx, by, fw, 76, 22);
  const barGrad = ctx.createLinearGradient(fx, by, fx + fw, by);
  barGrad.addColorStop(0, 'rgba(255, 77, 141, 0.25)');
  barGrad.addColorStop(1, 'rgba(168, 85, 247, 0.25)');
  ctx.fillStyle = barGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 130, 180, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 26px -apple-system, "PingFang TC", sans-serif';
  ctx.fillText('預估改裝總預算 BUILD BUDGET', fx + 30, by + 48);

  ctx.fillStyle = '#fde047';
  ctx.font = '800 38px "SF Mono", Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(formatNTD(total), fx + fw - 30, by + 51);
  ctx.textAlign = 'left';

  // Footer Credit
  ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
  ctx.font = '600 20px -apple-system, "PingFang TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${CREATOR_CREDIT}  ·  ${new Date().toISOString().slice(0, 10)}`, W / 2, 1322);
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
