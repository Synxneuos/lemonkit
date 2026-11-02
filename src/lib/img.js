// Image helpers: decoding (with phone-photo rotation fixed), encoding to an exact
// KB range, document "scan" cleanup and signature cleanup. All on-device.

export async function loadBitmap(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      await img.decode();
      return img;
    } catch {
      throw new Error(`Could not read "${file.name || 'image'}". If it is a HEIC photo from an iPhone, set the camera to "Most Compatible" (JPG) or share it as JPG first.`);
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }
}

export const dims = (src) => ({ w: src.naturalWidth || src.width, h: src.naturalHeight || src.height });

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** Draws src into a new canvas of size w×h. fit: 'stretch' | 'cover' | 'contain'. White background (JPG has no transparency). */
export function drawTo(src, w, h, { fit = 'stretch', bg = '#ffffff', crop = null, rotate = 0 } = {}) {
  let s = src;
  if (rotate) s = rotateCanvas(src, rotate);
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height); }
  const { w: sw, h: sh } = dims(s);
  let sx = 0, sy = 0, cw = sw, ch = sh;
  if (crop) ({ x: sx, y: sy, w: cw, h: ch } = crop);
  if (fit === 'stretch') ctx.drawImage(s, sx, sy, cw, ch, 0, 0, c.width, c.height);
  else {
    const scale = fit === 'cover' ? Math.max(c.width / cw, c.height / ch) : Math.min(c.width / cw, c.height / ch);
    const dw = cw * scale, dh = ch * scale;
    ctx.drawImage(s, sx, sy, cw, ch, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
  }
  return c;
}

export function rotateCanvas(src, deg) {
  const { w, h } = dims(src);
  const q = ((deg % 360) + 360) % 360;
  const c = q % 180 ? makeCanvas(h, w) : makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((q * Math.PI) / 180);
  ctx.drawImage(src, -w / 2, -h / 2);
  return c;
}

export function canvasToBlob(canvas, type = 'image/jpeg', quality = 0.92) {
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not encode image'))), type, quality));
}

/**
 * Encodes a canvas as JPEG inside [minKB, maxKB].
 * 1) binary-searches JPEG quality, 2) if still too big at the lowest sane quality and
 * resizing is allowed, shrinks pixels, 3) if too small even at top quality, adds a JPEG
 * comment segment (pure padding, the picture is unchanged) so strict portals accept it.
 */
export async function encodeToRange(canvas, { minKB = 0, maxKB, allowResize = false, minSide = 60 }) {
  const maxB = maxKB * 1024, minB = minKB * 1024;
  let cur = canvas;
  for (let attempt = 0; attempt < 12; attempt++) {
    let lo = 0.05, hi = 1, best = null;
    const top = await canvasToBlob(cur, 'image/jpeg', 1);
    if (top.size <= maxB) {
      if (top.size >= minB) {
        // Highest quality that still fits is q=1. Done.
        return { blob: top, quality: 1, canvas: cur, padded: false };
      }
      const padded = await padJpeg(top, Math.min(maxB, Math.ceil(minB + 512)));
      return { blob: padded, quality: 1, canvas: cur, padded: true };
    }
    for (let i = 0; i < 9; i++) {
      const q = (lo + hi) / 2;
      const b = await canvasToBlob(cur, 'image/jpeg', q);
      if (b.size <= maxB) { best = { blob: b, quality: q }; lo = q; } else hi = q;
    }
    if (best && best.quality >= 0.35) {
      if (best.blob.size < minB) return { ...best, blob: await padJpeg(best.blob, Math.min(maxB, minB + 512)), canvas: cur, padded: true };
      return { ...best, canvas: cur, padded: false };
    }
    if (!allowResize || Math.min(cur.width, cur.height) <= minSide) {
      if (best) return { ...best, canvas: cur, padded: false };
      throw new Error(`Even at the lowest quality this image is bigger than ${maxKB} KB at ${cur.width}×${cur.height}px. Crop it tighter or use a smaller size.`);
    }
    cur = drawTo(cur, cur.width * 0.85, cur.height * 0.85, { fit: 'stretch' });
  }
  throw new Error('Could not reach the target size.');
}

