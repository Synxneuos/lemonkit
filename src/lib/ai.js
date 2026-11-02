// On-device AI for the study tools.
// "Smart" mode: a small open model (Qwen2.5) running on the GPU through WebGPU. The model
//   downloads once (~0.9–1.6 GB) and is cached by the browser. Your notes never leave the device.
// "Lite" mode: classic text algorithms (no download, works on every phone).
import { h, progress, store } from './ui.js';

export const MODELS = [
  { id: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC', label: 'Fast (≈0.9 GB, any GPU)' },
  { id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC', label: 'Smart (≈1.6 GB, better answers)' },
];

let engine = null;
let engineModel = null;
let loading = null;

export const hasWebGPU = () => typeof navigator !== 'undefined' && !!navigator.gpu;

export async function webgpuUsable() {
  if (!hasWebGPU()) return false;
  try { return !!(await navigator.gpu.requestAdapter()); } catch { return false; }
}

export async function loadEngine(modelId, onProgress) {
  if (engine && engineModel === modelId) return engine;
  if (loading) await loading.catch(() => {});
  if (engine && engineModel === modelId) return engine;
  loading = (async () => {
    const webllm = await import('@mlc-ai/web-llm');
    if (engine) { try { await engine.unload(); } catch { /* ignore */ } engine = null; }
    const w = new Worker(new URL('./ai-worker.js', import.meta.url), { type: 'module' });
    engine = await webllm.CreateWebWorkerMLCEngine(w, modelId, {
      initProgressCallback: (r) => onProgress?.(r.progress ?? 0, r.text || ''),
    });
    engineModel = modelId;
    return engine;
  })();
  try { return await loading; } finally { loading = null; }
}

export async function chat(messages, { onToken, temperature = 0.3, max_tokens = 900 } = {}) {
  if (!engine) throw new Error('AI model is not loaded yet.');
  const stream = await engine.chat.completions.create({ messages, stream: true, temperature, max_tokens });
  let out = '';
  for await (const chunk of stream) {
    out += chunk.choices?.[0]?.delta?.content || '';
    onToken?.(out);
  }
  return out;
}

/**
 * The "AI mode" strip shown on every study tool: Lite vs Smart (on-device) + model picker.
 * Returns { el, mode(), ensure() } — ensure() loads the model when Smart is chosen.
 */
export function aiBar() {
  let mode = store.get('aiMode', 'lite');
  let model = store.get('aiModel', MODELS[0].id);
  const prog = progress();
  const status = h('span', { class: 'mono', style: { fontSize: '12.5px' } });
  const modeSel = h('select', { 'aria-label': 'AI mode', onchange: () => { mode = modeSel.value; store.set('aiMode', mode); sync(); } },
    h('option', { value: 'lite' }, 'Lite — instant, no download'),
    h('option', { value: 'smart' }, 'Smart AI — on-device model'));
  modeSel.value = mode;
  const modelSel = h('select', { 'aria-label': 'Model', onchange: () => { model = modelSel.value; store.set('aiModel', model); } },
    MODELS.map((m) => h('option', { value: m.id }, m.label)));
  modelSel.value = model;
  const el = h('div', { class: 'ai-bar' }, h('b', {}, 'Mode:'), modeSel, modelSel, status, prog.el);
  prog.el.style.flexBasis = '100%';
  const sync = async () => {
    modelSel.hidden = mode !== 'smart';
    if (mode === 'smart') {
      const ok = await webgpuUsable();
      status.textContent = ok
        ? (engine && engineModel === model ? 'Model ready ✓' : 'Model downloads once on first use, then works offline.')
        : 'This browser has no WebGPU — use latest Chrome/Edge on a laptop or a recent Android phone. Lite mode will be used.';
    } else status.textContent = 'Works on every phone. For deeper answers pick Smart AI.';
  };
  sync();
  return {
    el,
    mode: () => mode,
    async ensure() {
      if (mode !== 'smart') return false;
      if (!(await webgpuUsable())) { status.textContent = 'No WebGPU here — used Lite mode instead.'; return false; }
      await loadEngine(model, (p, t) => prog.set(p, t.replace(/\[.*?\]\s*/g, '').slice(0, 140)));
      prog.hide();
      status.textContent = 'Model ready ✓';
      return true;
    },
  };
}

/* ------------------------------------------------------------------ */
/* Lite algorithms (no model)                                          */
/* ------------------------------------------------------------------ */
const STOP = new Set(`a an the and or but if then else of to in on at by for with from as is are was were be been being this that these those it its into than too very can will just not no yes do does did done have has had having i you he she we they them his her our your their my me us also such which who whom what when where why how all any both each few more most other some own same so only over under again further once here there about above below up down out off between through during before after while because until per via etc e.g i.e
hai hain tha thi the ka ki ke ko se me mein par aur ya bhi to toh kya ye yeh wo woh ek jo jab tab kuch sab hum aap tum unka uska iska inka nahi nahin hota hoti hote kar karte karta kiya gaya gayi raha rahi rahe`.split(/\s+/));

export function sentences(text) {
  return (text || '')
    .replace(/\r/g, '')
    .replace(/([.!?।])\s+/g, '$1\n')
    .split(/\n+/)
    .map((s) => s.replace(/^[\s•\-*\d.)]+/, '').trim())
    .filter((s) => s.split(/\s+/).length >= 4 && s.length <= 400);
}

const words = (s) => (s.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) || []);

