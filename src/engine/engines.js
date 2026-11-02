// Generic tool engines. A tool definition says WHAT to do; the engine draws the page
// (inputs, options, live preview, outputs, downloads) so every tool looks and behaves the same.
import { h, btn, busy, remark, progress, download, dropzone, fmtBytes, copyText, baseName, toast, store } from '../lib/ui.js';
import { form } from './form.js';
import { loadBitmap, drawTo, dims, canvasToBlob, makeCanvas } from '../lib/img.js';

const debounce = (fn, ms = 180) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------------- shared output renderers ---------------- */
export function renderResult(host, r, { ext = 'txt', name = 'output', mono = false } = {}) {
  host.replaceChildren();
  if (r == null || r === '') return;
  if (typeof r === 'string') r = { text: r };
  if (r.error) { remark(host, 'bad', 'See me', r.error); return; }
  const parts = [];
  if (r.note) parts.push(h('div', { class: 'note blue' }, r.note));
  if (r.big != null) parts.push(h('div', { class: 'bigstat' }, String(r.big), r.bigSub ? h('small', {}, ` ${r.bigSub}`) : null));
  if (r.rows) parts.push(rowsTable(r.rows));
  if (r.stats) parts.push(h('div', { class: 'stats' }, r.stats.map(([k, v, c]) => h('div', { class: 'stat' }, h('b', { style: c ? { color: c } : {} }, String(v)), h('span', {}, k)))));
  if (r.html != null) { const d = h('div', { class: 'out' }); d.innerHTML = r.html; parts.push(d); }
  if (r.node) parts.push(r.node);
  if (r.canvas) { const c = r.canvas; const s = Math.min(1, 900 / c.width); const show = drawTo(c, c.width * s, c.height * s, { bg: null }); parts.push(h('div', { class: 'preview-wrap' }, show)); }
  if (r.text != null) {
    const ta = h('textarea', { rows: Math.min(22, Math.max(4, String(r.text).split('\n').length + 1)), readOnly: true, class: mono || r.mono ? 'mono' : '', 'aria-label': 'Result' });
    ta.value = r.text;
    parts.push(h('label', { class: 'field' }, h('span', {}, r.label || 'Result'), ta));
    parts.push(h('div', { class: 'row-btns' }, btn('Copy', () => copyText(ta.value)), btn(`Save .${r.ext || ext}`, () => download(new Blob([ta.value], { type: 'text/plain;charset=utf-8' }), `${r.name || name}.${r.ext || ext}`))));
  }
  if (r.files?.length) parts.push(filesOut(r.files, r.zipName || `${name}.zip`));
  if (r.blob) parts.push(filesOut([{ blob: r.blob, name: r.fileName || `${name}` }]));
  host.append(...parts);
}

export function rowsTable(rows) {
  return h('div', { class: 'scroll-x' }, h('table', { class: 'tt kv' }, h('tbody', {}, rows.map((row) => h('tr', {}, row.map((cell, i) => (i === 0 ? h('th', { style: { textAlign: 'left', whiteSpace: 'nowrap' } }, String(cell)) : h('td', { style: { textAlign: 'left', padding: '6px 10px', wordBreak: 'break-word' } }, cell instanceof Node ? cell : String(cell)))))))));
}

export function filesOut(files, zipName = 'files.zip') {
  const wrap = h('div', { class: 'tool-body', style: { gap: '8px' } });
  const list = h('div', { class: 'files' }, files.map((f) => h('div', { class: 'fileitem' },
    f.preview ? f.preview : null,
    h('span', { class: 'nm' }, f.name), h('span', { class: 'sz' }, fmtBytes(f.blob.size)), btn('Download', () => download(f.blob, f.name), 'small'))));
  wrap.append(list);
  if (files.length > 1) {
    wrap.append(h('div', { class: 'row-btns' }, btn(`Download all (${files.length}) as ZIP`, async () => {
      const JSZip = (await import('jszip')).default;
      const z = new JSZip();
      const used = new Set();
      for (const f of files) { let n = f.name, i = 1; while (used.has(n)) n = f.name.replace(/(\.[^.]+)?$/, `_${i++}$1`); used.add(n); z.file(n, f.blob); }
      download(await z.generateAsync({ type: 'blob' }), zipName);
    }, 'primary')));
  } else if (files.length === 1 && !files[0].noAuto) {
    // single file: make the main action obvious
    list.firstChild.querySelector('.btn')?.classList.add('primary');
  }
  return wrap;
}

