import { h, field, numInput, store, round } from '../lib/ui.js';

export function stats(text, wpp = 200) {
  const words = text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu) || [];
  const sentences = (text.match(/[^.!?।]+[.!?।]+/g) || []).length || (words.length ? 1 : 0);
  const paras = text.split(/\n\s*\n/).filter((p) => p.trim()).length;
  return {
    words: words.length, chars: [...text].length, charsNoSpace: [...text.replace(/\s/g, '')].length, sentences, paras,
    read: words.length / 200, speak: words.length / 130, pages: words.length / wpp,
    top: Object.entries(words.map((w) => w.toLowerCase()).filter((w) => w.length > 3).reduce((m, w) => ((m[w] = (m[w] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 8),
  };
}

export function render(root) {
  const ta = h('textarea', { rows: 12, placeholder: 'Paste or type your answer / essay here…' });
  ta.value = store.get('wc', '');
  const wpp = numInput({ value: store.get('wpp', 200), min: 50, max: 600 });
  const limit = numInput({ placeholder: 'optional, e.g. 500', min: 1 });
  const out = h('div', { class: 'stats' });
  const top = h('div', { class: 'progress-text' });
  const mins = (m) => (m < 1 ? `${Math.max(1, Math.round(m * 60))} sec` : `${round(m, 1)} min`);
  const calc = () => {
    store.set('wc', ta.value.slice(0, 100000)); store.set('wpp', +wpp.value || 200);
    const s = stats(ta.value, +wpp.value || 200);
    const lim = +limit.value;
    const box = (v, l, color) => h('div', { class: 'stat' }, h('b', { style: color ? { color } : {} }, v), h('span', {}, l));
    out.replaceChildren(
      box(s.words.toLocaleString(), lim ? `words (limit ${lim}: ${s.words > lim ? `${s.words - lim} over` : `${lim - s.words} left`})` : 'words', lim ? (s.words > lim ? 'var(--redpen)' : 'var(--tick)') : null),
      box(s.chars.toLocaleString(), 'characters'), box(s.charsNoSpace.toLocaleString(), 'characters (no spaces)'),
      box(s.sentences, 'sentences'), box(s.paras, 'paragraphs'), box(mins(s.read), 'reading time'), box(mins(s.speak), 'speaking time (speech)'),
      box(round(s.pages, 1), 'handwritten pages (approx.)'));
    top.textContent = s.top.length ? `Most used: ${s.top.map(([w, n]) => `${w} (${n})`).join(', ')}` : '';
  };
  [ta, wpp, limit].forEach((e) => e.addEventListener('input', calc));
  calc();
  root.append(field('Your text', ta), h('div', { class: 'grid' }, field('Word limit', limit), field('Your handwriting: words per page', wpp)), out, top);
}
