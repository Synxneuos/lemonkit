// "Where are your notes?" — shared input for study tools: type/paste, a PDF, or photos of notes (OCR).
import { h, dropzone, field, progress, seg, store } from './ui.js';

export function notesInput({ placeholder = 'Paste your notes / chapter text here…', rows = 10 } = {}) {
  let src = 'paste';
  const ta = h('textarea', { rows, placeholder, 'aria-label': 'Notes text' });
  ta.value = store.get('lastNotes', '');
  ta.addEventListener('input', () => store.set('lastNotes', ta.value.slice(0, 200000)));
  const prog = progress();
  const lang = h('select', { 'aria-label': 'Language in photo' },
    h('option', { value: 'eng' }, 'English'),
    h('option', { value: 'spa' }, 'Spanish (Español)'),
    h('option', { value: 'fra' }, 'French (Français)'),
    h('option', { value: 'deu' }, 'German (Deutsch)'),
    h('option', { value: 'por' }, 'Portuguese (Português)'),
    h('option', { value: 'ara' }, 'Arabic (العربية)'),
    h('option', { value: 'chi_sim' }, 'Chinese (中文)'),
    h('option', { value: 'jpn' }, 'Japanese (日本語)'));
  const info = h('div', { class: 'progress-text' });

  const setText = (t, label) => { ta.value = t; store.set('lastNotes', t.slice(0, 200000)); info.textContent = label; src = 'paste'; draw(); };

  const pdfBox = dropzone({
    accept: 'application/pdf,.pdf', title: 'Drop a PDF (chapter, notes, slides)', hint: 'Text is pulled out right here on your device',
    onFiles: async ([f]) => {
      const { pdfToText } = await import('./pdf.js');
      prog.set(0, 'Reading PDF…');
      try {
        const t = await pdfToText(f, (p, m) => prog.set(p, m));
        prog.hide();
        if (t.replace(/\s/g, '').length < 40) { info.textContent = 'This PDF has almost no text (it is probably scanned). Use the "Photos" tab with a screenshot, or the PDF→Text tool with OCR.'; return; }
        setText(t, `Loaded ${t.length.toLocaleString()} characters from ${f.name}`);
      } catch (e) { prog.hide(); info.textContent = e.message; }
    },
  });
  const photoBox = dropzone({
    accept: 'image/*', multiple: true, title: 'Drop photos of your notes', hint: 'Printed or neat handwriting works best',
    onFiles: async (files) => {
      const { ocrImage } = await import('./ocr.js');
      const parts = [];
      try {
        for (let i = 0; i < files.length; i++) {
          prog.set(i / files.length, `Photo ${i + 1} of ${files.length}…`);
          parts.push(await ocrImage(files[i], { lang: lang.value, onProgress: (p, m) => prog.set((i + p) / files.length, `${m} (${i + 1}/${files.length})`) }));
        }
        prog.hide();
        setText(parts.join('\n\n'), `Read text from ${files.length} photo(s). Fix any wrong words below before continuing.`);
      } catch (e) { prog.hide(); info.textContent = `OCR failed: ${e.message}`; }
    },
  });
  const body = h('div');
  const tabs = seg([{ value: 'paste', label: 'Type / paste' }, { value: 'pdf', label: 'PDF' }, { value: 'photo', label: 'Photos' }], src, (v) => { src = v; draw(); });
  const draw = () => {
    body.replaceChildren(
      src === 'paste' ? field('Notes', ta) : src === 'pdf' ? pdfBox : h('div', { class: 'tool-body' }, field('Language in the photo', lang), photoBox),
    );
    tabs.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(['paste', 'pdf', 'photo'][i] === src)));
  };
  draw();
  const el = h('div', { class: 'tool-body' }, h('div', { class: 'row-btns' }, h('b', {}, 'Your notes from:'), tabs), body, prog.el, info);
  return { el, get: () => ta.value.trim(), set: (t) => setText(t, '') };
}
