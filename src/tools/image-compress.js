import { h, btn, busy, remark, progress, download, dropzone, field, numInput, checkbox, fmtBytes, baseName } from '../lib/ui.js';
import { loadBitmap, drawTo, dims, encodeToRange } from '../lib/img.js';

export function render(root, ctx) {
  const files = [];
  const listEl = h('div', { class: 'files' });
  const minKB = numInput({ value: 20, min: 0 });
  const maxKB = numInput({ value: 50, min: 1 });
  const allow = checkbox('Allow making the picture smaller (pixels) if needed', true);
  const prog = progress();
  const out = h('div');
  const draw = () => listEl.replaceChildren(...files.map((f, i) => h('div', { class: 'fileitem' }, h('span', { class: 'nm' }, f.file.name),
    h('span', { class: 'sz' }, f.out ? `${fmtBytes(f.file.size)} → ${fmtBytes(f.out.size)}` : fmtBytes(f.file.size)),
    f.out && btn('Save', () => download(f.out, `${baseName(f.file.name)}_${Math.round(f.out.size / 1024)}kb.jpg`), 'small'),
    btn('✕', () => { files.splice(i, 1); draw(); }, 'small red'))));
  const add = (fs) => { files.push(...fs.map((file) => ({ file, out: null }))); draw(); };
  if (ctx.files) add(ctx.files);
  const go = btn('Compress', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (!files.length) throw new Error('Add an image first.');
    const mx = +maxKB.value, mn = +minKB.value || 0;
    if (!(mx > 0) || mn >= mx) throw new Error('Max KB must be bigger than Min KB.');
    for (let i = 0; i < files.length; i++) {
      prog.set(i / files.length, `Image ${i + 1} of ${files.length}…`);
      const bmp = await loadBitmap(files[i].file);
      const { w, h: ht } = dims(bmp);
      const s = Math.min(1, 4000 / Math.max(w, ht));
      files[i].out = (await encodeToRange(drawTo(bmp, w * s, ht * s), { minKB: mn, maxKB: mx, allowResize: allow.input.checked })).blob;
    }
    prog.hide();
    draw();
    if (files.length === 1) {
      const f = files[0];
      const fn = `${baseName(f.file.name)}_${Math.round(f.out.size / 1024)}kb.jpg`;
      remark(out, 'good', 'Very Good ✓', `${fmtBytes(f.file.size)} → ${fmtBytes(f.out.size)}`, btn('Download', () => download(f.out, fn), 'primary'));
      download(f.out, fn);
    } else {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      files.forEach((f) => zip.file(`${baseName(f.file.name)}_${Math.round(f.out.size / 1024)}kb.jpg`, f.out));
      const z = await zip.generateAsync({ type: 'blob' });
      remark(out, 'good', 'Very Good ✓', `${files.length} images done.`, btn('Download all (ZIP)', () => download(z, 'compressed_images.zip'), 'primary'));
    }
  }, out);
  root.append(dropzone({ accept: 'image/*', multiple: true, title: 'Drop images', onFiles: add }), listEl,
    h('div', { class: 'grid' }, field('Min KB', minKB), field('Max KB', maxKB)), allow, h('div', { class: 'row-btns' }, go), prog.el, out);
}
