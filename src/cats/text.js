import { h } from '../lib/ui.js';
import { esc } from '../engine/engines.js';
import { lines, wordsOf, CASES, slugify, perLine, diffHtml, b64, randomBytes, pick, randInt } from '../engine/util.js';

const T = (run, extra = {}) => ({ kind: 'text', run, ...extra });
const linesOut = (arr) => arr.join('\n');
const sentencesOf = (s) => (s.match(/[^.!?।]+[.!?।]+["')\]]*|[^.!?।]+$/g) || []).map((x) => x.trim()).filter((x) => /\p{L}/u.test(x));
const paras = (s) => s.split(/\n\s*\n/).filter((p) => p.trim());
const uniq = (a) => [...new Set(a)];
const extract = (re, norm = (x) => x) => T((s, o) => { const m = (s.match(re) || []).map(norm); const r = o.unique ? uniq(m) : m; return { text: linesOut(o.sort ? [...r].sort() : r), note: `${r.length} found` }; }, { opts: [{ k: 'unique', l: 'Remove duplicates', t: 'chk', v: true }, { k: 'sort', l: 'Sort A→Z', t: 'chk' }] });

/* ---- fancy unicode text ---- */
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const mathMap = (upStart, lowStart, digitStart, exceptions = {}) => (s) => [...s].map((c) => {
  if (exceptions[c]) return exceptions[c];
  const i = ALPHA.indexOf(c);
  if (i >= 0 && i < 26 && upStart) return String.fromCodePoint(upStart + i);
  if (i >= 26 && lowStart) return String.fromCodePoint(lowStart + i - 26);
  if (/[0-9]/.test(c) && digitStart) return String.fromCodePoint(digitStart + +c);
  return c;
}).join('');
export const FANCY = {
  'Bold': mathMap(0x1D400, 0x1D41A, 0x1D7CE),
  'Italic': mathMap(0x1D434, 0x1D44E, 0, { h: 'ℎ' }),
  'Bold Italic': mathMap(0x1D468, 0x1D482, 0),
  'Sans Bold': mathMap(0x1D5D4, 0x1D5EE, 0x1D7EC),
  'Sans Italic': mathMap(0x1D608, 0x1D622, 0),
  'Sans Bold Italic': mathMap(0x1D63C, 0x1D656, 0),
  'Script': mathMap(0x1D49C, 0x1D4B6, 0, { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' }),
  'Bold Script': mathMap(0x1D4D0, 0x1D4EA, 0),
  'Fraktur': mathMap(0x1D504, 0x1D51E, 0, { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' }),
  'Bold Fraktur': mathMap(0x1D56C, 0x1D586, 0),
  'Double-struck': mathMap(0x1D538, 0x1D552, 0x1D7D8, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' }),
  'Monospace': mathMap(0x1D670, 0x1D68A, 0x1D7F6),
  'Circled': (s) => [...s].map((c) => { const i = ALPHA.indexOf(c); if (i >= 0 && i < 26) return String.fromCodePoint(0x24B6 + i); if (i >= 26) return String.fromCodePoint(0x24D0 + i - 26); if (c === '0') return '⓪'; if (/[1-9]/.test(c)) return String.fromCodePoint(0x2460 + +c - 1); return c; }).join(''),
  'Squared': (s) => [...s.toUpperCase()].map((c) => { const i = ALPHA.indexOf(c); return i >= 0 && i < 26 ? String.fromCodePoint(0x1F130 + i) : c; }).join(''),
  'Negative circled': (s) => [...s.toUpperCase()].map((c) => { const i = ALPHA.indexOf(c); return i >= 0 && i < 26 ? String.fromCodePoint(0x1F150 + i) : c; }).join(''),
  'Fullwidth': (s) => [...s].map((c) => { const n = c.charCodeAt(0); return n >= 0x21 && n <= 0x7e ? String.fromCharCode(n + 0xFEE0) : c === ' ' ? '　' : c; }).join(''),
  'Small caps': (s) => [...s].map((c) => SMALLCAPS[c.toLowerCase()] || c).join(''),
  'Strikethrough': (s) => [...s].map((c) => (c === ' ' ? c : `${c}̶`)).join(''),
  'Underline': (s) => [...s].map((c) => `${c}̲`).join(''),
  'Upside down': (s) => [...s].reverse().map((c) => FLIP[c] || FLIP[c.toLowerCase()] || c).join(''),
  'Bubble': null,
};
FANCY.Bubble = FANCY.Circled;
const SMALLCAPS = Object.fromEntries('abcdefghijklmnopqrstuvwxyz'.split('').map((c, i) => [c, 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ'[i]]));
const FLIP = Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz0123456789.,!?\'"()[]{}<>_&'].map((c, i) => [c, [...'ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz0ƖᄅƐㄣϛ9ㄥ86˙\'¡¿,„)(][}{><‾⅋'][i]]));
export function defancy(s) {
  const map = new Map();
  for (const fn of Object.values(FANCY)) { if (!fn || fn === FANCY.Strikethrough || fn === FANCY.Underline || fn === FANCY['Upside down']) continue; for (const c of ALPHA + '0123456789') { const f = fn(c); if (f !== c) map.set(f, c); } }
  return [...s.normalize('NFC')].filter((c) => c !== '̶' && c !== '̲').map((c) => map.get(c) || c).join('').normalize('NFKC');
}
const fancyOne = (name) => T((s) => FANCY[name](s), { in: { ph: 'Type your text…', mono: false }, sample: 'Lemonkit makes study easy 2026', note: 'Works on Instagram, X, WhatsApp bios' });

/* ---- markdown ---- */
async function md(s) { const { marked } = await import('marked'); return marked.parse(s, { gfm: true, breaks: false }); }
function sanitize(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,iframe,object,embed,style,link,meta').forEach((n) => n.remove());
  doc.querySelectorAll('*').forEach((n) => [...n.attributes].forEach((a) => { if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name); }));
  return doc.body.innerHTML;
}

/* ---- crypto ---- */
async function keyFrom(pass, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function encryptBytes(bytes, pass) {
  if (!pass) throw new Error('Type a password.');
  const salt = randomBytes(16), iv = randomBytes(12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(pass, salt), bytes));
  const out = new Uint8Array(4 + 16 + 12 + ct.length);
  out.set([84, 75, 69, 49]); out.set(salt, 4); out.set(iv, 20); out.set(ct, 32); // "TKE1"
  return out;
}
export async function decryptBytes(buf, pass) {
  if (!pass) throw new Error('Type the password.');
  if (String.fromCharCode(...buf.slice(0, 4)) !== 'TKE1') throw new Error('This was not encrypted with Lemonkit (or it is damaged).');
  try { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(20, 32) }, await keyFrom(pass, buf.slice(4, 20)), buf.slice(32))); }
  catch { throw new Error('Wrong password, or the data was changed.'); }
}

const LOREM = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ');
const loremSentence = () => { const n = 6 + randInt(10); const w = Array.from({ length: n }, () => pick(LOREM)); w[0] = w[0][0].toUpperCase() + w[0].slice(1); return `${w.join(' ')}.`; };

const caseTool = (k) => T((s) => perLine(s, CASES[k]), { in: { ph: 'e.g. user profile name', mono: true }, sample: 'hello world example\nLemonkit tool name\nuserProfileSettings' });
const statsOf = (s) => {
  const w = wordsOf(s);
  return { words: w.length, chars: [...s].length, noSpace: [...s.replace(/\s/g, '')].length, sentences: sentencesOf(s).length, paragraphs: paras(s).length, lines: s ? lines(s).length : 0 };
};

export const tools = {
  'markdown-editor': { kind: 'custom', render(root) {
    const ta = h('textarea', { rows: 22, class: 'mono', 'aria-label': 'Markdown' });
    ta.value = localStorage.getItem('tk:md') || '# My notes\n\n**Bold**, _italic_, `code`\n\n- list item\n- [ ] task\n\n| A | B |\n|---|---|\n| 1 | 2 |\n';
    const pv = h('div', { class: 'out', style: { minHeight: '420px', overflow: 'auto' } });
    const draw = async () => { localStorage.setItem('tk:md', ta.value); pv.innerHTML = sanitize(await md(ta.value)); };
    ta.addEventListener('input', draw); draw();
    const save = (t, n, ty) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: ty })); a.download = n; a.click(); };
    root.append(h('div', { class: 'grid two' }, h('label', { class: 'field' }, h('span', {}, 'Markdown'), ta), h('div', { class: 'field' }, h('span', {}, 'Preview'), pv)),
      h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: () => save(ta.value, 'notes.md', 'text/markdown') }, 'Save .md'), h('button', { class: 'btn', onclick: async () => save(`<!doctype html><meta charset="utf-8"><body style="font-family:system-ui;max-width:760px;margin:auto">${sanitize(await md(ta.value))}`, 'notes.html', 'text/html') }, 'Save .html')));
  } },
  'markdown-preview': T(async (s) => ({ html: sanitize(await md(s)) }), { in: { ph: '# Paste markdown here' }, sample: '# Title\n\nSome **bold** text and a [link](https://example.com).\n\n1. One\n2. Two' }),
  'markdown-to-html': T(async (s) => sanitize(await md(s)), { ext: 'html', sample: '# Hello\n\n- a\n- b' }),
  'html-to-markdown': T(async (s) => { const TD = (await import('turndown')).default; return new TD({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-' }).turndown(s); }, { ext: 'md', sample: '<h1>Title</h1><p>Hello <b>world</b> <a href="https://x.com">link</a></p><ul><li>One</li><li>Two</li></ul>' }),
  'markdown-toc': T((s, o) => { const out = []; const seen = {}; let inCode = false; for (const l of lines(s)) { if (/^```/.test(l)) inCode = !inCode; const m = !inCode && l.match(/^(#{1,6})\s+(.+?)\s*#*$/); if (!m || m[1].length > o.depth) continue; let id = slugify(m[2].replace(/[`*_]/g, '')); if (seen[id] != null) id = `${id}-${++seen[id]}`; else seen[id] = 0; out.push(`${'  '.repeat(m[1].length - 1)}- [${m[2].replace(/[`*_]/g, '')}](#${id})`); } return out.join('\n') || 'No headings found.'; }, { opts: [{ k: 'depth', l: 'Max heading level', t: 'num', v: 3, min: 1, max: 6 }], ext: 'md', sample: '# Intro\n## Setup\n### Install\n## Usage' }),
  'markdown-links': T((s) => { const r = [...s.matchAll(/!?\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => `${m[0].startsWith('!') ? '[image] ' : ''}${m[1]} — ${m[2]}`); const bare = (s.match(/(?<!\()https?:\/\/[^\s)>\]]+/g) || []).filter((u) => !r.some((x) => x.endsWith(u))); return { text: [...r, ...bare].join('\n'), note: `${r.length + bare.length} link(s)` }; }, { sample: 'See [docs](https://example.com/docs) and ![logo](/img/logo.png). Also https://lemonkit.app' }),
  'markdown-formatter': T((s) => lines(s).map((l) => l.replace(/\s+$/, '').replace(/^(#{1,6})([^#\s])/, '$1 $2').replace(/^(\s*)[*+]\s+/, '$1- ')).join('\n').replace(/\n{3,}/g, '\n\n').replace(/([^\n])\n(#{1,6} )/g, '$1\n\n$2').trim() + '\n', { ext: 'md', sample: '#Title\n* one   \n+ two\n\n\n\n##Next\ntext' }),
  'markdown-diff': T((a, o, b) => diffHtml(a, b, 'lines', esc), { in: { label: 'Original markdown' }, in2: { label: 'Changed markdown' }, sample: ['# Notes\n- one\n- two', '# Notes\n- one\n- three\n- four'] }),
  'text-diff': T((a, o, b) => diffHtml(a, b, o.mode, esc), { in: { label: 'Original text', mono: false }, in2: { label: 'Changed text', mono: false }, opts: [{ k: 'mode', l: 'Compare by', t: 'sel', o: [['words', 'Words'], ['chars', 'Characters'], ['lines', 'Lines']] }], sample: ['The quick brown fox jumps over the lazy dog.', 'The quick red fox jumped over the lazy dog!'] }),
  'text-cleaner': T((s, o) => { let t = s; if (o.html) t = t.replace(/<[^>]+>/g, ' '); if (o.quotes) t = t.replace(/[“”„]/g, '"').replace(/[‘’‚]/g, "'"); if (o.invisible) t = t.replace(/[​-‍﻿­]/g, ''); if (o.spaces) t = t.replace(/[ \t ]+/g, ' '); if (o.trim) t = perLine(t, (l) => l.trim()); if (o.empty) t = lines(t).filter((l) => l.trim()).join('\n'); if (o.breaks) t = t.replace(/([^\n])\n(?!\n)/g, '$1 '); return t; }, { opts: [{ k: 'trim', l: 'Trim each line', t: 'chk', v: true }, { k: 'spaces', l: 'Collapse repeated spaces', t: 'chk', v: true }, { k: 'empty', l: 'Remove empty lines', t: 'chk', v: true }, { k: 'invisible', l: 'Remove invisible characters', t: 'chk', v: true }, { k: 'quotes', l: 'Straighten smart quotes', t: 'chk' }, { k: 'html', l: 'Strip HTML tags', t: 'chk' }, { k: 'breaks', l: 'Join broken lines (from PDFs)', t: 'chk' }], sample: '  Hello   world  \n\n\n  “Smart” quotes​ here  ' }),
  'text-analyzer': T((s) => { const st = statsOf(s); const w = wordsOf(s); const freq = {}; w.forEach((x) => { const k = x.toLowerCase(); if (k.length > 2) freq[k] = (freq[k] || 0) + 1; }); const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 15); const avg = w.length ? w.reduce((a, x) => a + [...x].length, 0) / w.length : 0; return { stats: [['words', st.words], ['characters', st.chars], ['without spaces', st.noSpace], ['sentences', st.sentences], ['paragraphs', st.paragraphs], ['lines', st.lines], ['unique words', new Set(w.map((x) => x.toLowerCase())).size], ['avg word length', avg.toFixed(1)], ['avg words/sentence', st.sentences ? (st.words / st.sentences).toFixed(1) : 0], ['reading time', `${Math.max(1, Math.round(st.words / 200))} min`]], rows: top.length ? [['Top words', top.map(([k, v]) => `${k} (${v})`).join(', ')]] : null }; }, { in: { mono: false, ph: 'Paste any text…' }, sample: 'Lemonkit is a free toolbox. Every tool runs in your browser. Your files never leave your device.' }),
  'character-counter': T((s, o) => { const st = statsOf(s); const lim = o.limit; return { stats: [['characters', st.chars, lim && st.chars > lim ? 'var(--redpen)' : null], ['without spaces', st.noSpace], ['words', st.words], ['lines', st.lines], ['bytes (UTF-8)', new TextEncoder().encode(s).length], ...(lim ? [['left', lim - st.chars, lim - st.chars < 0 ? 'var(--redpen)' : 'var(--tick)']] : [])] }; }, { in: { mono: false }, opts: [{ k: 'limit', l: 'Limit (optional)', t: 'num', ph: 'e.g. 280' }] }),
  'reading-time': T((s, o) => { const w = wordsOf(s).length; const m = w / (o.wpm || 200); return { big: m < 1 ? `${Math.max(1, Math.round(m * 60))} sec` : `${Math.floor(m)} min ${Math.round((m % 1) * 60)} sec`, bigSub: `to read ${w} words`, stats: [['speaking time', `${(w / 130).toFixed(1)} min`], ['skimming', `${(w / 400).toFixed(1)} min`]] }; }, { in: { mono: false }, opts: [{ k: 'wpm', l: 'Reading speed (words/min)', t: 'num', v: 200 }] }),
  'sentence-counter': T((s) => { const ss = sentencesOf(s); return { big: ss.length, bigSub: 'sentences', text: ss.map((x, i) => `${i + 1}. ${x}`).join('\n') }; }, { in: { mono: false } }),
  'paragraph-counter': T((s) => { const p = paras(s); return { big: p.length, bigSub: 'paragraphs', rows: p.slice(0, 50).map((x, i) => [`¶ ${i + 1}`, `${wordsOf(x).length} words`]) }; }, { in: { mono: false } }),
  'line-counter': T((s) => { const l = s ? lines(s) : []; return { stats: [['lines', l.length], ['non-empty', l.filter((x) => x.trim()).length], ['empty', l.filter((x) => !x.trim()).length], ['longest line', Math.max(0, ...l.map((x) => x.length)) + ' chars']] }; }),
  'remove-duplicate-lines': T((s, o) => { const seen = new Set(); const out = []; for (const l of lines(s)) { const k = (o.trim ? l.trim() : l); const key = o.ci ? k.toLowerCase() : k; if (o.keepEmpty && !k) { out.push(l); continue; } if (!seen.has(key)) { seen.add(key); out.push(o.trim ? k : l); } } return { text: out.join('\n'), note: `${lines(s).length - out.length} duplicate line(s) removed` }; }, { opts: [{ k: 'ci', l: 'Ignore case', t: 'chk' }, { k: 'trim', l: 'Ignore spaces at line ends', t: 'chk', v: true }, { k: 'keepEmpty', l: 'Keep empty lines', t: 'chk' }], sample: 'apple\nbanana\nApple\napple\ncherry' }),
  'sort-lines': T((s, o) => { const coll = new Intl.Collator('en', { numeric: o.how === 'natural', sensitivity: o.ci ? 'base' : 'variant' }); let a = lines(s); if (o.empty) a = a.filter((x) => x.trim()); const by = { az: (x, y) => coll.compare(x, y), natural: (x, y) => coll.compare(x, y), len: (x, y) => x.length - y.length || coll.compare(x, y), num: (x, y) => (parseFloat(x) || 0) - (parseFloat(y) || 0) }[o.how]; a.sort(by); if (o.desc) a.reverse(); return a.join('\n'); }, { opts: [{ k: 'how', l: 'Sort by', t: 'sel', o: [['az', 'Alphabetical'], ['natural', 'Natural (file2 < file10)'], ['num', 'Number value'], ['len', 'Line length']] }, { k: 'desc', l: 'Reverse order (Z→A)', t: 'chk' }, { k: 'ci', l: 'Ignore case', t: 'chk', v: true }, { k: 'empty', l: 'Drop empty lines', t: 'chk', v: true }], sample: 'file10\nfile2\nBanana\napple\nfile1' }),
  'reverse-lines': T((s) => lines(s).reverse().join('\n'), { sample: 'first\nsecond\nthird' }),
  'shuffle-lines': T((s) => { const a = lines(s); for (let i = a.length - 1; i > 0; i--) { const j = randInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a.join('\n'); }, { live: false, btn: 'Shuffle', sample: 'Riya\nAman\nZoya\nKabir\nIsha' }),
  'remove-empty-lines': T((s, o) => lines(s).filter((l) => (o.ws ? l.trim() : l)).join('\n'), { opts: [{ k: 'ws', l: 'Also remove lines with only spaces', t: 'chk', v: true }] }),
  'trim-whitespace': T((s, o) => perLine(s, (l) => (o.side === 'both' ? l.trim() : o.side === 'start' ? l.trimStart() : l.trimEnd())), { opts: [{ k: 'side', l: 'Trim', t: 'sel', o: [['both', 'Both ends'], ['start', 'Start only'], ['end', 'End only']] }] }),
  'remove-extra-spaces': T((s) => perLine(s, (l) => l.replace(/[ \t ]+/g, ' ').trim()), { sample: 'Too    many   spaces   here .' }),
  'remove-line-breaks': T((s, o) => (o.keepParas ? s.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ')).join('\n\n') : s.replace(/\s*\n\s*/g, o.sep === 'space' ? ' ' : o.sep === 'comma' ? ', ' : '')), { opts: [{ k: 'sep', l: 'Replace line breaks with', t: 'sel', o: [['space', 'Space'], ['comma', 'Comma'], ['none', 'Nothing']] }, { k: 'keepParas', l: 'Keep paragraph breaks', t: 'chk', v: true }] }),
  'strip-html': T((s, o) => { const d = new DOMParser().parseFromString(s, 'text/html'); d.querySelectorAll('script,style').forEach((n) => n.remove()); if (o.links) d.querySelectorAll('a[href]').forEach((a) => a.append(` (${a.getAttribute('href')})`)); d.querySelectorAll('br').forEach((b) => b.replaceWith('\n')); d.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6,tr').forEach((b) => b.append('\n')); return d.body.textContent.replace(/\n{3,}/g, '\n\n').trim(); }, { opts: [{ k: 'links', l: 'Keep link URLs in brackets', t: 'chk' }], sample: '<h1>Title</h1><p>Hello <b>world</b> <a href="https://x.com">link</a></p><script>alert(1)</script>' }),
  'smart-quotes': T((s, o) => (o.dir === 'straight' ? s.replace(/[“”„‟″]/g, '"').replace(/[‘’‚‛′]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...') : s.replace(/(^|[\s([{<])"/g, '$1“').replace(/"/g, '”').replace(/(^|[\s([{<])'/g, '$1‘').replace(/'/g, '’')), { opts: [{ k: 'dir', l: 'Convert to', t: 'sel', o: [['straight', 'Straight quotes " \''], ['curly', 'Curly quotes “ ”']] }], sample: '“Hello,” she said — it’s fine…' }),
  'find-replace': T((s, o) => { if (!o.find) return s; let re; try { re = new RegExp(o.regex ? o.find : o.find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), `g${o.ci ? 'i' : ''}${o.regex ? 'm' : ''}u`); } catch (e) { return { error: `Bad pattern: ${e.message}` }; } let n = 0; const t = s.replace(re, (...m) => { n++; return o.regex ? m[0].replace(re, o.replace.replace(/\\n/g, '\n')) : o.replace; }); return { text: t, note: `${n} replacement(s)` }; }, { opts: [{ k: 'find', l: 'Find', t: 'text' }, { k: 'replace', l: 'Replace with', t: 'text' }, { k: 'ci', l: 'Ignore case', t: 'chk' }, { k: 'regex', l: 'Use regular expression ($1 for groups)', t: 'chk' }] }),
  'line-numbers': T((s, o) => lines(s).map((l, i) => `${String(i + (o.start || 1)).padStart(o.pad ? String(lines(s).length + (o.start || 1)).length : 0, '0')}${o.sep}${l}`).join('\n'), { opts: [{ k: 'start', l: 'Start at', t: 'num', v: 1 }, { k: 'sep', l: 'Separator', t: 'sel', o: [['. ', '1. '], [') ', '1) '], [': ', '1: '], ['\t', 'Tab'], [' | ', '1 | ']] }, { k: 'pad', l: 'Pad with zeros (01, 02…)', t: 'chk' }] }),
  'whitespace-visualizer': T((s) => ({ html: `<pre style="white-space:pre-wrap;margin:0">${esc(s).replace(/ /g, '<span style="color:#c0a06a">·</span>').replace(/\t/g, '<span style="color:#7a4fc0">→   </span>').replace(/ /g, '<span style="color:#c62828">⍽</span>').replace(/[​-‍﻿]/g, '<span style="color:#c62828">⁞</span>').replace(/\n/g, '<span style="color:#3c5bb4">¶</span>\n')}</pre>`, note: '· space   → tab   ⍽ non-breaking space   ⁞ invisible char   ¶ line end' }), { sample: 'Tab\there  double  space nbsp​zero-width' }),
  'duplicate-words': T((s) => { const w = wordsOf(s); const c = {}; w.forEach((x) => { const k = x.toLowerCase(); c[k] = (c[k] || 0) + 1; }); const rep = Object.entries(c).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]); const twice = [...s.matchAll(/\b(\p{L}+)\s+\1\b/giu)].map((m) => m[0]); return { rows: [['Back-to-back repeats', twice.length ? twice.join(', ') : 'none'], ['Repeated words', rep.length ? rep.slice(0, 60).map(([k, n]) => `${k} ×${n}`).join(', ') : 'none']] }; }, { in: { mono: false }, sample: 'This is is a test. The test is a good test.' }),
  'repeated-phrases': T((s, o) => { const w = wordsOf(s.toLowerCase()); const n = o.n || 3; const c = {}; for (let i = 0; i + n <= w.length; i++) { const k = w.slice(i, i + n).join(' '); c[k] = (c[k] || 0) + 1; } const r = Object.entries(c).filter(([, x]) => x > 1).sort((a, b) => b[1] - a[1]).slice(0, 50); return r.length ? { rows: r.map(([k, x]) => [`×${x}`, k]) } : { note: 'No repeated phrases found.' }; }, { in: { mono: false }, opts: [{ k: 'n', l: 'Phrase length (words)', t: 'num', v: 3, min: 2, max: 8 }] }),
  'word-frequency': T((s, o) => { const c = {}; wordsOf(s).forEach((x) => { const k = x.toLowerCase(); if (k.length >= (o.min || 1)) c[k] = (c[k] || 0) + 1; }); const r = Object.entries(c).sort((a, b) => b[1] - a[1]); return { text: r.map(([k, v]) => `${k}\t${v}`).join('\n'), note: `${r.length} distinct words`, ext: 'tsv' }; }, { in: { mono: false }, opts: [{ k: 'min', l: 'Min word length', t: 'num', v: 3 }] }),
  'extract-urls': extract(/\bhttps?:\/\/[^\s<>"'`)\]]+[^\s<>"'`)\].,;:!?]/gi),
  'extract-emails': extract(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (x) => x.toLowerCase()),
  'extract-hashtags': extract(/(?<![\p{L}\p{N}_])#[\p{L}\p{N}_]+/gu),
  'extract-mentions': extract(/(?<![\p{L}\p{N}_.@])@[A-Za-z0-9_.]{2,30}/g),
  'extract-numbers': extract(/-?\d[\d,]*(?:\.\d+)?/g, (x) => x.replace(/,/g, '')),
  'extract-phones': extract(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}/g, (x) => x.trim()),
  'case-converter': T((s) => ({ rows: Object.entries({ 'camelCase': 'camel', 'PascalCase': 'pascal', 'snake_case': 'snake', 'kebab-case': 'kebab', 'CONSTANT_CASE': 'constant', 'dot.case': 'dot', 'path/case': 'path', 'lowercase': 'lower', 'UPPERCASE': 'upper', 'Title Case': 'title', 'Sentence case': 'sentence', 'aLtErNaTiNg': 'alternating', 'iNVERSE': 'inverse' }).map(([l, k]) => [l, CASES[k](s)]) }), { in: { mono: false, rows: 4 }, sample: 'the quick brown fox' }),
  'camel-case': caseTool('camel'), 'pascal-case': caseTool('pascal'), 'snake-case': caseTool('snake'), 'kebab-case': caseTool('kebab'), 'constant-case': caseTool('constant'), 'dot-case': caseTool('dot'), 'path-case': caseTool('path'),
  'lowercase': caseTool('lower'), 'uppercase': caseTool('upper'), 'title-case': caseTool('title'), 'sentence-case': caseTool('sentence'),
  'slug-generator': T((s, o) => perLine(s, (l) => slugify(l, o.sep)), { opts: [{ k: 'sep', l: 'Separator', t: 'sel', o: [['-', 'hyphen -'], ['_', 'underscore _']] }], sample: 'Top 10 Tools for Students — 2026!' }),
  'reverse-text': T((s, o) => (o.mode === 'chars' ? [...s].reverse().join('') : o.mode === 'words' ? perLine(s, (l) => l.split(/(\s+)/).reverse().join('')) : perLine(s, (l) => [...l].reverse().join(''))), { opts: [{ k: 'mode', l: 'Reverse', t: 'sel', o: [['chars', 'Whole text'], ['line', 'Each line'], ['words', 'Word order']] }], sample: 'Hello world' }),
  'add-prefix-suffix': T((s, o) => perLine(s, (l) => (o.skip && !l.trim() ? l : `${o.pre}${l}${o.suf}`)), { opts: [{ k: 'pre', l: 'Prefix', t: 'text', v: '- ' }, { k: 'suf', l: 'Suffix', t: 'text' }, { k: 'skip', l: 'Skip empty lines', t: 'chk', v: true }] }),
  'wrap-text': T((s, o) => perLine(s, (l) => { const w = o.w || 80; const out = []; let cur = ''; for (const word of l.split(/\s+/)) { if ((cur + ' ' + word).trim().length > w && cur) { out.push(cur); cur = word; } else cur = (cur ? cur + ' ' : '') + word; } out.push(cur); return out.join('\n'); }), { opts: [{ k: 'w', l: 'Max line width', t: 'num', v: 80 }] }),
  'lorem-ipsum': { kind: 'gen', run: (o) => { const n = Math.min(200, Math.max(1, o.n || 3)); let out; if (o.type === 'words') { const w = Array.from({ length: n }, () => pick(LOREM)); if (o.classic) w.splice(0, 2, 'lorem', 'ipsum'); out = w.join(' '); } else if (o.type === 'sentences') out = Array.from({ length: n }, loremSentence).join(' '); else out = Array.from({ length: n }, () => Array.from({ length: 4 + randInt(4) }, loremSentence).join(' ')).join(o.html ? '\n' : '\n\n'); if (o.classic && o.type !== 'words') out = `Lorem ipsum dolor sit amet, ${out.charAt(0).toLowerCase()}${out.slice(1)}`; if (o.html && o.type === 'paragraphs') out = out.split('\n').map((p) => `<p>${p}</p>`).join('\n'); return out; }, opts: [{ k: 'n', l: 'How many', t: 'num', v: 3 }, { k: 'type', l: 'Of', t: 'sel', o: [['paragraphs', 'Paragraphs'], ['sentences', 'Sentences'], ['words', 'Words']] }, { k: 'classic', l: 'Start with "Lorem ipsum"', t: 'chk', v: true }, { k: 'html', l: 'Wrap paragraphs in <p>', t: 'chk' }] },
  'fancy-text': T((s) => ({ node: h('div', { class: 'tool-body', style: { gap: '6px' } }, Object.entries(FANCY).filter(([k]) => k !== 'Bubble').map(([k, fn]) => { const v = fn(s || 'Lemonkit'); return h('div', { class: 'fileitem', style: { cursor: 'pointer' }, title: 'Click to copy', onclick: () => navigator.clipboard?.writeText(v).then(() => import('../lib/ui.js').then((u) => u.toast('Copied ✓'))) }, h('small', { class: 'mini', style: { width: '120px', flex: 'none' } }, k), h('span', { class: 'nm', style: { fontSize: '19px' } }, v)); })) }), { in: { ph: 'Type something…', mono: false, rows: 3 }, sample: 'Lemonkit 2026' }),
  'bold-text': fancyOne('Bold'), 'italic-text': fancyOne('Italic'), 'cursive-text': fancyOne('Script'), 'strikethrough-text': fancyOne('Strikethrough'),
  'upside-down-text': fancyOne('Upside down'), 'small-caps-text': fancyOne('Small caps'), 'bubble-text': fancyOne('Circled'), 'underline-text': fancyOne('Underline'),
  'fancy-to-plain': T((s) => defancy(s), { in: { mono: false }, sample: '𝐓𝐢𝐟𝐟𝐢𝐧𝐤𝐢𝐭 𝒾𝓈 ⓕⓤⓝ' }),
  'text-redactor': T((s, o) => { const rules = []; if (o.email) rules.push(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g); if (o.phone) rules.push(/(?:\+?\d{1,3}[\s-]?)?\d{5}[\s-]?\d{5}|\+?\d[\d\s-]{8,}\d/g); if (o.cards) rules.push(/\b(?:\d[ -]?){13,19}\b/g); if (o.ids) rules.push(/\b\d{4}\s?\d{4}\s?\d{4}\b|\b[A-Z]{5}\d{4}[A-Z]\b/g); if (o.url) rules.push(/https?:\/\/\S+/g); if (o.ip) rules.push(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g); const custom = o.words.split(',').map((w) => w.trim()).filter(Boolean); if (custom.length) rules.push(new RegExp(custom.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gi')); let n = 0; let t = s; for (const r of rules) t = t.replace(r, (m) => { n++; return o.style === 'block' ? '█'.repeat(Math.min(m.length, 12)) : '[REDACTED]'; }); return { text: t, note: `${n} item(s) hidden` }; }, { in: { mono: false }, opts: [{ k: 'email', l: 'Emails', t: 'chk', v: true }, { k: 'phone', l: 'Phone numbers', t: 'chk', v: true }, { k: 'cards', l: 'Card / account numbers', t: 'chk', v: true }, { k: 'ids', l: 'Aadhaar-style & PAN numbers', t: 'chk', v: true }, { k: 'url', l: 'Links', t: 'chk' }, { k: 'ip', l: 'IP addresses', t: 'chk' }, { k: 'words', l: 'Also hide these words (comma separated)', t: 'text' }, { k: 'style', l: 'Replace with', t: 'sel', o: [['label', '[REDACTED]'], ['block', '█████']] }], sample: 'Call Riya at 98765 43210 or riya@mail.com. Card 4111 1111 1111 1111, PAN ABCDE1234F.' }),
  'encrypt-text': T(async (s, o) => (s && o.pass ? `TK1:${b64.fromBytes(await encryptBytes(new TextEncoder().encode(s), o.pass))}` : ''), { live: false, btn: 'Encrypt', in: { mono: false, ph: 'Secret message…' }, opts: [{ k: 'pass', l: 'Password', t: 'text' }], note: 'AES-256-GCM' }),
  'decrypt-text': T(async (s, o) => { if (!s.trim()) return ''; const raw = s.trim().replace(/^TK1:/, ''); return new TextDecoder().decode(await decryptBytes(b64.toBytes(raw), o.pass)); }, { live: false, btn: 'Decrypt', opts: [{ k: 'pass', l: 'Password', t: 'text' }] }),
};
