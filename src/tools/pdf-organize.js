import { h, btn, busy, remark, progress, download, fmtBytes, dropzone, input, field, baseName } from '../lib/ui.js';
import { openPdf, renderPage, pdfLib } from '../lib/pdf.js';

/** Parses "1-3, 5, 8-" style ranges into 0-based page indexes. */
export function parseRanges(str, n) {
  const out = [];
  for (const part of String(str).split(/[,\s]+/).filter(Boolean)) {
    const m = part.match(/^(\d*)\s*-\s*(\d*)$/);
    if (m) {
      const a = m[1] ? +m[1] : 1, b = m[2] ? +m[2] : n;
      for (let i = Math.min(a, b); i <= Math.max(a, b); i++) if (i >= 1 && i <= n) out.push(i - 1);
    } else if (/^\d+$/.test(part) && +part >= 1 && +part <= n) out.push(+part - 1);
  }
  return out;
}

export function render(root, ctx) {
  let file = null, bytes = null, pages = []; // { idx, rot, keep, url }
  const grid = h('div', { class: 'thumbs' });
  const info = h('div', { class: 'progress-text' });
  const prog = progress();
  const out = h('div');
  const range = input({ placeholder: 'e.g. 1-3, 5, 8-10' });

  const draw = () => {
    grid.replaceChildren(...pages.map((p, i) => {
      const mv = (d) => { const j = i + d; if (j < 0 || j >= pages.length) return; [pages[i], pages[j]] = [pages[j], pages[i]]; draw(); };
      return h('div', { class: `thumb ${p.keep ? '' : 'off'}` }, h('span', { class: 'no' }, String(p.idx + 1)),
        h('img', { src: p.url, alt: `Page ${p.idx + 1}`, style: { transform: `rotate(${p.rot}deg)` } }),
        h('div', { class: 'tb' },
          h('button', { type: 'button', 'aria-label': 'Move left', onclick: () => mv(-1) }, '←'),
          h('button', { type: 'button', 'aria-label': 'Rotate', onclick: () => { p.rot = (p.rot + 90) % 360; draw(); } }, '⟳'),
          h('button', { type: 'button', 'aria-label': 'Move right', onclick: () => mv(1) }, '→'),
          h('button', { type: 'button', 'aria-label': p.keep ? 'Remove page' : 'Keep page', onclick: () => { p.keep = !p.keep; draw(); } }, p.keep ? '✕' : '↺')));
    }));
    const kept = pages.filter((p) => p.keep).length;
    info.textContent = file ? `${file.name}: ${pages.length} pages, ${kept} kept. Faded pages will be left out.` : '';
  };

  const load = async (f) => {
    file = f; bytes = new Uint8Array(await f.arrayBuffer());
    pages.forEach((p) => URL.revokeObjectURL(p.url));
    pages = [];
    const doc = await openPdf(bytes);
    for (let i = 1; i <= doc.numPages; i++) {
      prog.set(i / doc.numPages, `Loading page ${i} of ${doc.numPages}…`);
      const c = await renderPage(doc, i, { scale: 0.4, maxSide: 300 });
      pages.push({ idx: i - 1, rot: 0, keep: true, url: URL.createObjectURL(await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.7))) });
      if (i % 6 === 0) draw();
    }
    prog.hide();
    await doc.destroy();
    draw();
  };
  if (ctx.files) load(ctx.files[0]).catch((e) => remark(out, 'bad', 'See me', e.message));

  const build = async (order) => {
    const { PDFDocument, degrees } = await pdfLib();
    let src;
    try { src = await PDFDocument.load(bytes); } catch { throw new Error('This PDF is locked or damaged.'); }
    const doc = await PDFDocument.create();
    const copied = await doc.copyPages(src, order.map((p) => p.idx));
    copied.forEach((pg, i) => { if (order[i].rot) pg.setRotation(degrees((pg.getRotation().angle + order[i].rot) % 360)); doc.addPage(pg); });
    return new Blob([await doc.save({ useObjectStreams: true })], { type: 'application/pdf' });
  };
  const need = () => { if (!file) throw new Error('Drop a PDF first.'); };

  const save = btn('Save arranged PDF', null, 'primary');
  save.onclick = () => busy(save, async () => {
    need();
    const kept = pages.filter((p) => p.keep);
    if (!kept.length) throw new Error('All pages are removed.');
    const blob = await build(kept);
    const fn = `${baseName(file.name)}_arranged.pdf`;
    remark(out, 'good', 'Very Good ✓', `${kept.length} pages, ${fmtBytes(blob.size)}.`, btn('Download', () => download(blob, fn), 'primary'));
    download(blob, fn);
  }, out);
  const extract = btn('Extract these pages', null);
  extract.onclick = () => busy(extract, async () => {
    need();
    const idx = parseRanges(range.value, pages.length);
    if (!idx.length) throw new Error('Type page numbers like 1-3, 5');
    const order = idx.map((i) => pages.find((p) => p.idx === i));
    const blob = await build(order);
    const fn = `${baseName(file.name)}_pages_${range.value.replace(/[^\d-]+/g, '_')}.pdf`;
    remark(out, 'good', 'Very Good ✓', `${order.length} page(s) pulled out.`, btn('Download', () => download(blob, fn), 'primary'));
    download(blob, fn);
  }, out);
  const split = btn('Split every page (ZIP)', null);
  split.onclick = () => busy(split, async () => {
    need();
    const JSZip = (await import('jszip')).default;
    const zip = new JSZip();
    const kept = pages.filter((p) => p.keep);
    for (let i = 0; i < kept.length; i++) {
      prog.set(i / kept.length, `Page ${i + 1}…`);
      zip.file(`${baseName(file.name)}_page_${String(kept[i].idx + 1).padStart(3, '0')}.pdf`, await (await build([kept[i]])).arrayBuffer());
    }
    prog.hide();
    const blob = await zip.generateAsync({ type: 'blob' });
    const fn = `${baseName(file.name)}_pages.zip`;
    remark(out, 'good', 'Very Good ✓', `${kept.length} single-page PDFs in one ZIP.`, btn('Download ZIP', () => download(blob, fn), 'primary'));
    download(blob, fn);
  }, out);

  root.append(dropzone({ accept: 'application/pdf,.pdf', title: 'Drop a PDF', hint: 'Every page shows up below', onFiles: ([f]) => load(f).catch((e) => remark(out, 'bad', 'See me', e.message)) }),
    prog.el, info, grid,
    h('div', { class: 'row-btns' }, save, split),
    h('div', { class: 'grid two' }, field('Pull out pages (by original page number)', range)), h('div', { class: 'row-btns' }, extract), out);
}
