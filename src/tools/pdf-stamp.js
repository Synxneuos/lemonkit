import { h, btn, busy, remark, progress, download, fmtBytes, dropzone, select, field, input, numInput, checkbox, store, baseName } from '../lib/ui.js';
import { pdfLib } from '../lib/pdfwrite.js';
import { ensureFonts } from '../lib/compose.js';
import { makeCanvas, canvasToBlob } from '../lib/img.js';

// Text is drawn with the browser's fonts (so Hindi/any script works) and placed on the page as a tiny image.
async function textImage(doc, text, pt, color, box) {
  const S = 4, fs = pt * S;
  const m = makeCanvas(10, 10).getContext('2d');
  m.font = `500 ${fs}px Hind, Arial, sans-serif`;
  const w = Math.ceil(m.measureText(text).width + fs * 0.6), hgt = Math.ceil(fs * 1.45);
  const c = makeCanvas(w, hgt);
  const x = c.getContext('2d');
  if (box) { x.fillStyle = 'rgba(255,255,255,0.92)'; x.fillRect(0, 0, w, hgt); }
  x.font = m.font; x.fillStyle = color; x.textBaseline = 'middle'; x.fillText(text, fs * 0.3, hgt / 2 + fs * 0.05);
  const img = await doc.embedPng(new Uint8Array(await (await canvasToBlob(c, 'image/png')).arrayBuffer()));
  return { img, w: w / S, h: hgt / S };
}

export function render(root, ctx) {
  let file = null;
  const st = store.get('student', {});
  const name = input({ value: st.name || '', placeholder: 'Name' });
  const roll = input({ value: st.roll || '', placeholder: 'Roll No.' });
  const subject = input({ value: st.subject || '', placeholder: 'Subject' });
  const extra = input({ placeholder: 'Anything else, e.g. Section B' });
  const hpos = select([{ value: 'left', label: 'Top left' }, { value: 'center', label: 'Top centre' }, { value: 'right', label: 'Top right' }]);
  const nfmt = select([{ value: 'of', label: 'Page 1 of 10' }, { value: 'page', label: 'Page 1' }, { value: 'num', label: '1' }, { value: 'dash', label: '- 1 -' }, { value: 'none', label: 'No page numbers' }]);
  const npos = select([{ value: 'center', label: 'Bottom centre' }, { value: 'right', label: 'Bottom right' }, { value: 'left', label: 'Bottom left' }]);
  const size = numInput({ value: 10, min: 6, max: 24 });
  const start = numInput({ value: 1, min: 0 });
  const skipFirst = checkbox('Skip the first page (front page)');
  const boxed = checkbox('White box behind the text (stays readable on busy pages)', true);
  const info = h('div', { class: 'progress-text' });
  const prog = progress();
  const out = h('div');
  const setFile = (f) => { file = f; info.textContent = `${f.name} (${fmtBytes(f.size)}) ready.`; };
  if (ctx.files) setFile(ctx.files[0]);

  const go = btn('Add to every page', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (!file) throw new Error('Drop a PDF first.');
    await ensureFonts();
    const { PDFDocument } = await pdfLib();
    let doc;
    try { doc = await PDFDocument.load(await file.arrayBuffer()); } catch { throw new Error('This PDF is locked or damaged.'); }
    const pages = doc.getPages();
    const header = [name.value, roll.value && `Roll No. ${roll.value}`, subject.value, extra.value].filter(Boolean).join('  ·  ');
    const pt = Math.max(6, Math.min(24, +size.value || 10));
    const counted = pages.length - (skipFirst.input.checked ? 1 : 0);
    const head = header ? await textImage(doc, header, pt, '#111', boxed.input.checked) : null;
    for (let i = 0; i < pages.length; i++) {
      prog.set(i / pages.length, `Page ${i + 1}…`);
      if (skipFirst.input.checked && i === 0) continue;
      const p = pages[i];
      const { width: W, height: H } = p.getSize();
      const mx = 28, my = 16;
      const place = (pos, w) => (pos === 'left' ? mx : pos === 'right' ? W - mx - w : (W - w) / 2);
      if (head) p.drawImage(head.img, { x: place(hpos.value, head.w), y: H - my - head.h, width: head.w, height: head.h });
      if (nfmt.value !== 'none') {
        const k = i + (+start.value || 1) - (skipFirst.input.checked ? 1 : 0);
        const txt = { of: `Page ${k} of ${counted + (+start.value || 1) - 1}`, page: `Page ${k}`, num: `${k}`, dash: `- ${k} -` }[nfmt.value];
        const t = await textImage(doc, txt, pt, '#111', boxed.input.checked);
        p.drawImage(t.img, { x: place(npos.value, t.w), y: my, width: t.w, height: t.h });
      }
    }
    const blob = new Blob([await doc.save({ useObjectStreams: true })], { type: 'application/pdf' });
    prog.hide();
    const fn = `${baseName(file.name)}_numbered.pdf`;
    remark(out, 'good', 'Very Good ✓', `${pages.length} pages done, ${fmtBytes(blob.size)}.`, btn('Download', () => download(blob, fn), 'primary'));
    download(blob, fn);
  }, out);

  root.append(dropzone({ accept: 'application/pdf,.pdf', title: 'Drop your PDF', onFiles: ([f]) => setFile(f) }), info,
    h('div', { class: 'subhead' }, 'Top line'),
    h('div', { class: 'grid' }, field('Name', name), field('Roll No.', roll), field('Subject', subject), field('Extra', extra), field('Position', hpos)),
    h('div', { class: 'subhead' }, 'Page numbers'),
    h('div', { class: 'grid' }, field('Style', nfmt), field('Position', npos), field('Start from', start), field('Text size (pt)', size)),
    h('div', { class: 'tool-body', style: { gap: '6px' } }, skipFirst, boxed),
    h('div', { class: 'row-btns' }, go), prog.el, out);
}