function sampleBtn(def, setter) { return def.sample != null ? btn('Try sample', () => setter(typeof def.sample === 'function' ? def.sample() : def.sample), 'small') : null; }

/* ---------------- TEXT: text in -> text/html out ---------------- */
export function textEngine(root, def) {
  const status = h('div');
  const out = h('div', { class: 'tool-body' });
  const inputs = [];
  const mkInput = (cfg, key) => {
    if (!cfg) return null;
    const ta = h('textarea', { rows: cfg.rows || 8, placeholder: cfg.ph || 'Paste or type here…', class: cfg.mono === false ? '' : 'mono', spellcheck: false, 'aria-label': cfg.label || 'Input' });
    ta.value = store.get(`in:${def.id}:${key}`, cfg.v ?? '');
    ta.addEventListener('input', () => { store.set(`in:${def.id}:${key}`, ta.value.slice(0, 50000)); trigger(); });
    inputs.push(ta);
    const fileBtn = cfg.file !== false ? h('label', { class: 'linkbtn', style: { cursor: 'pointer' } }, 'Open file…', h('input', { type: 'file', hidden: true, accept: cfg.accept || '.txt,.md,.csv,.tsv,.json,.xml,.yaml,.yml,.html,.htm,.css,.js,.ts,.sql,.log,text/*', onchange: async (e) => { const f = e.target.files[0]; if (f) { ta.value = await f.text(); ta.dispatchEvent(new Event('input')); } } })) : null;
    return h('label', { class: 'field' }, h('span', {}, cfg.label || 'Input', ' ', fileBtn), ta);
  };
  const f = form(def.opts || [], () => trigger());
  const run = async () => {
    try {
      const r = await def.run(inputs[0]?.value ?? '', f.values(), inputs[1]?.value ?? '');
      renderResult(out, r, { ext: def.ext, name: def.out || def.id, mono: def.mono });
    } catch (e) { renderResult(out, { error: e?.message || String(e) }); }
  };
  const live = def.live !== false;
  const trigger = live ? debounce(run, def.delay ?? 150) : () => {};
  const b1 = mkInput(def.in === undefined ? {} : def.in, 'a');
  const b2 = mkInput(def.in2, 'b');
  const two = b1 && b2 ? h('div', { class: 'grid two' }, b1, b2) : (b1 || null);
  const goBtn = btn(def.btn || (def.in === null ? 'Generate' : 'Run'), null, 'primary');
  goBtn.onclick = () => busy(goBtn, run, status);
  const s = sampleBtn(def, (v) => { if (Array.isArray(v)) v.forEach((x, i) => { if (inputs[i]) inputs[i].value = x; }); else if (inputs[0]) inputs[0].value = v; inputs.forEach((i) => i.dispatchEvent(new Event('input'))); if (!live) run(); });
  root.append(...[two, f.el, h('div', { class: 'row-btns' }, (!live || def.in === null) ? goBtn : null, s), status, out].filter(Boolean));
  if (def.in === null || live) run();
}

/* ---------------- CALC: fields -> results (live) ---------------- */
export function calcEngine(root, def) {
  const out = h('div', { class: 'tool-body' });
  const saved = store.get(`calc:${def.id}`, null);
  const fields = (def.fields || []).map((d) => (saved && saved[d.k] != null && d.t !== 'img' && d.t !== 'file' ? { ...d, v: saved[d.k] } : d));
  const f = form(fields, () => run());
  const run = () => {
    const v = f.values();
    store.set(`calc:${def.id}`, Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x !== 'object' || x === null).map(([k, x]) => [k, Number.isNaN(x) ? '' : x])));
    try { renderResult(out, def.calc(v)); } catch (e) { renderResult(out, { error: e.message }); }
  };
  const reset = btn('Reset', () => { store.set(`calc:${def.id}`, null); location.reload(); }, 'small');
  root.append(f.el, out, h('div', { class: 'row-btns' }, reset), def.note ? h('p', { class: 'note blue' }, def.note) : null);
  run();
  if (def.tick) { const t = setInterval(() => { if (!root.isConnected) clearInterval(t); else run(); }, def.tick); }
}

