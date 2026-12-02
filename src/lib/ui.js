// Small DOM helpers shared by every tool. No framework, so pages stay light on phones.

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; } }
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export const fmtBytes = (n) => {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
};
export const kb = (n) => n / 1024;

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export const baseName = (name) => (name || 'file').replace(/\.[^.]+$/, '');
export const safeName = (s) => (s || '').trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_');

export function toast(msg, ms = 2400) {
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), ms);
}

/** Exam-form style "paste your file here" box. Supports click, drag & drop and Ctrl+V paste. */
export function dropzone({ accept = '*/*', multiple = false, title = 'Drop file here', hint = '', onFiles }) {
  const input = h('input', { type: 'file', accept, multiple, 'aria-label': title });
  const box = h('label', { class: 'drop' }, h('b', {}, title), hint && h('small', {}, hint), input);
  const take = (list) => {
    const files = [...(list || [])].filter((f) => matchesAccept(f, accept));
    if (files.length) onFiles(multiple ? files : [files[0]]);
  };
  input.addEventListener('change', () => { take(input.files); input.value = ''; });
  box.addEventListener('dragover', (e) => { e.preventDefault(); box.classList.add('over'); });
  box.addEventListener('dragleave', () => box.classList.remove('over'));
  box.addEventListener('drop', (e) => { e.preventDefault(); box.classList.remove('over'); take(e.dataTransfer.files); });
  const onPaste = (e) => {
    if (!box.isConnected) { window.removeEventListener('paste', onPaste); return; }
    const files = [...(e.clipboardData?.items || [])].filter((i) => i.kind === 'file').map((i) => i.getAsFile()).filter(Boolean);
    if (files.length) { e.preventDefault(); take(files); }
  };
  window.addEventListener('paste', onPaste);
  return box;
}

export function matchesAccept(file, accept) {
  if (!accept || accept === '*/*') return true;
  const name = (file.name || '').toLowerCase();
  const type = file.type || '';
  return accept.split(',').map((s) => s.trim().toLowerCase()).some((a) => {
    if (a.startsWith('.')) return name.endsWith(a);
    if (a.endsWith('/*')) return type.startsWith(a.slice(0, -1));
    return type === a;
  });
}

export function field(label, control, extra) {
  return h('label', { class: 'field' }, h('span', {}, label), control, extra);
}
export const input = (attrs = {}) => h('input', { type: 'text', ...attrs });
export const numInput = (attrs = {}) => h('input', { type: 'number', inputmode: 'decimal', step: 'any', ...attrs });
export function select(options, attrs = {}) {
  return h('select', attrs, options.map((o) => (typeof o === 'string'
    ? h('option', { value: o }, o)
    : h('option', { value: o.value, selected: o.selected }, o.label))));
}
export function checkbox(label, checked = false) {
  const box = h('input', { type: 'checkbox', checked });
  const el = h('label', { class: 'check' }, box, label);
  el.input = box;
  return el;
}
export function btn(text, onClick, kind = '') {
  return h('button', { type: 'button', class: `btn ${kind}`.trim(), onclick: onClick }, text);
}

/** Runs an async job with the button disabled; shows the teacher's remark on failure. */
export async function busy(button, fn, remarkEl) {
  const old = button.textContent;
  button.disabled = true;
  button.textContent = 'Working…';
  try { return await fn(); }
  catch (err) {
    console.error(err);
    if (remarkEl) remark(remarkEl, 'bad', 'See me', err?.message || String(err));
    else toast(err?.message || String(err), 4000);
  } finally {
    button.disabled = false;
    button.textContent = old;
  }
}

/** Teacher's red-pen remark: "Very Good ✓" when done, "See me" when something is wrong. */
export function remark(host, type, mark, msg, ...extra) {
  host.replaceChildren(h('div', { class: `remark ${type === 'bad' ? 'bad' : ''}`, role: 'status' },
    h('span', { class: 'mark' }, mark), msg && h('span', { class: 'msg' }, msg), ...extra));
}

export function progress() {
  const bar = h('i');
  const text = h('div', { class: 'progress-text' });
  const el = h('div', { hidden: true }, h('div', { class: 'progress' }, bar), text);
  return {
    el,
    set(p, t) { el.hidden = false; bar.style.width = `${Math.max(0, Math.min(1, p)) * 100}%`; if (t != null) text.textContent = t; },
    hide() { el.hidden = true; },
  };
}

export function seg(options, value, onChange) {
  const wrap = h('div', { class: 'seg', role: 'group' });
  const draw = () => wrap.replaceChildren(...options.map((o) => h('button', {
    type: 'button', 'aria-pressed': String(o.value === value), onclick: () => { value = o.value; draw(); onChange(value); },
  }, o.label)));
  draw();
  wrap.get = () => value;
  return wrap;
}

export const store = {
  get(key, fallback) { try { const v = localStorage.getItem(`lemonkit:${key}`); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(`lemonkit:${key}`, JSON.stringify(value)); } catch { /* private mode */ } },
};

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied ✓'); }
  catch { toast('Copy failed — select the text and copy manually'); }
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
