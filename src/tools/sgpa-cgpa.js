import { h, btn, field, numInput, input, select, store, round, seg } from '../lib/ui.js';
import { UGC_GRADES, weightedAvg } from '../lib/calc.js';

export function render(root) {
  const data = store.get('sgpa', { subjects: [{ n: 'Subject 1', c: 4, g: 'A' }, { n: 'Subject 2', c: 3, g: 'B+' }], sems: [{ s: '', c: '' }] });
  let tab = 'sgpa';
  const body = h('div', { class: 'tool-body' });
  const save = () => store.set('sgpa', data);
  const tabs = seg([{ value: 'sgpa', label: 'SGPA (one semester)' }, { value: 'cgpa', label: 'CGPA (all semesters)' }], tab, (v) => { tab = v; draw(); });

  const draw = () => {
    const result = h('div', { class: 'bigstat' });
    if (tab === 'sgpa') {
      const tbody = h('tbody');
      const calc = () => {
        const v = weightedAvg(data.subjects.map((s) => ({ value: UGC_GRADES.find((g) => g.g === s.g)?.p ?? NaN, weight: +s.c })));
        const credits = data.subjects.reduce((a, s) => a + (+s.c || 0), 0);
        result.replaceChildren(Number.isFinite(v) ? round(v, 2).toFixed(2) : '—', h('small', {}, ` SGPA · ${credits} credits`));
      };
      tbody.append(...data.subjects.map((s, i) => {
        const n = input({ value: s.n, 'aria-label': 'Subject' }); n.oninput = () => { s.n = n.value; save(); };
        const c = numInput({ value: s.c, min: 0, 'aria-label': 'Credits' }); c.oninput = () => { s.c = c.value; save(); calc(); };
        const g = select(UGC_GRADES.map((x) => ({ value: x.g, label: `${x.g} (${x.p})` }))); g.value = s.g; g.onchange = () => { s.g = g.value; save(); calc(); };
        return h('tr', {}, h('td', {}, n), h('td', {}, c), h('td', {}, g), h('td', {}, btn('✕', () => { data.subjects.splice(i, 1); save(); draw(); }, 'small red')));
      }));
      calc();
      body.replaceChildren(h('div', { class: 'scroll-x' }, h('table', { class: 'tt' }, h('thead', {}, h('tr', {}, h('th', {}, 'Subject'), h('th', {}, 'Credits'), h('th', {}, 'Grade (points)'), h('th', {}, ''))), tbody)),
        h('div', { class: 'row-btns' }, btn('+ Add subject', () => { data.subjects.push({ n: `Subject ${data.subjects.length + 1}`, c: 3, g: 'A' }); save(); draw(); })),
        result, h('p', { class: 'note blue' }, 'SGPA = Σ(credits × grade points) ÷ Σ credits. Grade points follow the UGC CBCS 10-point scale (O=10 … P=4, F=0). If your university uses different points, pick the nearest grade.'));
    } else {
      const tbody = h('tbody');
      const calc = () => {
        const rows = data.sems.filter((s) => s.s !== '');
        const anyCredits = rows.some((s) => +s.c > 0);
        const v = anyCredits ? weightedAvg(rows.map((s) => ({ value: +s.s, weight: +s.c }))) : rows.reduce((a, s) => a + +s.s, 0) / (rows.length || NaN);
        result.replaceChildren(Number.isFinite(v) ? round(v, 2).toFixed(2) : '—', h('small', {}, ` CGPA · ${rows.length} semester(s)${anyCredits ? ', credit-weighted' : ', simple average'}`));
      };
      tbody.append(...data.sems.map((s, i) => {
        const a = numInput({ value: s.s, min: 0, max: 10, step: 0.01, 'aria-label': 'SGPA' }); a.oninput = () => { s.s = a.value; save(); calc(); };
        const c = numInput({ value: s.c, min: 0, placeholder: 'optional', 'aria-label': 'Credits' }); c.oninput = () => { s.c = c.value; save(); calc(); };
        return h('tr', {}, h('td', {}, `Sem ${i + 1}`), h('td', {}, a), h('td', {}, c), h('td', {}, btn('✕', () => { data.sems.splice(i, 1); save(); draw(); }, 'small red')));
      }));
      calc();
      body.replaceChildren(h('div', { class: 'scroll-x' }, h('table', { class: 'tt' }, h('thead', {}, h('tr', {}, h('th', {}, 'Semester'), h('th', {}, 'SGPA'), h('th', {}, 'Total credits'), h('th', {}, ''))), tbody)),
        h('div', { class: 'row-btns' }, btn('+ Add semester', () => { data.sems.push({ s: '', c: '' }); save(); draw(); })), result,
        h('p', { class: 'note blue' }, 'With credits filled, CGPA = Σ(SGPA × credits) ÷ Σ credits. Without credits it is a simple average.'));
    }
  };
  draw();
  root.append(tabs, body);
}
