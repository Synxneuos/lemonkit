// Places a scanned photo on a real A4 page (with optional header/footer text drawn in any script, incl. Hindi).
import { makeCanvas } from './img.js';

export async function ensureFonts() {
  try { await Promise.all([document.fonts.load('500 20px Hind'), document.fonts.load('700 20px Hind'), document.fonts.load('400 20px Kalam')]); } catch { /* fallback fonts */ }
}

export function composeA4(src, { dpi = 150, margin = 0.45, header = '', footer = '', landscape = null } = {}) {
  const sw = src.width, sh = src.height;
  const land = landscape ?? sw > sh;
  const W = Math.round((land ? 11.69 : 8.27) * dpi), H = Math.round((land ? 8.27 : 11.69) * dpi);
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  const m = margin * dpi;
  const top = header ? m + 0.32 * dpi : m;
  const bottom = footer ? m + 0.3 * dpi : m;
  const s = Math.min((W - 2 * m) / sw, (H - top - bottom) / sh);
  const dw = sw * s, dh = sh * s;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, (W - dw) / 2, top + (H - top - bottom - dh) / 2, dw, dh);
  const fs = Math.round(0.13 * dpi);
  ctx.fillStyle = '#222';
  ctx.font = `500 ${fs}px Hind, Arial, sans-serif`;
  if (header) {
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillText(header, m, m + fs * 0.4, W - 2 * m);
    ctx.fillRect(m, m + fs * 0.85, W - 2 * m, Math.max(1, dpi / 150));
  }
  if (footer) {
    ctx.textAlign = 'center';
    ctx.fillText(footer, W / 2, H - m + fs * 0.6);
  }
  return c;
}