/** Inserts a JPEG COM (comment) segment of zeros right after SOI so the file reaches targetBytes. */
export async function padJpeg(blob, targetBytes) {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let need = targetBytes - buf.length;
  if (need <= 4) return blob;
  const parts = [buf.slice(0, 2)];
  while (need > 4) {
    const segLen = Math.min(65535, need - 2); // length field counts itself
    const seg = new Uint8Array(segLen + 2);
    seg[0] = 0xff; seg[1] = 0xfe; seg[2] = segLen >> 8; seg[3] = segLen & 0xff;
    parts.push(seg);
    need -= seg.length;
  }
  parts.push(buf.slice(2));
  return new Blob(parts, { type: 'image/jpeg' });
}

/**
 * Document scan cleanup: estimates the paper's lighting with a blurred low-res copy,
 * divides it out (removes shadows / yellow light), then stretches contrast.
 * mode: 'color' keeps ink colours, 'gray', 'bw' (crisp black & white).
 */
export function scanClean(src, mode = 'color', maxSide = 2200) {
  const { w, h } = dims(src);
  const s = Math.min(1, maxSide / Math.max(w, h));
  const c = drawTo(src, w * s, h * s, { fit: 'stretch' });
  const ctx = c.getContext('2d', { willReadFrequently: true });
  // background estimate
  const small = makeCanvas(Math.max(8, c.width / 24), Math.max(8, c.height / 24));
  const sctx = small.getContext('2d');
  sctx.filter = 'blur(2px)';
  sctx.drawImage(c, 0, 0, small.width, small.height);
  const bg = makeCanvas(c.width, c.height);
  const bctx = bg.getContext('2d', { willReadFrequently: true });
  bctx.imageSmoothingQuality = 'high';
  bctx.filter = 'blur(6px)';
  bctx.drawImage(small, 0, 0, c.width, c.height);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const bgd = bctx.getImageData(0, 0, c.width, c.height).data;
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    let r = Math.min(255, (d[i] / Math.max(1, bgd[i])) * 245);
    let g = Math.min(255, (d[i + 1] / Math.max(1, bgd[i + 1])) * 245);
    let b = Math.min(255, (d[i + 2] / Math.max(1, bgd[i + 2])) * 245);
    // contrast curve: push near-white to white, deepen ink
    const curve = (v) => (v > 225 ? 255 : v < 40 ? v * 0.6 : Math.min(255, (v - 40) * 1.18 + 24));
    r = curve(r); g = curve(g); b = curve(b);
    if (mode !== 'color') {
      let y = 0.299 * r + 0.587 * g + 0.114 * b;
      if (mode === 'bw') y = y > 170 ? 255 : y < 110 ? 0 : (y - 110) * 4.25;
      r = g = b = y;
    }
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Signature cleanup: white paper, dark ink (blue or black), auto-crop to the ink with padding. */
export function cleanSignature(src, { ink = 'keep', threshold = 150, pad = 0.08, transparent = false } = {}) {
  const base = scanClean(src, 'color', 1800);
  const ctx = base.getContext('2d', { willReadFrequently: true });
  const img = ctx.getImageData(0, 0, base.width, base.height);
  const d = img.data;
  let minX = base.width, minY = base.height, maxX = -1, maxY = -1;
  for (let y = 0; y < base.height; y++) {
    for (let x = 0; x < base.width; x++) {
      const i = (y * base.width + x) * 4;
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      if (lum < threshold) {
        const k = lum / threshold; // 0 = darkest
        if (ink === 'black') { d[i] = d[i + 1] = d[i + 2] = Math.round(k * 60); }
        else if (ink === 'blue') { d[i] = Math.round(k * 50); d[i + 1] = Math.round(20 + k * 50); d[i + 2] = Math.round(120 + k * 60); }
        else { d[i] *= 0.55; d[i + 1] *= 0.55; d[i + 2] *= 0.7; }
        d[i + 3] = 255;
        if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
      } else {
        d[i] = d[i + 1] = d[i + 2] = 255;
        d[i + 3] = transparent ? 0 : 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  if (maxX < 0) throw new Error('No ink found. Use a clearer photo of the signature on white paper, or lower the "ink darkness" slider.');
  const bw = maxX - minX + 1, bh = maxY - minY + 1;
  const p = Math.round(Math.max(bw, bh) * pad);
  const x = Math.max(0, minX - p), y = Math.max(0, minY - p);
  const w = Math.min(base.width - x, bw + 2 * p), hgt = Math.min(base.height - y, bh + 2 * p);
  const out = makeCanvas(w, hgt);
  out.getContext('2d').drawImage(base, x, y, w, hgt, 0, 0, w, hgt);
  return out;
}

export const cmToPx = (cm, dpi) => Math.round((cm / 2.54) * dpi);
export const inToPx = (inch, dpi) => Math.round(inch * dpi);
