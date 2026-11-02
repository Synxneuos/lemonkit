// PDF helpers built on pdf.js (reading/rendering) and pdf-lib (writing). Loaded only when a PDF tool opens.
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { makeCanvas, canvasToBlob } from './img.js';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export async function openPdf(fileOrBytes, password) {
  const data = fileOrBytes instanceof Uint8Array ? fileOrBytes.slice() : new Uint8Array(await fileOrBytes.arrayBuffer());
  try {
    return await pdfjs.getDocument({ data, password, isEvalSupported: false }).promise;
  } catch (e) {
    if (e?.name === 'PasswordException') throw new Error('This PDF is password-protected. Remove the password first, then try again.');
    throw new Error('Could not open this PDF. It may be damaged.');
  }
}

export async function renderPage(doc, n, { scale = 1.5, maxSide = 0 } = {}) {
  const page = await doc.getPage(n);
  let vp = page.getViewport({ scale });
  if (maxSide && Math.max(vp.width, vp.height) > maxSide) vp = page.getViewport({ scale: (scale * maxSide) / Math.max(vp.width, vp.height) });
  const c = makeCanvas(vp.width, vp.height);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  page.cleanup();
  return c;
}

export async function pdfToText(file, onProgress) {
  const doc = await openPdf(file);
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    let line = '', lastY = null;
    const lines = [];
    for (const it of tc.items) {
      const y = it.transform?.[5];
      if (lastY != null && Math.abs(y - lastY) > 2) { lines.push(line); line = ''; }
      line += it.str + (it.hasEOL ? '\n' : '');
      lastY = y;
    }
    lines.push(line);
    out.push(lines.join('\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim());
    onProgress?.(i / doc.numPages, `Page ${i} of ${doc.numPages}`);
  }
  await doc.destroy();
  return out.join('\n\n');
}

import { pdfLib, PAGE, canvasesToPdf } from './pdfwrite.js';
export { pdfLib, PAGE, canvasesToPdf };

/**
 * Compresses a PDF to fit under targetBytes by re-rendering each page as a JPEG.
 * Tries a ladder of (resolution, quality) from best to smallest and returns the first that fits.
 * Text becomes part of the image (not selectable) — fine for assignment portals.
 */
export async function compressPdf(file, targetBytes, onProgress) {
  const doc = await openPdf(file);
  const ladder = [[2.0, 0.8], [1.6, 0.72], [1.35, 0.62], [1.15, 0.55], [1.0, 0.48], [0.85, 0.42], [0.72, 0.36], [0.6, 0.3], [0.5, 0.26]];
  let last = null;
  const n = doc.numPages;
  for (let step = 0; step < ladder.length; step++) {
    const [scale, q] = ladder[step];
    const canvases = [];
    for (let i = 1; i <= n; i++) {
      onProgress?.((step + i / n) / ladder.length, `Try ${step + 1}: page ${i}/${n}`);
      canvases.push(await renderPage(doc, i, { scale, maxSide: 2400 }));
    }
    const { PDFDocument } = await pdfLib();
    const pdf = await PDFDocument.create();
    pdf.setProducer('Lemonkit');
    for (let i = 0; i < n; i++) {
      const page0 = await doc.getPage(i + 1);
      const vp = page0.getViewport({ scale: 1 });
      const jpg = await pdf.embedJpg(new Uint8Array(await (await canvasToBlob(canvases[i], 'image/jpeg', q)).arrayBuffer()));
      const p = pdf.addPage([vp.width, vp.height]);
      p.drawImage(jpg, { x: 0, y: 0, width: vp.width, height: vp.height });
    }
    const blob = new Blob([await pdf.save()], { type: 'application/pdf' });
    last = { blob, step, scale, quality: q };
    if (blob.size <= targetBytes) { await doc.destroy(); return { ...last, ok: true }; }
  }
  await doc.destroy();
  return { ...last, ok: false };
}
