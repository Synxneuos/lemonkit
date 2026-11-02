import { h, btn, field, input, select, seg, store, toast } from '../lib/ui.js';
import { cite, stripTags } from '../lib/cite.js';
import { todayIso } from '../lib/strip.js';

export function render(root) {
  let type = 'book';
  const style = select([{ value: 'apa', label: 'APA 7th' }, { value: 'mla', label: 'MLA 9th' }, { value: 'ieee', label: 'IEEE' }]);
  style.value = store.get('citeStyle', 'apa');
  const f = {
    authors: h('textarea', { rows: 3, placeholder: 'One author per line, e.g.\nSharma, Ravi Kumar\nAnita Desai' }),
    title: input({ placeholder: 'Title' }), year: input({ placeholder: 'e.g. 2024', inputmode: 'numeric' }),
    publisher: input({ placeholder: 'e.g. NCERT / Pearson' }), edition: input({ placeholder: 'e.g. 3', inputmode: 'numeric' }), city: input({ placeholder: 'City (IEEE only)' }),
    container: input({ placeholder: '' }), volume: input({ placeholder: 'Vol.' }), issue: input({ placeholder: 'No.' }), pages: input({ placeholder: 'e.g. 12-30' }),
    url: input({ placeholder: 'https://…' }), published: h('input', { type: 'date' }), accessed: h('input', { type: 'date', value: todayIso() }),
  };
  f.authors.style.minHeight = '70px';
  const preview = h('div', { class: 'out', style: { fontSize: '16px' } });
  const listEl = h('ol', { style: { paddingLeft: '22px', margin: 0 } });
  const bib = store.get('bib', []);
  const form = h('div');
  const vals = () => Object.fromEntries(Object.entries(f).map(([k, el]) => [k, el.value.trim()]));
  const refresh = () => { store.set('citeStyle', style.value); preview.innerHTML = cite(style.value, type, vals()); drawList(); };
  const drawList = () => {
    const items = bib.map((b, idx) => ({ idx, html: cite(style.value, b.type, b.v) }));
    if (style.value !== 'ieee') items.sort((x, y) => stripTags(x.html).localeCompare(stripTags(y.html)));
    listEl.style.listStyle = 'none';
    listEl.replaceChildren(...items.map((it, i) => {
      const li = h('li', { style: { margin: '6px 0', paddingLeft: style.value === 'ieee' ? '0' : '2em', textIndent: style.value === 'ieee' ? '0' : '-2em' } });
      li.innerHTML = `${style.value === 'ieee' ? `[${i + 1}] ` : ''}${it.html}`;
      li.append(' ', btn('✕', () => { bib.splice(it.idx, 1); store.set('bib', bib); drawList(); }, 'small red'));
      return li;
    }));
  };
  const show = (...keys) => keys.map((k) => field({ authors: 'Author(s)', title: 'Title', year: 'Year', publisher: 'Publisher', edition: 'Edition', city: 'City', container: type === 'journal' ? 'Journal name' : 'Website name', volume: 'Volume', issue: 'Issue', pages: 'Pages', url: type === 'journal' ? 'DOI / URL' : 'URL', published: 'Published on (if shown)', accessed: 'Accessed on' }[k], f[k]));
  const drawForm = () => {
    const keys = type === 'book' ? ['title', 'year', 'publisher', 'edition', 'city', 'url'] : type === 'journal' ? ['title', 'container', 'year', 'volume', 'issue', 'pages', 'url'] : ['title', 'container', 'url', 'published', 'accessed'];
    form.replaceChildren(h('div', { class: 'grid two' }, show('authors')), h('div', { class: 'grid' }, show(...keys)));
    refresh();
  };
  const tabs = seg([{ value: 'book', label: 'Book' }, { value: 'website', label: 'Website' }, { value: 'journal', label: 'Journal / paper' }], type, (v) => { type = v; drawForm(); });
  Object.values(f).forEach((el) => el.addEventListener('input', refresh));
  style.addEventListener('input', refresh);
  const copyRich = async (html) => {
    try {
      if (window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([stripTags(html)], { type: 'text/plain' }) })]);
      else await navigator.clipboard.writeText(stripTags(html));
      toast('Copied ✓ — paste into Word / Google Docs');
    } catch { toast('Copy failed — select the text and copy manually'); }
  };
  drawForm();
  root.append(h('div', { class: 'row-btns' }, tabs, field('Style', style)), form,
    h('div', { class: 'subhead' }, 'Your reference'), preview,
    h('div', { class: 'row-btns' }, btn('Copy', () => copyRich(preview.innerHTML)), btn('+ Add to bibliography', () => { bib.push({ type, v: vals() }); store.set('bib', bib); drawList(); toast('Added ✓'); }, 'primary')),
    h('div', { class: 'subhead' }, 'Bibliography (saved on this device)'), h('div', { class: 'out' }, listEl),
    h('div', { class: 'row-btns' }, btn('Copy all', () => copyRich([...listEl.children].map((li) => { const c = li.cloneNode(true); c.querySelector('button')?.remove(); return `<p>${c.innerHTML}</p>`; }).join(''))), btn('Clear', () => { bib.splice(0); store.set('bib', bib); drawList(); }, 'red')));
}