/* ---------------- CONVERTER: value + unit -> all units ---------------- */
export function convEngine(root, def) {
  const units = def.units; // [{k, l, f}] factor to base, or {to(v), from(v)}
  const val = h('input', { type: 'number', inputmode: 'decimal', step: 'any', value: store.get(`conv:${def.id}:v`, 1), 'aria-label': 'Value' });
  const from = h('select', { 'aria-label': 'From unit' }, units.map((u) => h('option', { value: u.k }, u.l)));
  from.value = store.get(`conv:${def.id}:u`, def.from || units[0].k);
  const out = h('div', { class: 'stats' });
  const fmt = (n) => { if (!Number.isFinite(n)) return '—'; const a = Math.abs(n); if (a !== 0 && (a < 1e-6 || a >= 1e15)) return n.toExponential(6); return (+n.toPrecision(10)).toLocaleString('en-IN', { maximumFractionDigits: 10 }); };
  const run = () => {
    store.set(`conv:${def.id}:v`, val.value); store.set(`conv:${def.id}:u`, from.value);
    const u = units.find((x) => x.k === from.value);
    const base = u.to ? u.to(+val.value) : +val.value * u.f;
    out.replaceChildren(...units.map((x) => {
      const v = x.from ? x.from(base) : base / x.f;
      const card = h('div', { class: 'stat', style: { cursor: 'pointer' }, title: 'Click to copy', onclick: () => copyText(String(v)) }, h('b', {}, fmt(v)), h('span', {}, x.l));
      if (x.k === from.value) card.style.outline = '2px solid var(--ink)';
      return card;
    }));
  };
  val.addEventListener('input', run); from.addEventListener('change', run);
  root.append(h('div', { class: 'grid' }, h('label', { class: 'field' }, h('span', {}, 'Value'), val), h('label', { class: 'field' }, h('span', {}, 'From'), from)), out, def.note ? h('p', { class: 'note blue' }, def.note) : null);
  run();
}

