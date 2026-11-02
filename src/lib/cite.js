// Reference formatters (APA 7, MLA 9, IEEE). Returns HTML (titles in <i>) — plain text = strip tags.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const MLA_MON = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
const APA_MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const IEEE_MON = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Oct.', 'Nov.', 'Dec.'];

export function parseAuthors(text) {
  return String(text || '').split(/\n|;/).map((s) => s.trim()).filter(Boolean).map((s) => {
    if (s.includes(',')) { const [last, first] = s.split(',').map((x) => x.trim()); return { last, first: first || '' }; }
    const parts = s.split(/\s+/);
    if (parts.length === 1) return { last: parts[0], first: '', org: true };
    return { last: parts.pop(), first: parts.join(' ') };
  });
}
const initials = (first) => first.split(/[\s-]+/).filter(Boolean).map((n) => `${n[0].toUpperCase()}.`).join(' ');
const date = (iso) => { if (!iso) return null; const [y, m, d] = iso.split('-').map(Number); return { y, m: m - 1, d }; };
const ord = (n) => { const v = +n; if (!v) return n; const s = ['th', 'st', 'nd', 'rd'], r = v % 100; return v + (s[(r - 20) % 10] || s[r] || s[0]); };
const end = (s) => (/[.?!]$/.test(s) ? s : `${s}.`);
const sentenceCase = (s) => s; // keep what the student typed — capitalisation rules vary by teacher

function apaNames(a) {
  const f = (x) => (x.org || !x.first ? esc(x.last) : `${esc(x.last)}, ${initials(x.first)}`);
  if (!a.length) return '';
  if (a.length === 1) return f(a[0]);
  if (a.length <= 20) return `${a.slice(0, -1).map(f).join(', ')}, &amp; ${f(a[a.length - 1])}`;
  return `${a.slice(0, 19).map(f).join(', ')}, … ${f(a[a.length - 1])}`;
}
function mlaNames(a) {
  const full = (x, inv) => (x.org || !x.first ? esc(x.last) : inv ? `${esc(x.last)}, ${esc(x.first)}` : `${esc(x.first)} ${esc(x.last)}`);
  if (!a.length) return '';
  if (a.length === 1) return full(a[0], true);
  if (a.length === 2) return `${full(a[0], true)}, and ${full(a[1], false)}`;
  return `${full(a[0], true)}, et al`;
}
function ieeeNames(a) {
  const f = (x) => (x.org || !x.first ? esc(x.last) : `${initials(x.first)} ${esc(x.last)}`);
  if (!a.length) return '';
  if (a.length > 6) return `${f(a[0])} <i>et al.</i>`;
  if (a.length === 1) return f(a[0]);
  if (a.length === 2) return `${f(a[0])} and ${f(a[1])}`;
  return `${a.slice(0, -1).map(f).join(', ')}, and ${f(a[a.length - 1])}`;
}

export function cite(style, type, v) {
  const a = parseAuthors(v.authors);
  const title = esc(sentenceCase(v.title || 'Untitled'));
  const pub = date(v.published);
  const acc = date(v.accessed);
  const year = esc(v.year || pub?.y || '');
  const ed = v.edition && +v.edition > 1 ? v.edition : '';
  const url = esc(v.url || '');
  const pages = esc((v.pages || '').replace(/-/g, '–'));
  if (style === 'apa') {
    const names = apaNames(a);
    const when = type === 'website' && pub ? `${pub.y}, ${APA_MON[pub.m]} ${pub.d}` : (year || 'n.d.');
    if (type === 'book') return `${names ? `${end(names)} ` : ''}(${when}). <i>${title}</i>${ed ? ` (${ord(ed)} ed.)` : ''}. ${end(esc(v.publisher || ''))}${url ? ` ${url}` : ''}`.replace(/\s+\./g, '.');
    if (type === 'journal') return `${names ? `${end(names)} ` : ''}(${when}). ${end(title)} <i>${esc(v.container)}</i>${v.volume ? `, <i>${esc(v.volume)}</i>` : ''}${v.issue ? `(${esc(v.issue)})` : ''}${pages ? `, ${pages}` : ''}.${url ? ` ${url}` : ''}`;
    return names
      ? `${end(names)} (${when}). <i>${title}</i>. ${v.container ? `${end(esc(v.container))} ` : ''}${url}`
      : `<i>${title}</i>. (${when}). ${v.container ? `${end(esc(v.container))} ` : ''}${url}`;
  }
  if (style === 'mla') {
    const names = mlaNames(a);
    const lead = names ? `${end(names)} ` : '';
    const plainUrl = url.replace(/^https?:\/\//, '');
    const dmy = (d) => `${d.d} ${MLA_MON[d.m]} ${d.y}`;
    if (type === 'book') return `${lead}<i>${title}</i>. ${ed ? `${ord(ed)} ed., ` : ''}${v.publisher ? `${esc(v.publisher)}, ` : ''}${year}.`;
    if (type === 'journal') return `${lead}“${end(title)}” <i>${esc(v.container)}</i>${v.volume ? `, vol. ${esc(v.volume)}` : ''}${v.issue ? `, no. ${esc(v.issue)}` : ''}${year ? `, ${year}` : ''}${pages ? `, pp. ${pages}` : ''}.${plainUrl ? ` ${plainUrl}.` : ''}`;
    return `${lead}“${end(title)}” ${v.container ? `<i>${esc(v.container)}</i>, ` : ''}${pub ? `${dmy(pub)}, ` : year ? `${year}, ` : ''}${plainUrl}.${acc ? ` Accessed ${dmy(acc)}.` : ''}`;
  }
  // IEEE
  const names = ieeeNames(a);
  const lead = names ? `${names}, ` : '';
  if (type === 'book') return `${lead}<i>${title}</i>${ed ? `, ${ord(ed)} ed` : ''}. ${v.city ? `${esc(v.city)}: ` : ''}${esc(v.publisher || '')}${year ? `, ${year}` : ''}.`;
  if (type === 'journal') return `${lead}“${title},” <i>${esc(v.container)}</i>${v.volume ? `, vol. ${esc(v.volume)}` : ''}${v.issue ? `, no. ${esc(v.issue)}` : ''}${pages ? `, pp. ${pages}` : ''}, ${year}${v.url ? `, doi/URL: ${url}` : ''}.`;
  return `${lead}“${title},” ${v.container ? `${esc(v.container)}. ` : ''}${acc ? `Accessed: ${IEEE_MON[acc.m]} ${acc.d}, ${acc.y}. ` : ''}[Online]. Available: ${url}`;
}

export const stripTags = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
