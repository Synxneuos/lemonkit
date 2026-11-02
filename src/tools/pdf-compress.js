import { h, field, select, numInput, btn, busy, remark, progress, download, fmtBytes, dropzone, baseName } from '../lib/ui.js';
import { compressPdf, pdfLib } from '../lib/pdf.js';

export function render(root, ctx) {
  let file = null;
  const info = h('div', { class: 'files' });
  const target = select([
    { value: '100', label: '100 KB' }, { value: '200', label: '200 KB' }, { value: '300', label: '300 KB' }, { value: '500', label: '500 KB' },
    { value: '1024', label: '1 MB', selected: true }, { value: '2048', label: '2 MB' }, { value: '5120', label: '5 MB' }, { value: 'custom', label: 'Custom…' }]);
  const custom = numInput({ placeholder: 'KB', min: 20, value: 750 });
  const customF = field('Custom limit (KB)', custom);
  customF.hidden = true;
  target.onchange = () => { customF.hidden = target.value !== 'custom'; };
  const prog = progress();
  const out = h('div');
  const setFile = (f) => { file = f; info.replaceChildren(h('div', { class: 'fileitem' }, h('span', { class: 'nm' }, f.name), h('span', { class: 'sz' }, fmtBytes(f.size)))); out.replaceChildren(); };
  if (ctx.files) setFile(ctx.files[0]);
  const go = btn('Compress', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (!file) throw new Error('Choose a PDF first.');
    const kbLimit = target.value === 'custom' ? +custom.value : +target.value;
    if (!(kbLimit > 0)) throw new Error('Enter a size limit in KB.');
    const limit = kbLimit * 1024;
    const name = `${baseName(file.name)}_compressed.pdf`;
    if (file.size <= limit) { remark(out, 'good', 'Already OK ✓', `This PDF is ${fmtBytes(file.size)} — already under ${fmtBytes(limit)}. No change needed.`); return; }
    // 1) lossless: re-save with object streams (keeps text selectable)
    prog.set(0.02, 'Trying lossless squeeze…');
    try {
      const { PDFDocument } = await pdfLib();
      const doc = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
      const bytes = await doc.save({ useObjectStreams: true });
      if (bytes.length <= limit) {
        prog.hide();
        const blob = new Blob([bytes], { type: 'application/pdf' });
        remark(out, 'good', 'Very Good ✓', `${fmtBytes(file.size)} → ${fmtBytes(blob.size)} with no quality loss.`, btn('Download', () => download(blob, name), 'primary'));
        download(blob, name);
        return;
      }
    } catch { /* encrypted or unusual PDF — go to page re-render */ }
    // 2) re-render pages as images, stepping down until it fits
    const r = await compressPdf(file, limit, (p, t) => prog.set(0.05 + p * 0.95, t));
    prog.hide();
    if (r.ok) {
      remark(out, 'good', 'Very Good ✓', `${fmtBytes(file.size)} → ${fmtBytes(r.blob.size)} (limit ${fmtBytes(limit)}). Pages were re-saved as images, so text is not selectable any more — fine for uploads.`,
        btn('Download', () => download(r.blob, name), 'primary'));
      download(r.blob, name);
    } else {
      remark(out, 'bad', 'Too big', `Smallest readable version is ${fmtBytes(r.blob.size)}. Split the PDF into parts (Split & Arrange tool) or remove extra pages.`,
        btn('Download smallest anyway', () => download(r.blob, name)));
    }
  }, out);
  root.append(dropzone({ accept: 'application/pdf,.pdf', title: 'Drop your PDF', hint: 'Stays on your device', onFiles: ([f]) => setFile(f) }), info,
    h('div', { class: 'grid' }, field('Make it under', target), customF), h('div', { class: 'row-btns' }, go), prog.el, out);
}
