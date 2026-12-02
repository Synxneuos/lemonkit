import { h, btn, field, select, numInput, store, download } from '../lib/ui.js';
import { makeCanvas, canvasToBlob } from '../lib/img.js';
import { ensureFonts } from '../lib/compose.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const PALETTE = ['#ffd8a8', '#c7ebbf', '#e3d4ff', '#bfe3f5', '#ffcfdc', '#fff3a8', '#d6e4c3', '#f9d5bb', '#cde0ff', '#ffe0f0'];
const colorFor = (s) => { if (!s.trim()) return '#ffffff'; let x = 0; for (const ch of s.toLowerCase().trim()) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return PALETTE[x % PALETTE.length]; };

export function render(root) {
  const data = store.get('tt', { days: 6, periods: 7, times: ['9:00', '9:50', '10:40', '11:30', '12:20', '1:40', '2:30', '3:20', '4:10', '5:00'], cells: {}, title: 'My Timetable' });
  const daysSel = select([{ value: '5', label: 'Mon–Fri' }, { value: '6', label: 'Mon–Sat' }, { value: '7', label: 'Mon–Sun' }]);
  daysSel.value = String(data.days);
  const periods = numInput({ value: data.periods, min: 1, max: 10 });
  const size = select([{ value: 'phone', label: 'Phone wallpaper (1080 × 1920)' }, { value: 'wide', label: 'Landscape / print (1920 × 1080)' }]);
  const wrap = h('div', { class: 'scroll-x' });
  const save = () => store.set('tt', data);
  const draw = () => {
    const D = DAYS.slice(0, data.days);
    const head = h('tr', {}, h('th', {}, 'Day / Time'), ...Array.from({ length: data.periods }, (_, p) => {
      const t = h('input', { value: data.times[p] || '', 'aria-label': `Period ${p + 1} time` });
      t.oninput = () => { data.times[p] = t.value; save(); };
      return h('th', {}, h('div', {}, `P${p + 1}`), t);
    }));
    const rows = D.map((d) => h('tr', {}, h('th', {}, d), ...Array.from({ length: data.periods }, (_, p) => {
      const key = `${d}-${p}`;
      const inp = h('input', { value: data.cells[key] || '', 'aria-label': `${d} period ${p + 1}` });
      const td = h('td', { style: { background: colorFor(inp.value) } }, inp);
      inp.oninput = () => { data.cells[key] = inp.value; td.style.background = colorFor(inp.value); save(); };
      return td;
    })));
    wrap.replaceChildren(h('table', { class: 'tt' }, h('thead', {}, head), h('tbody', {}, rows)));
  };
  daysSel.onchange = () => { data.days = +daysSel.value; save(); draw(); };
  periods.oninput = () => { data.periods = Math.max(1, Math.min(10, +periods.value || 1)); save(); draw(); };
  const titleIn = h('input', { value: data.title, 'aria-label': 'Title' });
  titleIn.oninput = () => { data.title = titleIn.value; save(); };
  const png = btn('Save as image', async () => {
    await ensureFonts();
    const [W, H] = size.value === 'phone' ? [1080, 1920] : [1920, 1080];
    const c = makeCanvas(W, H), x = c.getContext('2d');
    x.fillStyle = '#fdfaf1'; x.fillRect(0, 0, W, H);
    const D = DAYS.slice(0, data.days);
    const portrait = H > W;
    // portrait: rows = periods, cols = days (fits a phone better); landscape: rows = days
    const rowsN = portrait ? data.periods : D.length, colsN = portrait ? D.length : data.periods;
    const top = portrait ? 330 : 170, left = portrait ? 150 : 170, pad = 40;
    const cw = (W - left - pad) / colsN, ch = (H - top - pad) / (rowsN + 0.6);
    x.fillStyle = '#1f3c8f'; x.font = `700 ${portrait ? 78 : 64}px Kalam, cursive`; x.textAlign = 'center'; x.fillText(data.title || 'Timetable', W / 2, portrait ? 180 : 110);
    x.font = `600 ${Math.min(34, cw / 4)}px Inter, sans-serif`; x.fillStyle = '#5a3a1f';
    const headH = ch * 0.6;
    for (let j = 0; j < colsN; j++) x.fillText(portrait ? D[j] : `P${j + 1} ${data.times[j] || ''}`, left + cw * j + cw / 2, top + headH * 0.65);
    for (let i = 0; i < rowsN; i++) {
      x.textAlign = 'right'; x.fillStyle = '#5a3a1f'; x.font = `600 ${Math.min(30, ch / 3)}px Inter, sans-serif`;
      x.fillText(portrait ? (data.times[i] || `P${i + 1}`) : D[i], left - 14, top + headH + ch * i + ch / 2 + 10);
      for (let j = 0; j < colsN; j++) {
        const key = portrait ? `${D[j]}-${i}` : `${D[i]}-${j}`;
        const v = (data.cells[key] || '').trim();
        const X = left + cw * j, Y = top + headH + ch * i;
        x.fillStyle = colorFor(v); x.fillRect(X + 4, Y + 4, cw - 8, ch - 8);
        x.strokeStyle = '#d2c4a4'; x.lineWidth = 2; x.strokeRect(X + 4, Y + 4, cw - 8, ch - 8);
        if (v) {
          x.fillStyle = '#1d1d1d'; x.textAlign = 'center';
          let fs = Math.min(40, ch / 2.6); x.font = `500 ${fs}px Kalam, cursive`;
          while (x.measureText(v).width > cw - 20 && fs > 14) { fs -= 1; x.font = `500 ${fs}px Kalam, cursive`; }
          x.fillText(v, X + cw / 2, Y + ch / 2 + fs / 3);
        }
      }
    }
    x.textAlign = 'center'; x.fillStyle = '#9b8a6a'; x.font = '400 26px Inter, sans-serif'; x.fillText('made with Lemonkit', W / 2, H - 14);
    download(await canvasToBlob(c, 'image/png'), 'timetable.png');
  }, 'primary');
  draw();
  root.append(h('div', { class: 'grid' }, field('Title', titleIn), field('Days', daysSel), field('Periods per day', periods), field('Image size', size)),
    wrap, h('p', { class: 'progress-text' }, 'Same subject name = same colour. Everything is saved on this device.'), h('div', { class: 'row-btns' }, png,
      btn('Clear all', () => { data.cells = {}; save(); draw(); }, 'red')));
}
