import { h, field, numInput, seg, round } from '../lib/ui.js';
import { marksNeeded, finalNeededWeighted } from '../lib/calc.js';

export function render(root) {
  let mode = 'marks';
  const body = h('div', { class: 'tool-body' });
  const tabs = seg([{ value: 'marks', label: 'By marks' }, { value: 'weight', label: 'By weightage %' }], mode, (v) => { mode = v; draw(); });
  const draw = () => {
    const res = h('div', { class: 'tool-body' });
    if (mode === 'marks') {
      const ob = numInput({ value: 18 }), of = numInput({ value: 30 }), fm = numInput({ value: 70 }), tg = numInput({ value: 60 }), ps = numInput({ value: 33 });
      const calc = () => {
        const t = marksNeeded(+ob.value, +of.value, +fm.value, +tg.value);
        const p = marksNeeded(+ob.value, +of.value, +fm.value, +ps.value);
        const line = (r, label) => (r.already ? `${label}: already done ✓ (any score works).` : r.possible ? `${label}: need ${Math.ceil(round(r.need, 4))} / ${fm.value} in the final (${round(r.pctOfFinal, 1)}%).` : `${label}: not possible — you'd need ${Math.ceil(r.need)} but the final is out of ${fm.value}.`);
        res.replaceChildren(h('div', { class: 'bigstat' }, t.already ? '✓' : t.possible ? Math.ceil(round(t.need, 4)) : '✗', h('small', {}, ` / ${fm.value} needed for ${tg.value}%`)), h('p', {}, line(t, `Target ${tg.value}%`)), h('p', {}, line(p, `Pass ${ps.value}%`)));
      };
      [ob, of, fm, tg, ps].forEach((e) => e.addEventListener('input', calc));
      body.replaceChildren(h('div', { class: 'grid' }, field('Marks you have so far', ob), field('Out of', of), field('Final exam is out of', fm), field('Target % overall', tg), field('Passing % overall', ps)), res);
      calc();
    } else {
      const cur = numInput({ value: 72 }), w = numInput({ value: 40 }), tg = numInput({ value: 80 });
      const calc = () => {
        const f = finalNeededWeighted(+cur.value, +w.value, +tg.value);
        res.replaceChildren(h('div', { class: 'bigstat' }, Number.isFinite(f) ? `${round(Math.max(0, f), 1)}%` : '—', h('small', {}, ' needed in the final')),
          h('p', {}, !Number.isFinite(f) ? 'Weightage of the work done must be below 100%.' : f > 100 ? 'Over 100% — this target is out of reach; aim a bit lower.' : f <= 0 ? 'You have already reached the target ✓' : `Score ${round(f, 1)}% in the final (worth ${100 - +w.value}% of the grade) to finish at ${tg.value}%.`));
      };
      [cur, w, tg].forEach((e) => e.addEventListener('input', calc));
      body.replaceChildren(h('div', { class: 'grid' }, field('Your current average %', cur), field('…which counts for (% of grade)', w), field('Target final grade %', tg)), res);
      calc();
    }
  };
  draw();
  root.append(tabs, body);
}
