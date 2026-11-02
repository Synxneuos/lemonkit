// Pixel-level helpers for image tools.
import { makeCanvas, drawTo } from '../lib/img.js';

export const clone = (c) => drawTo(c, c.width, c.height, { bg: null });
export function getData(c) { return c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height); }
export function fromData(d) { const c = makeCanvas(d.width, d.height); c.getContext('2d').putImageData(d, 0, 0); return c; }
/** fn(r,g,b,a,x,y) -> [r,g,b,a?] */
export function mapPx(src, fn) {
  const d = getData(src); const p = d.data; const w = d.width;
  for (let i = 0; i < p.length; i += 4) { const k = i >> 2; const o = fn(p[i], p[i + 1], p[i + 2], p[i + 3], k % w, (k / w) | 0); p[i] = o[0]; p[i + 1] = o[1]; p[i + 2] = o[2]; if (o.length > 3) p[i + 3] = o[3]; }
  return fromData(d);
}
export const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
export function convolve(src, k, { div, bias = 0, gray = false } = {}) {
  const s = getData(src); const d = new ImageData(s.width, s.height); const W = s.width, H = s.height; const n = Math.sqrt(k.length) | 0, half = n >> 1; const dv = div ?? (k.reduce((a, b) => a + b, 0) || 1);
  const sp = s.data, dp = d.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0;
    for (let ky = 0; ky < n; ky++) for (let kx = 0; kx < n; kx++) { const yy = Math.min(H - 1, Math.max(0, y + ky - half)), xx = Math.min(W - 1, Math.max(0, x + kx - half)); const i = (yy * W + xx) * 4, w = k[ky * n + kx]; r += sp[i] * w; g += sp[i + 1] * w; b += sp[i + 2] * w; }
    const o = (y * W + x) * 4; if (gray) { const v = lum(r, g, b) / dv + bias; dp[o] = dp[o + 1] = dp[o + 2] = v; } else { dp[o] = r / dv + bias; dp[o + 1] = g / dv + bias; dp[o + 2] = b / dv + bias; } dp[o + 3] = sp[o + 3];
  }
  return fromData(d);
}
export function filtered(src, filter) { const c = makeCanvas(src.width, src.height); const x = c.getContext('2d'); x.filter = filter; x.drawImage(src, 0, 0); return c; }
export const hex2rgb = (h) => { const m = h.replace('#', ''); const v = parseInt(m.length === 3 ? m.split('').map((c) => c + c).join('') : m, 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
export const rgb2hex = (r, g, b) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
export function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s * 100, l * 100]; }
export function hsl2rgb(h, s, l) { s /= 100; l /= 100; const k = (n) => (n + h / 30) % 12; const a = s * Math.min(l, 1 - l); const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return [f(0) * 255, f(8) * 255, f(4) * 255]; }
/** k-means-ish palette (median-cut lite) */
export function palette(src, n = 6) {
  const s = Math.min(1, 160 / Math.max(src.width, src.height)); const c = drawTo(src, Math.max(1, src.width * s), Math.max(1, src.height * s), { bg: null }); const p = getData(c).data;
  const px = []; for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 128) px.push([p[i], p[i + 1], p[i + 2]]);
  if (!px.length) return [];
  let boxes = [px];
  while (boxes.length < n) {
    boxes.sort((a, b) => b.length - a.length); const box = boxes.shift(); if (!box || box.length < 2) { if (box) boxes.push(box); break; }
    const rng = [0, 1, 2].map((ch) => { let lo = 255, hi = 0; for (const q of box) { lo = Math.min(lo, q[ch]); hi = Math.max(hi, q[ch]); } return hi - lo; });
    const ch = rng.indexOf(Math.max(...rng)); box.sort((a, b) => a[ch] - b[ch]); const mid = box.length >> 1; boxes.push(box.slice(0, mid), box.slice(mid));
  }
  return boxes.filter((b) => b.length).map((b) => { const m = [0, 1, 2].map((ch) => b.reduce((a, q) => a + q[ch], 0) / b.length); return { hex: rgb2hex(...m), count: b.length }; }).sort((a, b) => b.count - a.count);
}
export function roundedPath(x, X, Y, W, H, r) { x.beginPath(); x.roundRect(X, Y, W, H, r); }
