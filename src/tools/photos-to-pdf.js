import { h, field, select, btn, busy, remark, progress, download, fmtBytes, input, safeName } from '../lib/ui.js';
import { imageList } from '../lib/imagelist.js';
import { scanClean, rotateCanvas, drawTo, dims } from '../lib/img.js';
import { canvasesToPdf } from '../lib/pdfwrite.js';

export function render(root, ctx) {
  const list = imageList({ title: 'Drop photos of notes / pages', hint: 'Many at once is fine. Paste a screenshot with Ctrl+V too.' });
  if (ctx.files) list.add(ctx.files);
  const look = select([
    { value: 'color', label: 'Clean scan — colour', selected: true }, { value: 'gray', label: 'Clean scan — grey' },
    { value: 'bw', label: 'Black & white (sharp text, small file)' }, { value: 'none', label: 'Original photo (no cleanup)' }]);
  const size = select([{ value: 'A4', label: 'A4' }, { value: 'Letter', label: 'Letter' }, { value: 'fit', label: 'Same as photo (no white border)' }]);
  const quality = select([{ value: '0.92', label: 'High' }, { value: '0.8', label: 'Medium', selected: true }, { value: '0.62', label: 'Small file' }]);
  const name = input({ value: 'notes' });
  const prog = progress();
  const out = h('div');
  const previewBox = h('div', { class: 'preview-wrap' });
  const prevBtn = btn('Preview first page', async () => {
    if (!list.items.length) return;
    const it = list.items[0];
    const c = await clean(it, look.value);
    const s = Math.min(1, 420 / Math.max(c.width, c.height));
    previewBox.replaceChildren(drawTo(c, c.width * s, c.height * s));
  });
  const go = btn('Make PDF', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (!list.items.length) throw new Error('Add photos first.');
    const pages = [];
    for (let i = 0; i < list.items.length; i++) {
      prog.set(i / list.items.length, `Page ${i + 1} of ${list.items.length}…`);
      pages.push(await clean(list.items[i], look.value));
    }
    prog.set(1, 'Saving PDF…');
    const blob = await canvasesToPdf(pages, { size: size.value, quality: +quality.value });
    prog.hide();
    const fn = `${safeName(name.value) || 'notes'}.pdf`;
    remark(out, 'good', 'Very Good ✓', `${pages.length} page(s), ${fmtBytes(blob.size)}.`, btn(`Download ${fn}`, () => download(blob, fn), 'primary'));
    download(blob, fn);
  }, out);
  root.append(list.el,
    h('div', { class: 'grid' }, field('Scan look', look), field('Page size', size), field('Quality', quality), field('File name', name)),
    h('div', { class: 'row-btns' }, go, prevBtn), previewBox, prog.el, out);
}

async function clean(it, mode) {
  let c = it.rotate ? rotateCanvas(it.bmp, it.rotate) : it.bmp;
  await new Promise((r) => setTimeout(r));
  if (mode === 'none') { const { w, h } = dims(c); const s = Math.min(1, 2400 / Math.max(w, h)); return drawTo(c, w * s, h * s); }
  return scanClean(c, mode);
}
