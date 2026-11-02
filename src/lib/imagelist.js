// A reorderable list of photos (thumbnails with ← → ⟳ ✕). Used by the scanner, assignment and merge tools.
import { h, dropzone } from './ui.js';
import { loadBitmap, drawTo, dims } from './img.js';

export function imageList({ title = 'Drop photos (or click to choose)', hint = 'JPG, PNG or WebP — you can add more later', onChange } = {}) {
  const items = []; // { file, bmp, rotate, url }
  const grid = h('div', { class: 'thumbs' });
  const count = h('div', { class: 'progress-text' });

  const draw = () => {
    grid.replaceChildren(...items.map((it, i) => {
      const img = h('img', { src: it.url, alt: it.file.name, style: { transform: `rotate(${it.rotate}deg)` } });
      const mv = (d) => { const j = i + d; if (j < 0 || j >= items.length) return; [items[i], items[j]] = [items[j], items[i]]; draw(); };
      return h('div', { class: 'thumb' }, h('span', { class: 'no' }, String(i + 1)), img,
        h('div', { class: 'cap', title: it.file.name }, it.file.name),
        h('div', { class: 'tb' },
          h('button', { type: 'button', title: 'Move left', 'aria-label': 'Move left', onclick: () => mv(-1) }, '←'),
          h('button', { type: 'button', title: 'Rotate', 'aria-label': 'Rotate', onclick: () => { it.rotate = (it.rotate + 90) % 360; draw(); } }, '⟳'),
          h('button', { type: 'button', title: 'Move right', 'aria-label': 'Move right', onclick: () => mv(1) }, '→'),
          h('button', { type: 'button', title: 'Remove', 'aria-label': 'Remove', onclick: () => { URL.revokeObjectURL(it.url); items.splice(i, 1); draw(); } }, '✕')));
    }));
    count.textContent = items.length ? `${items.length} photo(s). Use ← → to change the order, ⟳ to turn a sideways page.` : '';
    onChange?.(items);
  };

  const add = async (files) => {
    for (const f of files) {
      try {
        const bmp = await loadBitmap(f);
        const { w, h: ht } = dims(bmp);
        const s = Math.min(1, 360 / Math.max(w, ht));
        const thumb = drawTo(bmp, w * s, ht * s);
        const url = URL.createObjectURL(await new Promise((r) => thumb.toBlob(r, 'image/jpeg', 0.7)));
        items.push({ file: f, bmp, rotate: 0, url });
      } catch (e) { count.textContent = e.message; }
    }
    draw();
  };

  const el = h('div', { class: 'tool-body' }, dropzone({ accept: 'image/*', multiple: true, title, hint, onFiles: add }), count, grid);
  return { el, items, add, clear: () => { items.splice(0).forEach((i) => URL.revokeObjectURL(i.url)); draw(); } };
}
