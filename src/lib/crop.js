// Drag-to-crop box. aspect = width/height (locked) or null (free). Works with mouse and touch.
import { h } from './ui.js';
import { drawTo, dims } from './img.js';

export function cropper(src, { aspect = null, maxW = 560 } = {}) {
  const { w: sw, h: sh } = dims(src);
  const scale = Math.min(1, maxW / sw, 520 / sh);
  const view = drawTo(src, sw * scale, sh * scale, { bg: null });
  const box = h('div', { class: 'crop-box' }, h('span', { class: 'hdl' }));
  const stage = h('div', { class: 'crop-stage' }, view, box);
  let r = initial(aspect);

  function initial(a) {
    if (!a) return { x: 0, y: 0, w: sw, h: sh };
    let w = sw, ht = sw / a;
    if (ht > sh) { ht = sh; w = sh * a; }
    w *= 0.92; ht *= 0.92;
    return { x: (sw - w) / 2, y: (sh - ht) / 2, w, h: ht };
  }
  // the displayed canvas may be CSS-scaled further on small screens
  const k = () => view.getBoundingClientRect().width / sw || scale;
  function paint() {
    const f = k();
    Object.assign(box.style, { left: `${r.x * f}px`, top: `${r.y * f}px`, width: `${r.w * f}px`, height: `${r.h * f}px` });
  }
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    const resize = e.target.classList.contains('hdl');
    if (!resize && e.target !== box) return;
    e.preventDefault();
    stage.setPointerCapture(e.pointerId);
    drag = { resize, x: e.clientX, y: e.clientY, r: { ...r } };
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const f = k();
    const dx = (e.clientX - drag.x) / f, dy = (e.clientY - drag.y) / f;
    if (drag.resize) {
      let w = Math.max(20, drag.r.w + dx), ht = aspect ? w / aspect : Math.max(20, drag.r.h + dy);
      if (drag.r.x + w > sw) { w = sw - drag.r.x; if (aspect) ht = w / aspect; }
      if (drag.r.y + ht > sh) { ht = sh - drag.r.y; if (aspect) w = ht * aspect; }
      r = { ...drag.r, w, h: ht };
    } else {
      r = { ...drag.r, x: Math.min(sw - drag.r.w, Math.max(0, drag.r.x + dx)), y: Math.min(sh - drag.r.h, Math.max(0, drag.r.y + dy)) };
    }
    paint();
    onchange?.();
  });
  const end = () => { if (drag) { drag = null; onchange?.(); } };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  let onchange = null;
  requestAnimationFrame(paint);
  window.addEventListener('resize', paint);
  return {
    el: stage,
    rect: () => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) }),
    setAspect(a) { aspect = a; r = initial(a); paint(); },
    set onChange(fn) { onchange = fn; },
    paint,
  };
}
