import { h, btn, busy, remark, progress, download, dropzone, field, select, fmtBytes, baseName } from '../lib/ui.js';
import { loadBitmap, drawTo, dims, canvasToBlob } from '../lib/img.js';

export function render(root, ctx) {
  const files = [];
  const listEl = h('div', { class: 'files' });
  const fmt = select([{ value: 'image/jpeg', label: 'JPG' }, { value: 'image/png', label: 'PNG' }, { value: 'image/webp', label: 'WebP' }]);
  const q = select([{ value: '0.95', label: 'Best' }, { value: '0.88', label: 'High', selected: true }, { value: '0.75', label: 'Medium' }]);
  const prog = progress();
  const out = h('div');
  const draw = () => listEl.replaceChildren(...files.map((f, i) => h('div', { class: 'fileitem' }, h('span', { class: 'nm' }, f.name), h('span', { class: 'sz' }, fmtBytes(f.size)), btn('✕', () => { files.splice(i, 1); draw(); }, 'small red'))));
  const add = (fs) => { files.push(...fs); draw(); };
  if (ctx.files) add(ctx.files);
  const go = btn('Convert', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (!files.length) throw new Error('Add images first.');
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[fmt.value];
    const res = [];
    for (let i = 0; i < files.length; i++) {
      prog.set(i / files.length, `Image ${i + 1}…`);
      const b = await loadBitmap(files[i]);
      const { w, h: ht } = dims(b);
      const c = drawTo(b, w, ht, { bg: fmt.value === 'image/jpeg' ? '#fff' : null });
      res.push({ name: `${baseName(files[i].name)}.${ext}`, blob: await canvasToBlob(c, fmt.value, +q.value) });
    }
    prog.hide();
    if (res.length === 1) {
      remark(out, 'good', 'Very Good ✓', `${res[0].name}, ${fmtBytes(res[0].blob.size)}`, btn('Download', () => download(res[0].blob, res[0].name), 'primary'));
      download(res[0].blob, res[0].name);
    } else {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      res.forEach((r) => zip.file(r.name, r.blob));
      const z = await zip.generateAsync({ type: 'blob' });
      remark(out, 'good', 'Very Good ✓', `${res.length} images converted.`, btn('Download ZIP', () => download(z, `converted_${ext}.zip`), 'primary'));
      download(z, `converted_${ext}.zip`);
    }
  }, out);
  root.append(dropzone({ accept: 'image/*', multiple: true, title: 'Drop images', onFiles: add }), listEl,
    h('div', { class: 'grid' }, field('Convert to', fmt), field('Quality', q)), h('div', { class: 'row-btns' }, go), prog.el, out);
}
