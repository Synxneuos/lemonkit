// Writing PDFs (no pdf.js needed) — kept separate so tools that only create PDFs stay light.
import { canvasToBlob } from './img.js';

export async function pdfLib() { return import('@cantoo/pdf-lib'); }

export const PAGE = { A4: [595.28, 841.89], Letter: [612, 792] };

/**
 * Builds a PDF from canvases (each placed on its own page).
 * size: 'A4' | 'Letter' | 'fit' (page = image size). margin in points.
 */
export async function canvasesToPdf(canvases, { size = 'A4', margin = 18, quality = 0.85, title = '' } = {}) {
  const { PDFDocument } = await pdfLib();
  const pdf = await PDFDocument.create();
  if (title) pdf.setTitle(title);
  pdf.setProducer('Lemonkit'); pdf.setCreator('Lemonkit');
  for (const c of canvases) {
    const jpg = await pdf.embedJpg(new Uint8Array(await (await canvasToBlob(c, 'image/jpeg', quality)).arrayBuffer()));
    let pw, ph;
    if (size === 'fit') { pw = c.width * 0.75; ph = c.height * 0.75; }
    else {
      [pw, ph] = PAGE[size] || PAGE.A4;
      if (c.width > c.height) [pw, ph] = [ph, pw];
    }
    const page = pdf.addPage([pw, ph]);
    const m = size === 'fit' ? 0 : margin;
    const s = Math.min((pw - 2 * m) / jpg.width, (ph - 2 * m) / jpg.height);
    const w = jpg.width * s, hgt = jpg.height * s;
    page.drawImage(jpg, { x: (pw - w) / 2, y: (ph - hgt) / 2, width: w, height: hgt });
  }
  return new Blob([await pdf.save()], { type: 'application/pdf' });
}

