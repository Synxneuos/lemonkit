import { h, btn, field, numInput, input, store, round } from '../lib/ui.js';
import { attendance } from '../lib/calc.js';

export function render(root) {
  const saved = store.get('attendance', { req: 75, rows: [{ s: 'Overall', held: '', att: '', left: '' }] });
  const req = numInput({ value: saved.req, min: 1, max: 100 });
  const tbody = h('tbody');
  const out = h('div', { class: 'tool-body' });
  const rows = saved.rows;

  const save = () => store.set('attendance', { req: +req.value || 75, rows });
  const draw = () => {
    tbody.replaceChildren(...rows.map((r, i) => {
      const cell = (key, attrs) => { const el = key === 's' ? input({ value: r[key], ...attrs }) : numInput({ value: r[key], min: 0, ...attrs }); el.addEventListener('input', () => { r[key] = el.value; save(); calc(); }); return h('td', {}, el); };
      return h('tr', {}, cell('s', { 'aria-label': 'Subject' }), cell('held', { 'aria-label': 'Classes held' }), cell('att', { 'aria-label': 'Classes attended' }), cell('left', { 'aria-label': 'Classes left this semester', placeholder: 'optional' }),
        h('td', {}, rows.length > 1 ? btn('✕', () => { rows.splice(i, 1); save(); draw(); }, 'small red') : ''));
    }));
    calc();
  };
  const calc = () => {
    const r = (+req.value || 75) / 100;
    out.replaceChildren(...rows.filter((x) => +x.held > 0).map((x) => {
      const H = +x.held, A = Math.min(+x.att || 0, H), R = x.left === '' ? null : +x.left;
      const a = attendance(H, A, r, R);
      const good = a.pct >= r;
      const lines = [];
      if (good) lines.push(a.canSkip > 0 ? `You can skip the next ${a.canSkip} class${a.canSkip > 1 ? 'es' : ''} and still stay at ${req.value}%+.` : `Exactly on the line — don't skip the next class.`);
      else lines.push(Number.isFinite(a.mustAttend) ? `Attend the next ${a.mustAttend} class${a.mustAttend > 1 ? 'es' : ''} in a row to reach ${req.value}%.` : 'Need 100% — attend everything.');
      if (R != null) lines.push(a.possible
        ? `Of the ${R} classes left, attend at least ${a.needOfRemaining} (you can miss ${a.canSkipOfRemaining}). Best possible final: ${round(a.bestFinal * 100, 1)}%.`
        : `Even attending all ${R} remaining classes ends at ${round(a.bestFinal * 100, 1)}% — talk to your teacher / HOD about condonation.`);
      return h('div', { class: 'stat' }, h('span', {}, x.s || 'Subject'), h('b', { style: { color: good ? 'var(--tick)' : 'var(--redpen)' } }, `${round(a.pct * 100, 2)}%`), h('span', {}, `${A}/${H} attended`), ...lines.map((l) => h('p', { style: { margin: '6px 0 0', fontSize: '14.5px' } }, l)));
    }));
    if (!out.childNodes.length) out.append(h('div', { class: 'progress-text' }, 'Fill classes held and attended to see your status.'));
  };
  req.addEventListener('input', () => { save(); calc(); });
  draw();
  root.append(field('Required attendance (%)', req),
    h('div', { class: 'scroll-x' }, h('table', { class: 'tt' }, h('thead', {}, h('tr', {}, h('th', {}, 'Subject'), h('th', {}, 'Classes held'), h('th', {}, 'Attended'), h('th', {}, 'Classes left (sem)'), h('th', {}, ''))), tbody)),
    h('div', { class: 'row-btns' }, btn('+ Add subject', () => { rows.push({ s: `Subject ${rows.length + 1}`, held: '', att: '', left: '' }); save(); draw(); })),
    out, h('p', { class: 'note blue' }, 'Saved on this device only. Many colleges need 75%; some allow condonation down to ~65% with a medical certificate — check your college rule.'));
}
