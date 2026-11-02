// File encoders: ICO, animated GIF, WAV.
import { canvasToBlob } from '../lib/img.js';

export async function icoFromCanvases(canvases) {
  const pngs = await Promise.all(canvases.map(async (c) => new Uint8Array(await (await canvasToBlob(c, 'image/png')).arrayBuffer())));
  const head = new DataView(new ArrayBuffer(6 + 16 * pngs.length));
  head.setUint16(2, 1, true); head.setUint16(4, pngs.length, true);
  let off = 6 + 16 * pngs.length;
  pngs.forEach((p, i) => {
    const c = canvases[i]; const o = 6 + 16 * i;
    head.setUint8(o, c.width >= 256 ? 0 : c.width); head.setUint8(o + 1, c.height >= 256 ? 0 : c.height);
    head.setUint16(o + 4, 1, true); head.setUint16(o + 6, 32, true); head.setUint32(o + 8, p.length, true); head.setUint32(o + 12, off, true);
    off += p.length;
  });
  return new Blob([head.buffer, ...pngs], { type: 'image/x-icon' });
}

/** frames: [{canvas, delay(ms)}] all same size */
export async function gifFromFrames(frames, { loop = 0, colors = 256, onProgress } = {}) {
  const { GIFEncoder, quantize, applyPalette } = await import('gifenc');
  const gif = GIFEncoder();
  frames.forEach((f, i) => {
    const { width: w, height: h } = f.canvas;
    const data = f.canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const pal = quantize(data, colors, { format: 'rgba4444', oneBitAlpha: true });
    const idx = applyPalette(data, pal, 'rgba4444');
    const ti = pal.findIndex((c) => c[3] === 0);
    gif.writeFrame(idx, w, h, { palette: pal, delay: f.delay ?? 100, repeat: loop, transparent: ti >= 0, transparentIndex: Math.max(0, ti) });
    onProgress?.((i + 1) / frames.length);
  });
  gif.finish();
  return new Blob([gif.bytes()], { type: 'image/gif' });
}

export function wavFromBuffer(buf, { bits = 16 } = {}) {
  const ch = buf.numberOfChannels, sr = buf.sampleRate, len = buf.length, bps = bits / 8;
  const dv = new DataView(new ArrayBuffer(44 + len * ch * bps));
  const ws = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  ws(0, 'RIFF'); dv.setUint32(4, 36 + len * ch * bps, true); ws(8, 'WAVE'); ws(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * bps, true); dv.setUint16(32, ch * bps, true); dv.setUint16(34, bits, true); ws(36, 'data'); dv.setUint32(40, len * ch * bps, true);
  const chans = Array.from({ length: ch }, (_, i) => buf.getChannelData(i));
  let o = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, chans[c][i])); dv.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
  return new Blob([dv.buffer], { type: 'audio/wav' });
}
