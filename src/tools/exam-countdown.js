import { h, btn, field, input, numInput, store } from '../lib/ui.js';

export function render(root) {
  const exams = store.get('exams', []);
  const list = h('div', { class: 'tool-body' });
  const nm = input({ placeholder: 'e.g. Physics board exam' });
  const dt = h('input', { type: 'date' });
  const tot = numInput({ placeholder: 'total chapters', min: 1 });
  const done = numInput({ placeholder: 'chapters done', min: 0 });
  const save = () => store.set('exams', exams);
  const daysLeft = (d) => Math.ceil((new Date(`${d}T09:00:00`) - new Date()) / 86400000);
  const draw = () => {
    exams.sort((a, b) => a.d.localeCompare(b.d));
    list.replaceChildren(...(exams.length ? exams.map((e, i) => {
      const left = daysLeft(e.d);
      const rem = Math.max(0, (+e.t || 0) - (+e.c || 0));
      const revDays = Math.max(1, left - Math.min(3, Math.floor(left / 5))); // keep last few days for revision
      const perDay = rem && left > 0 ? rem / revDays : 0;
      const doneIn = numInput({ value: e.c, min: 0, 'aria-label': 'Chapters done' });
      doneIn.oninput = () => { e.c = doneIn.value; save(); draw(); };
      const pct = +e.t ? Math.round((Math.min(+e.c, +e.t) / +e.t) * 100) : 0;
      return h('div', { class: 'stat' },
        h('div', { class: 'row-btns', style: { justifyContent: 'space-between' } }, h('strong', {}, e.n), btn('✕', () => { exams.splice(i, 1); save(); draw(); }, 'small red')),
        h('b', { style: { color: left <= 7 ? 'var(--redpen)' : 'var(--ink)' } }, left > 0 ? `${left} day${left > 1 ? 's' : ''} left` : left === 0 ? 'Today! All the best 🍀' : 'Done'),
        h('span', {}, new Date(`${e.d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })),
        +e.t ? h('div', {}, h('div', { class: 'progress', style: { margin: '8px 0 4px' } }, h('i', { style: { width: `${pct}%` } })),
          h('span', {}, `${pct}% syllabus done · `), h('label', { class: 'field', style: { display: 'inline-flex', width: '90px' } }, doneIn), h('span', {}, ` / ${e.t} chapters`),
          left > 0 && rem ? h('p', { style: { margin: '6px 0 0' } }, `Plan: ${perDay < 1 ? `1 chapter every ${Math.round(1 / perDay)} days` : `${Math.ceil(perDay * 10) / 10} chapters a day`}, keeping the last ${left - revDays} day(s) for revision.`) : null) : null);
    }) : [h('div', { class: 'progress-text' }, 'No exams added yet.')]));
  };
  const add = btn('+ Add exam', () => {
    if (!nm.value.trim() || !dt.value) return;
    exams.push({ n: nm.value.trim(), d: dt.value, t: tot.value, c: done.value || 0 });
    nm.value = ''; tot.value = ''; done.value = '';
    save(); draw();
  }, 'primary');
  draw();
  root.append(h('div', { class: 'grid' }, field('Exam', nm), field('Date', dt), field('Total chapters', tot), field('Chapters done', done)), h('div', { class: 'row-btns' }, add), list,
    h('p', { class: 'note blue' }, 'Saved on this device. Open this page any day to see the updated countdown.'));
}
