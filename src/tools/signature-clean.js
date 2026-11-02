import { h, btn, busy, remark, download, dropzone, field, select, numInput, fmtBytes, checkbox } from '../lib/ui.js';
import { loadBitmap, cleanSignature, canvasToBlob, encodeToRange, drawTo } from '../lib/img.js';

export function render(root, ctx) {
  let bmp = null;
  const ink = select([{ value: 'keep', label: 'Keep ink colour' }, { value: 'black', label: 'Make it black' }, { value: 'blue', label: 'Make it blue' }]);
  const dark = h('input', { type: 'range', min: 90, max: 210, value: 150, 'aria-label': 'Ink darkness' });
  const fmt = select([{ value: 'png', label: 'PNG (transparent background)' }, { value: 'jpg', label: 'JPG (white background)' }]);
  const maxKB = numInput({ placeholder: 'optional, e.g. 20', min: 1 });
  const keepWide = checkbox('Add a little white space around it', true);
  const preview = h('div', { class: 'preview-wrap' });
  const out = h('div');
  let cleaned = null;
  const refresh = () => {
    if (!bmp) return;
    try {
      cleaned = cleanSignature(bmp, { ink: ink.value, threshold: +dark.value, transparent: fmt.value === 'png', pad: keepWide.input.checked ? 0.08 : 0.01 });
      const s = Math.min(1, 480 / cleaned.width);
      preview.replaceChildren(drawTo(cleaned, cleaned.width * s, cleaned.height * s, { bg: fmt.value === 'png' ? null : '#fff' }));
      out.replaceChildren();
    } catch (e) { remark(out, 'bad', 'See me', e.message); }
  };
  [ink, dark, fmt, keepWide.input].forEach((el) => el.addEventListener('input', refresh));
  const load = async (f) => { bmp = await loadBitmap(f); refresh(); };
  if (ctx.files) load(ctx.files[0]);
  const go = btn('Save signature', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (!cleaned) throw new Error('Upload a photo of your signature first.');
    let blob;
    if (fmt.value === 'png') blob = await canvasToBlob(cleaned, 'image/png');
    else if (+maxKB.value) blob = (await encodeToRange(drawTo(cleaned, cleaned.width, cleaned.height), { maxKB: +maxKB.value, allowResize: true })).blob;
    else blob = await canvasToBlob(drawTo(cleaned, cleaned.width, cleaned.height), 'image/jpeg', 0.95);
    const fn = `signature.${fmt.value}`;
    remark(out, 'good', 'Very Good ✓', `${cleaned.width} × ${cleaned.height}px, ${fmtBytes(blob.size)}. For exam forms, run it through "Exam Photo & Signature Resizer" for exact size.`, btn('Download', () => download(blob, fn), 'primary'));
    download(blob, fn);
  }, out);
  root.append(dropzone({ accept: 'image/*', title: 'Photo of your signature on white paper', hint: 'Sign with a dark pen, click in daylight', onFiles: ([f]) => load(f) }),
    h('div', { class: 'grid' }, field('Ink', ink), field('Ink darkness (move if lines break or paper shows)', dark), field('Save as', fmt), field('Max KB (JPG only)', maxKB)),
    keepWide, preview, h('div', { class: 'row-btns' }, go), out);
}
