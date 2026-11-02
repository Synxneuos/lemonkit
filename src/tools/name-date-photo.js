import { h, btn, busy, remark, download, dropzone, field, input, numInput, select, fmtBytes, store, baseName } from '../lib/ui.js';
import { loadBitmap, drawTo, dims, encodeToRange, canvasToBlob } from '../lib/img.js';
import { addNameDate, todayIso, fmtDate } from '../lib/strip.js';
import { ensureFonts } from '../lib/compose.js';

export function render(root, ctx) {
  let bmp = null, file = null;
  const st = store.get('student', {});
  const nm = input({ value: st.name || '', placeholder: 'Your name' });
  const dt = h('input', { type: 'date', value: todayIso() });
  const strip = select([{ value: '0.14', label: 'Thin' }, { value: '0.18', label: 'Normal', selected: true }, { value: '0.24', label: 'Thick' }]);
  const color = select([{ value: '#000000', label: 'Black text' }, { value: '#1f3c8f', label: 'Blue text' }]);
  const minKB = numInput({ placeholder: 'optional', min: 0 });
  const maxKB = numInput({ placeholder: 'optional', min: 1 });
  const preview = h('div', { class: 'preview-wrap' });
  const out = h('div');
  const build = () => {
    if (!bmp) return null;
    const { w, h: ht } = dims(bmp);
    const s = Math.min(1, 1200 / Math.max(w, ht));
    return addNameDate(drawTo(bmp, w * s, ht * s), { name: nm.value, date: fmtDate(dt.value), stripRatio: +strip.value, color: color.value });
  };
  const refresh = async () => { await ensureFonts(); const c = build(); if (c) { const s = Math.min(1, 300 / c.width); preview.replaceChildren(drawTo(c, c.width * s, c.height * s)); } };
  [nm, dt, strip, color].forEach((el) => el.addEventListener('input', refresh));
  const load = async (f) => { file = f; bmp = await loadBitmap(f); refresh(); };
  if (ctx.files) load(ctx.files[0]);
  const go = btn('Save photo', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (!bmp) throw new Error('Upload a photo first.');
    if (!nm.value.trim()) throw new Error('Type your name.');
    await ensureFonts();
    const c = build();
    let blob;
    if (+maxKB.value) blob = (await encodeToRange(c, { minKB: +minKB.value || 0, maxKB: +maxKB.value, allowResize: true })).blob;
    else blob = await canvasToBlob(c, 'image/jpeg', 0.92);
    const fn = `${baseName(file.name)}_name_date.jpg`;
    remark(out, 'good', 'Very Good ✓', `${c.width} × ${c.height}px, ${fmtBytes(blob.size)}. Tip: use the Exam Photo tool if you also need exact pixels.`, btn('Download', () => download(blob, fn), 'primary'));
    download(blob, fn);
  }, out);
  root.append(dropzone({ accept: 'image/*', title: 'Upload your photo', onFiles: ([f]) => load(f) }),
    h('div', { class: 'grid' }, field('Name', nm), field('Date of photo', dt), field('Strip', strip), field('Text colour', color), field('Min KB', minKB), field('Max KB', maxKB)),
    h('div', { class: 'row-btns' }, go), out, preview);
}
