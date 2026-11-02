import { h, field, numInput, select, round } from '../lib/ui.js';
import { CGPA_FORMULAS } from '../lib/calc.js';

export function render(root) {
  const uni = select(CGPA_FORMULAS.map((f) => ({ value: f.id, label: f.label })));
  const cg = numInput({ value: 8, min: 0, max: 10, step: 0.01 });
  const pc = numInput({ value: 75, min: 0, max: 100, step: 0.01 });
  const res1 = h('div', { class: 'bigstat' });
  const res2 = h('div', { class: 'bigstat' });
  const all = h('div', { class: 'stats' });
  const calc = () => {
    const f = CGPA_FORMULAS.find((x) => x.id === uni.value);
    const c = +cg.value;
    res1.replaceChildren(`${round(Math.max(0, f.f(c)), 2)}%`, h('small', {}, ` from ${c} CGPA`));
    res2.replaceChildren(`${round(Math.max(0, f.inv(+pc.value)), 2)}`, h('small', {}, ` CGPA for ${pc.value}%`));
    all.replaceChildren(...CGPA_FORMULAS.filter((x) => !x.max).map((x) => h('div', { class: 'stat' }, h('b', {}, `${round(Math.max(0, x.f(c)), 1)}%`), h('span', {}, x.label))));
  };
  [uni, cg, pc].forEach((el) => el.addEventListener('input', calc));
  calc();
  root.append(field('University / board', uni),
    h('div', { class: 'grid two' }, h('div', { class: 'tool-body' }, field('CGPA', cg), res1), h('div', { class: 'tool-body' }, field('Percentage (reverse)', pc), res2)),
    h('p', { class: 'note' }, 'Different universities use different formulas, and some changed theirs over the years. If your marksheet prints a conversion formula, that one is final.'),
    h('div', { class: 'subhead' }, 'Same CGPA under every formula'), all);
}
