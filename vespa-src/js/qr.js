// QR code as an SVG path or drawn on a canvas.
import qrcode from '../vendor/qrcode/qrcode.mjs';

function matrix(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr;
}

export function qrSvg(text) {
  const qr = matrix(text);
  const n = qr.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR Code"><path fill="#1b1620" d="${d}"/></svg>`;
}

// Draws the code with its quiet zone inside a white square of the given size.
export function drawQr(ctx, text, x, y, size) {
  const qr = matrix(text);
  const n = qr.getModuleCount();
  const cell = Math.floor(size / (n + 8));
  const off = Math.round((size - cell * n) / 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = '#1b1620';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect(x + off + c * cell, y + off + r * cell, cell, cell);
}
