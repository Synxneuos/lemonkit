import { h, btn, busy, remark, progress, download, dropzone, select, field, input, baseName } from '../lib/ui.js';
import { openPdf, renderPage } from '../lib/pdf.js';
import { canvasToBlob, drawTo } from '../lib/img.js';
import { parseRanges } from './pdf-organize.js';

export function render(root, ctx) {
  let file = null;
  const fmt = select([{ value: 'image/jpeg', label: 'JPG' }, { value: 'image/png', label: 'PNG' }]);
  const dpi = select([{ value: '72', label: '72 DPI (small)' }, { value: '150', label: '150 DPI (good)', selected: true }, { value: '200', label: '200 DPI' }, { value: '300', label: '300 DPI (print)' }]);
  const range = input({ placeholder: 'All pages (or e.g. 1-3, 7)' });
  const info = h('div', { class: 'progress-text' });
  const thumbs = h('div', { class: 'thumbs' });
  const prog = progress();
  const out = h('div');
  const setFile = (f) => { file = f; info.textContent = `${f.name} ready.`; };
  if (ctx.files) setFile(ctx.files[0]);
  const go = btn('Convert', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (!file) throw new Error('Drop a PDF first.');
    const doc = await openPdf(file);
    const idx = range.value.trim() ? parseRanges(range.value, doc.numPages) : [...Array(doc.numPages).keys()];
    if (!idx.length) throw new Error('No pages match that range.');
    const ext = fmt.value === 'image/png' ? 'png' : 'jpg';
    const blobs = [];
    thumbs.replaceChildren();
    for (let k = 0; k < idx.length; k++) {
      prog.set(k / idx.length, `Page ${idx[k] + 1}…`);
      const c = await renderPage(doc, idx[k] + 1, { scale: +dpi.value / 72, maxSide: 5000 });
      const b = await canvasToBlob(c, fmt.value, 0.9);
      blobs.push({ name: `${baseName(file.name)}_p${idx[k] + 1}.${ext}`, b });
      const s = Math.min(1, 220 / Math.max(c.width, c.height));
      thumbs.append(h('div', { class: 'thumb' }, drawTo(c, c.width * s, c.height * s), h('div', { class: 'cap' }, `Page ${idx[k] + 1}`)));
    }
    await doc.destroy();
    prog.hide();
    if (blobs.length === 1) {
      remark(out, 'good', 'Very Good ✓', '1 image ready.', btn('Download', () => download(blobs[0].b, blobs[0].name), 'primary'));
      download(blobs[0].b, blobs[0].name);
    } else {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      blobs.forEach((x) => zip.file(x.name, x.b));
      const z = await zip.generateAsync({ type: 'blob' });
      const fn = `${baseName(file.name)}_images.zip`;
      remark(out, 'good', 'Very Good ✓', `${blobs.length} images in one ZIP.`, btn('Download ZIP', () => download(z, fn), 'primary'));
      download(z, fn);
    }
  }, out);
  root.append(dropzone({ accept: 'application/pdf,.pdf', title: 'Drop a PDF', onFiles: ([f]) => setFile(f) }), info,
    h('div', { class: 'grid' }, field('Format', fmt), field('Sharpness', dpi), field('Pages', range)),
    h('div', { class: 'row-btns' }, go), prog.el, out, thumbs);
}
