import { h, btn, busy, remark, progress, download, fmtBytes, dropzone, input, field, safeName, matchesAccept } from '../lib/ui.js';
import { pdfLib, PAGE } from '../lib/pdfwrite.js';
import { loadBitmap, drawTo, dims, canvasToBlob } from '../lib/img.js';

export function render(root, ctx) {
  const files = [];
  const listEl = h('div', { class: 'files' });
  const draw = () => listEl.replaceChildren(...files.map((f, i) => h('div', { class: 'fileitem' },
    h('b', {}, `${i + 1}.`), h('span', { class: 'nm' }, f.name), h('span', { class: 'sz' }, fmtBytes(f.size)),
    btn('↑', () => { if (i) { [files[i - 1], files[i]] = [files[i], files[i - 1]]; draw(); } }, 'small'),
    btn('↓', () => { if (i < files.length - 1) { [files[i + 1], files[i]] = [files[i], files[i + 1]]; draw(); } }, 'small'),
    btn('✕', () => { files.splice(i, 1); draw(); }, 'small red'))));
  const add = (fs) => { files.push(...fs); draw(); };
  if (ctx.files) add(ctx.files);
  const name = input({ value: 'merged' });
  const prog = progress();
  const out = h('div');
  const go = btn('Merge', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (files.length < 2) throw new Error('Add at least two files.');
    const { PDFDocument } = await pdfLib();
    const outDoc = await PDFDocument.create();
    outDoc.setProducer('Lemonkit');
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      prog.set(i / files.length, `Adding ${f.name}…`);
      if (matchesAccept(f, 'application/pdf,.pdf')) {
        let src;
        try { src = await PDFDocument.load(await f.arrayBuffer()); }
        catch { throw new Error(`"${f.name}" is locked with a password or damaged. Unlock it first.`); }
        const pages = await outDoc.copyPages(src, src.getPageIndices());
        pages.forEach((p) => outDoc.addPage(p));
      } else {
        const bmp = await loadBitmap(f);
        const { w, h: ht } = dims(bmp);
        const s = Math.min(1, 2400 / Math.max(w, ht));
        const c = drawTo(bmp, w * s, ht * s);
        const img = await outDoc.embedJpg(new Uint8Array(await (await canvasToBlob(c, 'image/jpeg', 0.88)).arrayBuffer()));
        let [pw, ph] = PAGE.A4; if (c.width > c.height) [pw, ph] = [ph, pw];
        const sc = Math.min((pw - 36) / img.width, (ph - 36) / img.height);
        outDoc.addPage([pw, ph]).drawImage(img, { x: (pw - img.width * sc) / 2, y: (ph - img.height * sc) / 2, width: img.width * sc, height: img.height * sc });
      }
    }
    const blob = new Blob([await outDoc.save({ useObjectStreams: true })], { type: 'application/pdf' });
    prog.hide();
    const fn = `${safeName(name.value) || 'merged'}.pdf`;
    remark(out, 'good', 'Very Good ✓', `${outDoc.getPageCount()} pages, ${fmtBytes(blob.size)}.`, btn(`Download ${fn}`, () => download(blob, fn), 'primary'));
    download(blob, fn);
  }, out);
  root.append(dropzone({ accept: 'application/pdf,.pdf,image/*', multiple: true, title: 'Drop PDFs and/or images', hint: 'Order them with ↑ ↓', onFiles: add }),
    listEl, field('File name', name), h('div', { class: 'row-btns' }, go), prog.el, out);
}
