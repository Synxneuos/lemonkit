import { h, btn, busy, remark, progress, dropzone, field, select, download, copyText, baseName } from '../lib/ui.js';

export function render(root, ctx) {
  let file = null;
  const info = h('div', { class: 'progress-text' });
  const mode = select([{ value: 'auto', label: 'Automatic (OCR only if needed)' }, { value: 'text', label: 'Text layer only (fast)' }, { value: 'ocr', label: 'Always OCR (scanned PDFs)' }]);
  const lang = select([
    { value: 'eng', label: 'OCR: English' },
    { value: 'spa', label: 'OCR: Spanish (Español)' },
    { value: 'fra', label: 'OCR: French (Français)' },
    { value: 'deu', label: 'OCR: German (Deutsch)' },
    { value: 'por', label: 'OCR: Portuguese (Português)' },
    { value: 'ara', label: 'OCR: Arabic (العربية)' },
    { value: 'chi_sim', label: 'OCR: Chinese (中文)' },
    { value: 'jpn', label: 'OCR: Japanese (日本語)' },
    { value: 'eng+spa', label: 'OCR: English + Spanish' },
    { value: 'eng+fra', label: 'OCR: English + French' },
  ]);
  const prog = progress();
  const out = h('div');
  const ta = h('textarea', { rows: 14 });
  const setFile = (f) => { file = f; info.textContent = `${f.name} ready.`; };
  if (ctx.files) setFile(ctx.files[0]);
  const go = btn('Get text', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (!file) throw new Error('Drop a PDF first.');
    const { pdfToText, openPdf, renderPage } = await import('../lib/pdf.js');
    let text = '';
    if (mode.value !== 'ocr') text = await pdfToText(file, (p, m) => prog.set(p, m));
    if (mode.value === 'ocr' || (mode.value === 'auto' && text.replace(/\s/g, '').length < 50)) {
      const { ocrImage } = await import('../lib/ocr.js');
      const doc = await openPdf(file);
      const parts = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const c = await renderPage(doc, i, { scale: 2, maxSide: 2600 });
        parts.push(await ocrImage(c, { lang: lang.value, onProgress: (p, m) => prog.set((i - 1 + p) / doc.numPages, `Page ${i}/${doc.numPages}: ${m}`) }));
      }
      await doc.destroy();
      text = parts.join('\n\n');
    }
    prog.hide();
    ta.value = text;
    remark(out, 'good', 'Very Good ✓', `${text.length.toLocaleString()} characters.`, btn('Copy', () => copyText(text)), btn('Save .txt', () => download(new Blob([text], { type: 'text/plain' }), `${baseName(file.name)}.txt`)));
  }, out);
  root.append(dropzone({ accept: 'application/pdf,.pdf', title: 'Drop a PDF', onFiles: ([f]) => setFile(f) }), info,
    h('div', { class: 'grid two' }, field('Mode', mode), field('OCR', lang)), h('div', { class: 'row-btns' }, go), prog.el, out, field('Text', ta));
}
