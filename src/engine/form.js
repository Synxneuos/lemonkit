// Declarative form builder used by every generic tool.
// Field: { k, l, t, v, o, min, max, step, ph, rows, hint, show(values) }
// t: num | text | area | sel | chk | color | range | date | time | dt | img | file
import { h, field } from '../lib/ui.js';
import { loadBitmap } from '../lib/img.js';

export function form(defs = [], onChange) {
  const ctrls = {};
  const wraps = {};
  const fire = () => { syncVisibility(); onChange?.(values()); };
  const els = defs.map((d) => {
    let c;
    const common = { 'aria-label': d.l };
    switch (d.t) {
      case 'area': c = h('textarea', { ...common, rows: d.rows || 4, placeholder: d.ph || '' }); c.value = d.v ?? ''; break;
      case 'sel': c = h('select', common, (d.o || []).map((o) => (Array.isArray(o) ? h('option', { value: o[0] }, o[1]) : h('option', { value: o }, o)))); c.value = d.v ?? (Array.isArray(d.o?.[0]) ? d.o[0][0] : d.o?.[0]); break;
      case 'chk': { const b = h('input', { type: 'checkbox', checked: !!d.v }); const lab = h('label', { class: 'check' }, b, d.l); ctrls[d.k] = b; wraps[d.k] = lab; b.addEventListener('change', fire); return lab; }
      case 'color': c = h('input', { ...common, type: 'color', value: d.v || '#1f3c8f' }); break;
      case 'range': c = h('input', { ...common, type: 'range', min: d.min ?? 0, max: d.max ?? 100, step: d.step ?? 1, value: d.v ?? 50 }); break;
      case 'num': c = h('input', { ...common, type: 'number', inputmode: 'decimal', step: d.step ?? 'any', min: d.min, max: d.max, placeholder: d.ph || '' }); c.value = d.v ?? ''; break;
      case 'date': case 'time': c = h('input', { ...common, type: d.t, value: d.v ?? '' }); break;
      case 'dt': c = h('input', { ...common, type: 'datetime-local', value: d.v ?? '' }); break;
      case 'img': case 'file': {
        c = h('input', { ...common, type: 'file', accept: d.t === 'img' ? 'image/*' : (d.accept || '*/*') });
        c._val = null;
        c.addEventListener('change', async () => { const f = c.files[0]; c._val = f ? (d.t === 'img' ? await loadBitmap(f) : f) : null; fire(); });
        break;
      }
      default: c = h('input', { ...common, type: 'text', placeholder: d.ph || '' }); c.value = d.v ?? '';
    }
    ctrls[d.k] = c;
    let out;
    if (d.t === 'range') {
      const val = h('b', { style: { color: 'var(--ink)', marginLeft: '6px' } }, String(c.value));
      c.addEventListener('input', () => { val.textContent = c.value; });
      out = h('label', { class: 'field' }, h('span', {}, d.l, val), c, d.hint && h('small', { class: 'progress-text' }, d.hint));
    } else out = field(d.l, c, d.hint && h('small', { class: 'progress-text' }, d.hint));
    wraps[d.k] = out;
    c.addEventListener(d.t === 'sel' || d.t === 'date' || d.t === 'color' ? 'change' : 'input', fire);
    if (d.t === 'color') c.addEventListener('input', fire);
    return out;
  });
  function values() {
    const v = {};
    for (const d of defs) {
      const c = ctrls[d.k];
      if (d.t === 'chk') v[d.k] = c.checked;
      else if (d.t === 'num' || d.t === 'range') v[d.k] = c.value === '' ? NaN : +c.value;
      else if (d.t === 'img' || d.t === 'file') v[d.k] = c._val;
      else v[d.k] = c.value;
    }
    return v;
  }
  function syncVisibility() {
    const v = values();
    for (const d of defs) if (d.show) wraps[d.k].hidden = !d.show(v);
  }
  const big = defs.filter((d) => d.t === 'area' || d.t === 'chk');
  const small = els.filter((_, i) => !(defs[i].t === 'area' || defs[i].t === 'chk'));
  const el = h('div', { class: 'tool-body', style: { gap: '10px' } },
    small.length ? h('div', { class: 'grid' }, small) : null,
    ...els.filter((_, i) => defs[i].t === 'area'),
    big.some((d) => d.t === 'chk') ? h('div', { class: 'tool-body', style: { gap: '4px' } }, els.filter((_, i) => defs[i].t === 'chk')) : null);
  if (!defs.length) el.hidden = true;
  syncVisibility();
  return { el, values, ctrls, set(k, val) { const c = ctrls[k]; if (!c) return; if (c.type === 'checkbox') c.checked = !!val; else c.value = val; fire(); } };
}
