import { h, btn, busy, remark, download, dropzone, field, input, numInput, checkbox, fmtBytes, store } from '../lib/ui.js';
import { PRESETS, presetPx, allPresets } from '../lib/presets.js';
import { loadBitmap, drawTo, encodeToRange, cleanSignature } from '../lib/img.js';
import { cropper } from '../lib/crop.js';
import { addNameDate, todayIso, fmtDate } from '../lib/strip.js';
import { ensureFonts } from '../lib/compose.js';

export function render(root, ctx) {
  const sel = h('select', { 'aria-label': 'Exam preset' }, PRESETS.map((g) => h('optgroup', { label: g.group }, g.items.map((p) => h('option', { value: p.id }, p.label)))));
  sel.value = store.get('examPreset', 'ssc-sign');
  const spec = h('div', { class: 'note blue' });
  const cw = numInput({ value: 300, min: 20 }), ch = numInput({ value: 400, min: 20 });
  const cmin = numInput({ value: 20, min: 0 }), cmax = numInput({ value: 50, min: 1 });
  const customBox = h('div', { class: 'grid' }, field('Width (px)', cw), field('Height (px)', ch), field('Min KB', cmin), field('Max KB', cmax));
  const st = store.get('student', {});
  const nm = input({ value: st.name || '', placeholder: 'Name as in the form' });
  const dt = h('input', { type: 'date', value: todayIso() });
  const ndBox = h('div', { class: 'grid' }, field('Name on photo', nm), field('Date photo was taken', dt));
  const cleanSig = checkbox('Clean up: white paper, dark ink', true);
  const stage = h('div');
  const result = h('div', { class: 'preview-wrap' });
  const out = h('div');
  let bmp = null, crop = null;

  const preset = () => {
    const p = allPresets().find((x) => x.id === sel.value) || allPresets()[0];
    if (!p.custom) return p;
    return { ...p, px: [Math.max(20, +cw.value || 300), Math.max(20, +ch.value || 400)], minKB: Math.max(0, +cmin.value || 0), maxKB: Math.max(1, +cmax.value || 50) };
  };
  const showSpec = () => {
    const p = preset();
    const [w, ht] = presetPx(p);
    store.set('examPreset', p.id);
    spec.replaceChildren(h('b', {}, `${p.label}: `), p.note, ` Lemonkit saves it as ${w} × ${ht} px JPG inside ${p.minKB}–${p.maxKB} KB.`, h('br'),
      h('small', {}, 'Checked Dec 2026. Rules can change every year — match with the official notification before you submit.'));
    customBox.hidden = !p.custom;
    ndBox.hidden = !p.nameDate;
    cleanSig.hidden = p.kind === 'photo';
    if (crop) crop.setAspect(w / (p.nameDate ? ht * (1 - STRIP) : ht));
  };
  [sel, cw, ch, cmin, cmax].forEach((el) => el.addEventListener('input', showSpec));
  showSpec();

  const load = async (f) => {
    bmp = await loadBitmap(f);
    const p = preset();
    const [w, ht] = presetPx(p);
    crop = cropper(bmp, { aspect: w / (p.nameDate ? ht * (1 - STRIP) : ht) });
    stage.replaceChildren(h('div', { class: 'subhead' }, 'Drag the yellow box over the part to keep (corner = resize)'), crop.el);
    result.replaceChildren(); out.replaceChildren();
  };
  if (ctx.files) load(ctx.files[0]);

  const go = btn('Make it exam-ready', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (!bmp) throw new Error('Upload your photo / signature first.');
    await ensureFonts();
    const p = preset();
    const [w, ht] = presetPx(p);
    const r = crop.rect();
    const cropped = drawTo(bmp, r.w, r.h, { crop: r });
    const src = p.kind !== 'photo' && cleanSig.input.checked ? cleanSignature(cropped, { pad: 0.06 }) : cropped;
    let canvas;
    if (p.nameDate) {
      const photoH = Math.round(ht * (1 - STRIP));
      const face = drawTo(src, w, photoH, { fit: 'cover' });
      canvas = addNameDate(face, { name: nm.value, date: fmtDate(dt.value), stripRatio: (ht - photoH) / photoH });
      if (!nm.value.trim()) throw new Error('This exam needs your name printed on the photo — type it in "Name on photo".');
    } else {
      canvas = drawTo(src, w, ht, { fit: p.kind === 'photo' ? 'cover' : 'contain' });
    }
    const enc = await encodeToRange(canvas, { minKB: p.minKB, maxKB: p.maxKB, allowResize: false });
    const blob = enc.blob;
    const fn = `${p.file}.jpg`;
    const url = URL.createObjectURL(blob);
    result.replaceChildren(h('img', { src: url, alt: 'Result', style: { maxWidth: '320px' } }));
    const okSize = blob.size <= p.maxKB * 1024 && blob.size >= p.minKB * 1024;
    remark(out, okSize ? 'good' : 'bad', okSize ? 'Very Good ✓' : 'Check size',
      `${canvas.width} × ${canvas.height} px · ${fmtBytes(blob.size)} (needs ${p.minKB}–${p.maxKB} KB) · quality ${Math.round(enc.quality * 100)}%${enc.padded ? ' · padded to reach the minimum size' : ''}`,
      btn(`Download ${fn}`, () => download(blob, fn), 'primary'));
  }, out);

  root.append(field('Exam & document', sel), spec, customBox,
    dropzone({ accept: 'image/*', title: 'Upload photo / signature / thumb', hint: 'Phone camera photo is fine — crop below', onFiles: ([f]) => load(f) }),
    stage, ndBox, cleanSig, h('div', { class: 'row-btns' }, go), out, result);
}

const STRIP = 0.16; // part of the final height used by the name/date strip
