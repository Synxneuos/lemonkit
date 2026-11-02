// Adds a white strip with the candidate's name and photo date under a photo (UPSC / NEET style).
import { makeCanvas } from './img.js';

export function addNameDate(src, { name = '', date = '', stripRatio = 0.18, color = '#000' } = {}) {
  const w = src.width, h = src.height;
  const sh = Math.round(h * stripRatio);
  const c = makeCanvas(w, h + sh);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(src, 0, 0);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = [name.trim(), date.trim()].filter(Boolean);
  let fs = Math.floor(sh / (lines.length > 1 ? 2.5 : 1.7));
  ctx.font = `600 ${fs}px Hind, Arial, sans-serif`;
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width), 1);
  if (widest > w * 0.94) { fs = Math.floor(fs * (w * 0.94) / widest); ctx.font = `600 ${fs}px Hind, Arial, sans-serif`; }
  lines.forEach((l, i) => ctx.fillText(l, w / 2, h + (sh * (i + 1)) / (lines.length + 1)));
  return c;
}

export const fmtDate = (iso) => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${d}-${m}-${y}`; };
export const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
