import { h, btn, busy, remark, progress, dropzone, field, select, download, copyText } from '../lib/ui.js';

export function render(root, ctx) {
  const files = [];
  const listEl = h('div', { class: 'progress-text' });
  const lang = select([
    { value: 'eng', label: 'English' },
    { value: 'spa', label: 'Spanish (Español)' },
    { value: 'fra', label: 'French (Français)' },
    { value: 'deu', label: 'German (Deutsch)' },
    { value: 'por', label: 'Portuguese (Português)' },
    { value: 'ita', label: 'Italian (Italiano)' },
    { value: 'ara', label: 'Arabic (العربية)' },
    { value: 'chi_sim', label: 'Chinese Simplified (中文)' },
    { value: 'jpn', label: 'Japanese (日本語)' },
    { value: 'kor', label: 'Korean (한국어)' },
    { value: 'rus', label: 'Russian (Русский)' },
    { value: 'eng+spa', label: 'English + Spanish' },
    { value: 'eng+fra', label: 'English + French' },
    { value: 'eng+deu', label: 'English + German' },
    { value: 'eng+ara', label: 'English + Arabic' },
  ]);
  const prog = progress();
  const out = h('div');
  const ta = h('textarea', { rows: 12, placeholder: 'Text will appear here…' });
  const add = (fs) => { files.splice(0, files.length, ...fs); listEl.textContent = `${files.length} image(s): ${files.map((f) => f.name).join(', ')}`; };
  if (ctx.files) add(ctx.files);
  const go = btn('Read text', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (!files.length) throw new Error('Add a photo or screenshot first.');
    const { ocrImage } = await import('../lib/ocr.js');
    const parts = [];
    for (let i = 0; i < files.length; i++) {
      parts.push(await ocrImage(files[i], { lang: lang.value, onProgress: (p, m) => prog.set((i + p) / files.length, `${m} (${i + 1}/${files.length})`) }));
    }
    prog.hide();
    ta.value = parts.join('\n\n———\n\n');
    remark(out, 'good', 'Very Good ✓', 'Done. Check spellings once — handwriting can confuse OCR.', btn('Copy', () => copyText(ta.value)), btn('Save .txt', () => download(new Blob([ta.value], { type: 'text/plain' }), 'text.txt')));
  }, out);
  root.append(dropzone({ accept: 'image/*', multiple: true, title: 'Drop photos / screenshots', hint: 'Ctrl+V to paste a screenshot', onFiles: add }), listEl,
    field('Language', lang), h('p', { class: 'note' }, 'First use downloads the selected language data once (~3–15 MB). After that it works offline.'),
    h('div', { class: 'row-btns' }, go), prog.el, out, field('Text', ta));
}