/* ---------------- IMAGE: image(s) -> processed image(s) ---------------- */
const FMT = { png: ['image/png', 'png'], jpg: ['image/jpeg', 'jpg'], webp: ['image/webp', 'webp'] };
export function imageEngine(root, def, ctx) {
  let items = []; // {file, src(canvas)}
  const prev = h('div', { class: 'preview-wrap' });
  const status = h('div');
  const out = h('div');
  const list = h('div', { class: 'progress-text' });
  const prog = progress();
  const fmtSel = h('select', { 'aria-label': 'Output format' }, Object.keys(FMT).map((k) => h('option', { value: k }, k.toUpperCase())));
  fmtSel.value = def.out || 'png';
  const q = h('input', { type: 'range', min: 30, max: 100, value: 90, 'aria-label': 'Quality' });
  const qWrap = h('label', { class: 'field' }, h('span', {}, 'Quality'), q);
  const fmtWrap = h('div', { class: 'grid' }, h('label', { class: 'field' }, h('span', {}, 'Save as'), fmtSel), qWrap);
  const syncQ = () => { qWrap.hidden = fmtSel.value === 'png'; };
  fmtSel.onchange = syncQ; syncQ();
  if (def.fixedOut) fmtWrap.hidden = true;
  const f = form(def.opts || [], () => preview());
  const maxSide = def.maxSide || 4096;
  const add = async (files) => {
    if (!def.multi) items = [];
    for (const file of files) {
      try {
        const bmp = await loadBitmap(file);
        const { w, h: ht } = dims(bmp);
        const s = Math.min(1, maxSide / Math.max(w, ht));
        items.push({ file, src: drawTo(bmp, w * s, ht * s, { bg: null }) });
      } catch (e) { remark(status, 'bad', 'See me', e.message); }
    }
    list.textContent = items.length ? `${items.length} image(s): ${items.map((i) => `${i.file.name} (${i.src.width}×${i.src.height})`).join(', ').slice(0, 300)}` : '';
    if (!def.fixedOut && items[0] && def.out === 'same') { const t = items[0].file.type; fmtSel.value = t === 'image/jpeg' ? 'jpg' : t === 'image/webp' ? 'webp' : 'png'; syncQ(); }
    preview();
  };
  const runOne = async (it, i) => {
    const r = await def.process(it.src, f.values(), { file: it.file, index: i, all: items });
    return r;
  };
  const preview = debounce(async () => {
    if (!items.length || def.preview === false) return;
    try {
      let r = await runOne(items[0], 0);
      if (r?.canvases) r = r.canvases[0]?.canvas || r.canvases[0];
      if (r?.text != null || r?.rows || r?.html) { renderResult(prev, r, { name: baseName(items[0].file.name) }); return; }
      const c = r?.canvas || r;
      if (!c) return;
      const s = Math.min(1, 640 / c.width, 520 / c.height);
      const shown = drawTo(c, Math.max(1, c.width * s), Math.max(1, c.height * s), { bg: null });
      prev.replaceChildren(shown, h('div', { class: 'progress-text' }, `${c.width} × ${c.height} px`));
    } catch (e) { prev.replaceChildren(h('div', { class: 'note' }, e.message)); }
  }, 120);
  const go = btn(def.btn || 'Download', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (!items.length) throw new Error('Add an image first.');
    const files = [];
    const fmt = def.fixedOut || fmtSel.value;
    for (let i = 0; i < items.length; i++) {
      prog.set(i / items.length, `Image ${i + 1} of ${items.length}…`);
      const r = await runOne(items[i], i);
      if (r?.files) { files.push(...r.files); continue; }
      if (r?.text != null) { renderResult(out, r, { name: baseName(items[i].file.name) }); prog.hide(); return; }
      const arr = r?.canvases || [r];
      for (let k = 0; k < arr.length; k++) {
        const c = arr[k].canvas || arr[k];
        const [mime, ext] = FMT[fmt];
        const blob = await canvasToBlob(mime === 'image/jpeg' ? flatten(c) : c, mime, +q.value / 100);
        const nm = arr[k].name || `${baseName(items[i].file.name)}${def.suffix ? `_${def.suffix}` : ''}${arr.length > 1 ? `_${k + 1}` : ''}.${ext}`;
        files.push({ blob, name: nm.endsWith(`.${ext}`) ? nm : nm.replace(/\.[^.]+$/, '') + `.${ext}` });
      }
    }
    prog.hide();
    remark(status, 'good', 'Very Good ✓', `${files.length} file(s) ready.`);
    out.replaceChildren(filesOut(files, `${def.id}.zip`));
    if (files.length === 1) download(files[0].blob, files[0].name);
  }, status);
  const dz = dropzone({ accept: def.accept || 'image/*', multiple: !!def.multi, title: def.drop || (def.multi ? 'Drop images (many at once is fine)' : 'Drop an image'), hint: 'or click / paste (Ctrl+V) — stays on your device', onFiles: add });
  root.append(dz, list, f.el, def.preview === false ? null : prev, fmtWrap, h('div', { class: 'row-btns' }, go), prog.el, status, out);
  if (ctx?.files) add(ctx.files);
}
export function flatten(c, bg = '#ffffff') { const o = makeCanvas(c.width, c.height); const x = o.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, 0, 0); return o; }

