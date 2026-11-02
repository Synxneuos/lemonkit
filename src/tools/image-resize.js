import { h, btn, busy, remark, download, dropzone, field, numInput, select, checkbox, fmtBytes, baseName } from '../lib/ui.js';
import { loadBitmap, drawTo, dims, canvasToBlob, cmToPx, inToPx } from '../lib/img.js';
import { cropper } from '../lib/crop.js';

const ASPECTS = [
  { value: '', label: 'Free crop' }, { value: '1', label: 'Square 1:1' }, { value: '0.7778', label: 'Passport 3.5 × 4.5 cm' },
  { value: '0.75', label: '3:4 portrait' }, { value: '1.3333', label: '4:3' }, { value: '1.7778', label: '16:9' }, { value: '0.5625', label: '9:16 (story)' },
];

export function render(root, ctx) {
  let bmp = null, file = null, crop = null;
  const unit = select([{ value: 'px', label: 'Pixels' }, { value: 'cm', label: 'Centimetres' }, { value: 'in', label: 'Inches' }]);
  const W = numInput({ min: 1 }), H = numInput({ min: 1 });
  const dpi = numInput({ value: 200, min: 50, max: 1200 });
  const lock = checkbox('Keep proportions', true);
  const aspect = select(ASPECTS);
  const fmt = select([{ value: 'image/jpeg', label: 'JPG' }, { value: 'image/png', label: 'PNG' }, { value: 'image/webp', label: 'WebP' }]);
  const q = h('input', { type: 'range', min: 40, max: 100, value: 92, 'aria-label': 'Quality' });
  const stage = h('div');
  const out = h('div');
  const dpiF = field('DPI', dpi);
  const ratio = () => { const r = crop?.rect(); return r ? r.w / r.h : 1; };
  const toPx = (v) => (unit.value === 'px' ? Math.round(v) : unit.value === 'cm' ? cmToPx(v, +dpi.value) : inToPx(v, +dpi.value));
  const fromPx = (p) => (unit.value === 'px' ? p : unit.value === 'cm' ? +(p / +dpi.value * 2.54).toFixed(2) : +(p / +dpi.value).toFixed(2));
  const setDefault = () => { const r = crop?.rect(); if (r) { W.value = fromPx(r.w); H.value = fromPx(r.h); } };
  unit.onchange = () => { dpiF.hidden = unit.value === 'px'; setDefault(); };
  dpiF.hidden = true;
  W.addEventListener('input', () => { if (lock.input.checked && +W.value) H.value = fromPx(Math.round(toPx(+W.value) / ratio())); });
  H.addEventListener('input', () => { if (lock.input.checked && +H.value) W.value = fromPx(Math.round(toPx(+H.value) * ratio())); });
  aspect.onchange = () => { crop?.setAspect(+aspect.value || null); setDefault(); };
  const load = async (f) => {
    file = f; bmp = await loadBitmap(f);
    crop = cropper(bmp, { aspect: +aspect.value || null });
    crop.onChange = setDefault;
    const { w, h: ht } = dims(bmp);
    stage.replaceChildren(h('div', { class: 'progress-text' }, `Original: ${w} × ${ht}px, ${fmtBytes(f.size)}. Drag the box to crop.`), crop.el);
    setDefault();
  };
  if (ctx.files) load(ctx.files[0]);
  const go = btn('Resize & save', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (!bmp) throw new Error('Upload an image first.');
    const w = toPx(+W.value), hgt = toPx(+H.value);
    if (!(w > 0 && hgt > 0) || w > 12000 || hgt > 12000) throw new Error('Width/height must be between 1 and 12000 px.');
    const c = drawTo(bmp, w, hgt, { crop: crop.rect(), fit: 'stretch', bg: fmt.value === 'image/jpeg' ? '#fff' : null });
    const blob = await canvasToBlob(c, fmt.value, +q.value / 100);
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[fmt.value];
    const fn = `${baseName(file.name)}_${w}x${hgt}.${ext}`;
    remark(out, 'good', 'Very Good ✓', `${w} × ${hgt}px, ${fmtBytes(blob.size)}.`, btn('Download', () => download(blob, fn), 'primary'));
    download(blob, fn);
  }, out);
  root.append(dropzone({ accept: 'image/*', title: 'Drop an image', onFiles: ([f]) => load(f) }),
    h('div', { class: 'grid' }, field('Crop shape', aspect), field('Unit', unit), dpiF, field('Width', W), field('Height', H), field('Format', fmt), field('Quality', q)),
    lock, stage, h('div', { class: 'row-btns' }, go), out);
}
