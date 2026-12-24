// 1080 x 1350 (4:5) build poster with a QR code that opens the same scooter.
import {
  CALIPERS, CREATOR_CREDIT, EXHAUSTS, GRAPHICS, LIVERIES, MIRRORS, MODELS, RIMS, SHOCKS, calcBudget, findById, formatNTD
} from './config.js';
import { drawQr } from './qr.js';
import { themeFor } from './theme.js';

const SANS = '-apple-system, BlinkMacSystemFont, "PingFang TC", "Noto Sans TC", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif';
const DISPLAY = 'Shrikhand, Georgia, serif';

export async function generatePoster(vespaScene, state, shareUrl) {
  const W = 1080;
  const H = 1350;
  const PHOTO = 948;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const t = themeFor(state);
  const model = findById(MODELS, state.model);
  const livery = findById(LIVERIES, state.livery);

  ctx.drawImage(vespaScene.captureFrame(W, PHOTO, { view: 'hero' }), 0, 0);

  // Title sits on the picture, in the paint's own ink
  ctx.fillStyle = t.light ? t.ink : '#ffffff';
  ctx.textBaseline = 'alphabetic';
  let size = 128;
  ctx.font = `${size}px ${DISPLAY}`;
  const tw = ctx.measureText(model.short).width;
  if (tw > 940) size *= 940 / tw;
  ctx.font = `${size}px ${DISPLAY}`;
  ctx.fillText(model.short, 52, 142);

  // Specification band
  ctx.fillStyle = t.paper;
  ctx.fillRect(0, PHOTO, W, H - PHOTO);
  const stripe = W / livery.stripes.length;
  livery.stripes.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(Math.floor(i * stripe), PHOTO, Math.ceil(stripe) + 1, 16); });

  const rows = [
    ['塗裝', `${livery.short}${findById(GRAPHICS, state.graphic).short}`],
    ['卡鉗', findById(CALIPERS, state.caliper).short],
    ['避震', findById(SHOCKS, state.shock).short],
    ['排氣管', findById(EXHAUSTS, state.exhaust).short],
    ['輪框', findById(RIMS, state.rim).short],
    ['後照鏡', findById(MIRRORS, state.mirror).short]
  ];
  rows.forEach(([k, v], i) => {
    const x = 56 + (i % 2) * 356;
    const y = PHOTO + 76 + Math.floor(i / 2) * 78;
    ctx.fillStyle = t.ink;
    ctx.globalAlpha = 0.72;
    ctx.font = `500 23px ${SANS}`;
    ctx.fillText(k, x, y);
    ctx.globalAlpha = 1;
    ctx.font = `800 31px ${SANS}`;
    ctx.fillText(v, x, y + 38);
  });

  ctx.font = `62px ${DISPLAY}`;
  ctx.fillText(formatNTD(calcBudget(state).total), 54, H - 58);
  ctx.globalAlpha = 0.78;
  ctx.font = `500 21px ${SANS}`;
  ctx.fillText(CREATOR_CREDIT, 56, H - 24);
  ctx.globalAlpha = 1;

  const Q = 250;
  drawQr(ctx, shareUrl, W - Q - 52, PHOTO + 54, Q);
  ctx.textAlign = 'center';
  ctx.font = `700 24px ${SANS}`;
  ctx.fillStyle = t.ink;
  ctx.fillText('掃描打開這台車', W - Q / 2 - 52, PHOTO + 54 + Q + 38);
  ctx.textAlign = 'left';

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  return { blob, width: W, height: H };
}

const fileName = (plate) => `VespaPride3D_${plate.replace(/\s+/g, '_')}.png`;

export async function sharePoster(blob, plate, url) {
  const file = new File([blob], fileName(plate), { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({ title: 'Vespa Pride 3D', text: `我改的車，車牌 ${plate}。打開來看：${url}`, files: [file] });
    return true;
  }
  return false;
}

export function downloadPoster(blob, plate) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.download = fileName(plate);
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