/* ---------------- CANVAS: options -> generated image (+ optional code) ---------------- */
export function canvasEngine(root, def) {
  const prev = h('div', { class: 'preview-wrap' });
  const code = h('div');
  const f = form(def.opts || [], () => draw());
  let last = null;
  const draw = debounce(async () => {
    try {
      const r = await def.draw(f.values());
      last = r;
      const c = r.canvas || r;
      if (c instanceof HTMLCanvasElement) {
        const s = Math.min(1, 640 / c.width, 480 / c.height);
        prev.replaceChildren(drawTo(c, c.width * s, c.height * s, { bg: null }), h('div', { class: 'progress-text' }, `${c.width} × ${c.height} px`));
      } else if (r.node) prev.replaceChildren(r.node);
      if (r.css || r.text) renderResult(code, { text: r.css || r.text, label: r.css ? 'CSS' : 'Result', ext: r.ext || (r.css ? 'css' : 'txt'), mono: true });
      else code.replaceChildren();
    } catch (e) { prev.replaceChildren(h('div', { class: 'note' }, e.message)); }
  }, 80);
  const actions = h('div', { class: 'row-btns' },
    def.noDownload ? null : btn('Download PNG', async () => { const c = last?.canvas || last; if (c instanceof HTMLCanvasElement) download(await canvasToBlob(c, 'image/png'), `${def.id}.png`); }, 'primary'),
    def.svg ? btn('Download SVG', () => { if (last?.svg) download(new Blob([last.svg], { type: 'image/svg+xml' }), `${def.id}.svg`); }) : null,
    def.random ? btn('Shuffle 🎲', () => { def.random(f); }) : null,
    ...(def.actions || []).map((a) => btn(a.label, async () => { try { const r = await a.run(last, f.values()); if (r) renderResult(code, r, { name: def.id }); } catch (e) { renderResult(code, { error: e.message }); } })));
  root.append(f.el, prev, actions, code);
  draw();
}

/* ---------------- FILE / PDF: file(s) -> anything ---------------- */
export function fileEngine(root, def, ctx) {
  let files = [];
  const list = h('div', { class: 'files' });
  const status = h('div');
  const out = h('div', { class: 'tool-body' });
  const prog = progress();
  const f = form(def.opts || [], () => { if (def.live && files.length) go.click(); });
  const draw = () => list.replaceChildren(...files.map((x, i) => h('div', { class: 'fileitem' }, h('b', {}, `${i + 1}.`), h('span', { class: 'nm' }, x.name), h('span', { class: 'sz' }, fmtBytes(x.size)),
    def.multi ? btn('↑', () => { if (i) { [files[i - 1], files[i]] = [files[i], files[i - 1]]; draw(); } }, 'small') : null,
    btn('✕', () => { files.splice(i, 1); draw(); }, 'small red'))));
  const add = (fs) => { files = def.multi ? [...files, ...fs] : [fs[0]]; draw(); if (def.auto !== false) go.click(); };
  const go = btn(def.btn || 'Run', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (!files.length && !def.optional) throw new Error(def.multi ? 'Add files first.' : 'Choose a file first.');
    if (def.min && files.length < def.min) throw new Error(`Add at least ${def.min} files.`);
    out.replaceChildren();
    const r = await def.run(files, f.values(), { progress: (p, t) => prog.set(p, t), out, status });
    prog.hide();
    if (r) {
      renderResult(out, r, { name: files[0] ? baseName(files[0].name) + (def.suffix ? `_${def.suffix}` : '') : def.id, ext: def.ext });
      if (r.done !== false && (r.blob || r.files)) remark(status, 'good', 'Very Good ✓', r.msg || 'Done.');
      else status.replaceChildren();
      if (r.blob && def.autoDownload !== false) download(r.blob, r.fileName || `${files[0] ? baseName(files[0].name) : def.id}`);
    }
  }, status);
  const dz = dropzone({ accept: def.accept || '*/*', multiple: !!def.multi, title: def.drop || (def.multi ? 'Drop files here' : 'Drop a file here'), hint: def.hint || 'or click / paste — processed on your device', onFiles: add });
  if (def.folder) dz.querySelector('input').setAttribute('webkitdirectory', '');
  root.append(dz, list, f.el, h('div', { class: 'row-btns' }, go), prog.el, status, out);
  if (ctx?.files && def.accept && ctx.files.length) add(ctx.files);
}

/* ---------------- dispatcher ---------------- */
export const ENGINES = { text: textEngine, gen: (r, d, c) => textEngine(r, { ...d, in: null, run: (s, o) => d.run(o) }, c), calc: calcEngine, conv: convEngine, image: imageEngine, canvas: canvasEngine, file: fileEngine, pdf: (r, d, c) => fileEngine(r, { accept: 'application/pdf,.pdf', drop: d.multi ? 'Drop PDF files' : 'Drop a PDF', ...d }, c), custom: (r, d, c) => d.render(r, c) };