function termFreq(sents) {
  const tf = new Map();
  for (const s of sents) for (const w of new Set(words(s))) if (!STOP.has(w) && w.length > 2) tf.set(w, (tf.get(w) || 0) + 1);
  return tf;
}

export function liteSummary(text, count = 7) {
  const sents = sentences(text);
  if (!sents.length) return [];
  const tf = termFreq(sents);
  const scored = sents.map((s, i) => {
    const ws = words(s).filter((w) => !STOP.has(w) && w.length > 2);
    const score = ws.reduce((a, w) => a + Math.log(1 + (tf.get(w) || 0)), 0) / Math.pow(Math.max(ws.length, 1), 0.55);
    return { s, i, score: score * (i < 3 ? 1.15 : 1) };
  });
  const n = Math.min(count, Math.max(3, Math.round(sents.length * 0.3)), sents.length);
  return scored.sort((a, b) => b.score - a.score).slice(0, n).sort((a, b) => a.i - b.i).map((x) => x.s);
}

function keyTerms(text, limit = 60) {
  const sents = sentences(text);
  const tf = termFreq(sents);
  // Prefer multi-word capitalised terms and numbers/years as answers
  const caps = new Map();
  for (const s of sents) for (const m of s.matchAll(/\b([A-Z][\p{L}]+(?:\s+[A-Z][\p{L}]+){0,3})\b/gu)) {
    const t = m[1];
    if (t.split(' ').length > 1 || !STOP.has(t.toLowerCase())) caps.set(t, (caps.get(t) || 0) + 1);
  }
  const single = [...tf.entries()].filter(([w]) => w.length > 3).sort((a, b) => b[1] - a[1]).map(([w]) => w);
  const multi = [...caps.entries()].filter(([t, c]) => c >= 1 && t.length > 3).sort((a, b) => b[1] - a[1]).map(([t]) => t);
  return [...new Set([...multi.slice(0, limit / 2), ...single])].slice(0, limit);
}

const DEF_RE = /^(.{3,60}?)\s+(is|are|means|refers to|is called|is defined as|is known as)\s+(.{8,})$/i;

export function liteFlashcards(text, count = 12) {
  const sents = sentences(text);
  const terms = keyTerms(text);
  const cards = [];
  const used = new Set();
  for (const s of sents) {
    const m = s.match(DEF_RE);
    if (m && m[1].split(' ').length <= 7) {
      const subj = m[1].replace(/^(the|a|an)\s+/i, '');
      if (used.has(subj.toLowerCase())) continue;
      used.add(subj.toLowerCase());
      cards.push({ q: `What ${/^(are|were)$/i.test(m[2]) ? 'are' : 'is'} ${subj}?`, a: s });
    }
    if (cards.length >= count) break;
  }
  for (const s of rankBy(sents, terms)) {
    if (cards.length >= count) break;
    const t = terms.find((t) => !used.has(t.toLowerCase()) && new RegExp(`\\b${esc(t)}\\b`, 'i').test(s));
    if (!t) continue;
    used.add(t.toLowerCase());
    cards.push({ q: s.replace(new RegExp(`\\b${esc(t)}\\b`, 'i'), '_____'), a: t });
  }
  return cards;
}

