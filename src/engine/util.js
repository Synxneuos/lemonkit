// Small text helpers shared by many tools.
export const lines = (s) => s.replace(/\r\n?/g, '\n').split('\n');
export const wordsOf = (s) => s.match(/[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}'’_-]*/gu) || [];
export const splitWords = (s) => s
  .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2')
  .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1 $2')
  .split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
const SMALL = new Set('a an and as at but by en for if in nor of on or per the to v vs via with'.split(' '));
export const CASES = {
  camel: (s) => splitWords(s).map((w, i) => (i ? cap(w) : w.toLowerCase())).join(''),
  pascal: (s) => splitWords(s).map(cap).join(''),
  snake: (s) => splitWords(s).map((w) => w.toLowerCase()).join('_'),
  kebab: (s) => splitWords(s).map((w) => w.toLowerCase()).join('-'),
  constant: (s) => splitWords(s).map((w) => w.toUpperCase()).join('_'),
  dot: (s) => splitWords(s).map((w) => w.toLowerCase()).join('.'),
  path: (s) => splitWords(s).map((w) => w.toLowerCase()).join('/'),
  lower: (s) => s.toLowerCase(),
  upper: (s) => s.toUpperCase(),
  title: (s) => s.toLowerCase().replace(/[\p{L}\p{N}][^\s-]*/gu, (w, i) => (i > 0 && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))),
  sentence: (s) => s.toLowerCase().replace(/(^\s*|[.!?।]\s+)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()),
  alternating: (s) => [...s].map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join(''),
  inverse: (s) => [...s].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join(''),
};
export const perLine = (s, fn) => lines(s).map(fn).join('\n');
export const slugify = (s, sep = '-') => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, sep).replace(new RegExp(`^\\${sep}+|\\${sep}+$`, 'g'), '');
export const b64 = {
  enc: (str) => btoa(String.fromCharCode(...new TextEncoder().encode(str))),
  dec: (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/[\s]/g, '').replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(b.replace(/\s/g, '').length / 4) * 4, '=')), (c) => c.charCodeAt(0))),
  fromBytes: (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); },
  toBytes: (b) => Uint8Array.from(atob(b.replace(/\s/g, '')), (c) => c.charCodeAt(0)),
};
export const hex = { fromBytes: (u8) => [...u8].map((b) => b.toString(16).padStart(2, '0')).join(''), toBytes: (s) => { const c = s.replace(/[^0-9a-f]/gi, ''); if (c.length % 2) throw new Error('Hex needs an even number of digits.'); return Uint8Array.from(c.match(/../g) || [], (x) => parseInt(x, 16)); } };
export function randomBytes(n) { const a = new Uint8Array(n); crypto.getRandomValues(a); return a; }
export function randInt(max) { // unbiased 0..max-1 (works up to 2^53)
  max = Math.floor(max);
  if (!(max > 0)) return 0;
  if (max <= 0x100000000) {
    const lim = Math.floor(0x100000000 / max) * max; const a = new Uint32Array(1);
    do crypto.getRandomValues(a); while (a[0] >= lim);
    return a[0] % max;
  }
  const a = new Uint32Array(2); const M = 2 ** 53; const lim = Math.floor(M / max) * max; let v;
  do { crypto.getRandomValues(a); v = (a[0] & 0x1fffff) * 0x100000000 + a[1]; } while (v >= lim);
  return v % max;
}
export const pick = (arr) => arr[randInt(arr.length)];
export function diffHtml(a, b, mode, esc) {
  return import('diff').then((D) => {
    const parts = mode === 'chars' ? D.diffChars(a, b) : mode === 'words' ? D.diffWordsWithSpace(a, b) : D.diffLines(a, b);
    let add = 0, del = 0;
    const html = parts.map((p) => { if (p.added) add += p.count || 1; if (p.removed) del += p.count || 1; const t = esc(p.value); return p.added ? `<ins>${t}</ins>` : p.removed ? `<del>${t}</del>` : `<span>${t}</span>`; }).join('');
    return { html: `<div class="diff">${html}</div>`, stats: [['added', add, 'var(--tick)'], ['removed', del, 'var(--redpen)']] };
  });
}
export const fmtNum = (n, d = 2) => (Number.isFinite(n) ? (+n.toFixed(d)).toLocaleString('en-IN', { maximumFractionDigits: d }) : '—');
export const money = (n, cur = '₹') => (Number.isFinite(n) ? `${cur}${(+n.toFixed(2)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—');