export function liteQuiz(text, count = 8) {
  const sents = sentences(text);
  const terms = keyTerms(text, 80);
  const nums = [...new Set((text.match(/\b\d{2,4}\b/g) || []))];
  const qs = [];
  const used = new Set();
  for (const s of rankBy(sents, terms)) {
    if (qs.length >= count) break;
    const numHit = s.match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
    let ans = null, pool = [];
    if (numHit && nums.length >= 2 && !used.has(numHit[1])) { ans = numHit[1]; pool = nums.filter((n) => n !== ans && n.length === ans.length); }
    else {
      ans = terms.find((t) => !used.has(t.toLowerCase()) && new RegExp(`\\b${esc(t)}\\b`, 'i').test(s));
      if (ans) pool = terms.filter((t) => t.toLowerCase() !== ans.toLowerCase() && !new RegExp(`\\b${esc(t)}\\b`, 'i').test(s));
    }
    if (!ans) continue;
    // also synthesise numeric distractors
    if (/^\d+$/.test(ans) && pool.length < 3) { const v = +ans; pool.push(String(v + 2), String(v - 3), String(v + 7)); }
    if (pool.length < 3) continue;
    const sameShape = pool.filter((p) => (p.split(' ').length > 1) === (ans.split(' ').length > 1));
    const distract = shuffle(sameShape.length >= 3 ? sameShape : pool).slice(0, 3);
    used.add(ans.toLowerCase());
    const options = shuffle([ans, ...distract]);
    qs.push({ q: s.replace(new RegExp(`\\b${esc(ans)}\\b`, 'i'), '_____'), options, answer: options.indexOf(ans), why: s });
  }
  return qs;
}

export function liteAnswer(text, question, k = 3) {
  const sents = sentences(text);
  const q = words(question).filter((w) => !STOP.has(w) && w.length > 2);
  if (!q.length) return [];
  const df = new Map();
  for (const s of sents) for (const w of new Set(words(s))) df.set(w, (df.get(w) || 0) + 1);
  const N = sents.length;
  return sents.map((s, i) => {
    const ws = words(s);
    let score = 0;
    for (const t of q) {
      const f = ws.filter((w) => w === t || (t.length > 4 && w.startsWith(t.slice(0, -1)))).length;
      if (f) score += Math.log(1 + N / (df.get(t) || 1)) * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * ws.length / 18));
    }
    return { s, i, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, k).sort((a, b) => a.i - b.i).map((x) => x.s);
}

function rankBy(sents, terms) {
  const top = new Set(terms.slice(0, 30).map((t) => t.toLowerCase()));
  return [...sents].map((s, i) => ({ s, i, sc: words(s).filter((w) => top.has(w)).length + (/\d/.test(s) ? 0.5 : 0) }))
    .sort((a, b) => b.sc - a.sc).map((x) => x.s);
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function shuffle(a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

/** Splits long notes into chunks the small model can read (its context is ~4k tokens). */
export function chunks(text, size = 5000) {
  const out = [];
  let buf = '';
  for (const para of (text || '').split(/\n{2,}/)) {
    if ((buf + '\n\n' + para).length > size && buf) { out.push(buf); buf = ''; }
    if (para.length > size) { for (let i = 0; i < para.length; i += size) out.push(para.slice(i, i + size)); }
    else buf = buf ? `${buf}\n\n${para}` : para;
  }
  if (buf) out.push(buf);
  return out;
}

/** Pulls the first JSON array out of a model reply (models sometimes wrap it in prose or ```json). */
export function parseJsonArray(reply) {
  const s = reply.indexOf('['), e = reply.lastIndexOf(']');
  if (s < 0 || e <= s) return null;
  try { const v = JSON.parse(reply.slice(s, e + 1)); return Array.isArray(v) ? v : null; } catch { return null; }
}
