import './styles.css';
import { h, store, matchesAccept, copyText } from './lib/ui.js';
import { ALL, CATS, byId, inCat, MODULE } from './catalog.js';
import { sections } from './groups.js';
import { LANGUAGES, LANG_CODES, detectLanguage, getLangMeta, UI_STRINGS, CAT_TRANSLATIONS } from './i18n.js';

const N = ALL.length;

let lang = store.get('lang', detectLanguage());
if (!LANG_CODES.has(lang)) lang = 'en';
let query = '';
let pendingFiles = null;

const t = (k, ...args) => {
  const dict = UI_STRINGS[lang] || UI_STRINGS.en;
  const val = dict[k] ?? UI_STRINGS.en[k];
  return typeof val === 'function' ? val(...args) : val;
};
const toolName = (tool) => (tool[lang] || tool.en)[0];
const toolDesc = (tool) => (tool[lang] || tool.en)[1];
const catOf = (k) => CATS.find((c) => c.k === k);
const catName = (k) => (CAT_TRANSLATIONS[k]?.[lang] || CAT_TRANSLATIONS[k]?.en || [catOf(k)?.en || k])[0];
const catNote = (k) => (CAT_TRANSLATIONS[k]?.[lang] || CAT_TRANSLATIONS[k]?.en || ['', catOf(k)?.note || ''])[1];
const applyLangAttrs = (code) => {
  const meta = getLangMeta(code);
  document.documentElement.lang = meta.code;
  document.documentElement.dir = meta.dir;
};
const today = () => new Date().toLocaleDateString(getLangMeta(lang).locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
const pageNo = (tool) => String(ALL.indexOf(tool) * 2 + 3);

function renderTop() {
  const langSelect = h('select', {
    class: 'lang-select',
    'aria-label': 'Language',
    onchange: (e) => {
      lang = e.target.value;
      store.set('lang', lang);
      applyLangAttrs(lang);
      route();
      renderTop();
      renderFooter();
    },
  }, LANGUAGES.map((l) => h('option', { value: l.code, selected: lang === l.code }, `${l.short} · ${l.label}`)));

  document.getElementById('topbar').replaceChildren(h('div', { class: 'topbar-in' },
    h('a', { class: 'brand', href: '#/' }, h('img', { src: './icon.svg', alt: '' }), h('span', {}, h('b', {}, 'lemonkit'), h('small', {}, t('tagline')))),
    h('span', { class: 'spacer' }),
    h('span', { class: 'chip-zero', title: t('zeroTitle') }, h('b', {}, '0'), ` ${t('zero')}`),
    h('div', { class: 'lang' }, langSelect),
  ));
}

function renderFooter() {
  const rows = [];
  for (let i = 1; i <= 10; i++) rows.push(h('span', {}, `2 × ${i} = ${2 * i}`), h('span', {}, `5 × ${i} = ${5 * i}`), h('span', {}, `9 × ${i} = ${9 * i}`));
  document.getElementById('backcover').replaceChildren(h('div', { class: 'backcover-in' },
    h('div', {}, h('h3', {}, t('bc1', N)), h('p', {}, t('bc2')), h('p', {}, t('bc3'))),
    h('div', { class: 'tables', 'aria-hidden': 'true' }, rows),
    tipJar(),
  ));
}

/* ---------- tip jar (donations) ---------- */
const TIP_WALLETS = [
  { chain: 'Solana', note: 'SOL & Solana tokens', addr: '9t7s264YNMrVpzpoRdLD4QN4YfixMGarbcZVLzHitMM' },
  { chain: 'EVM', note: 'Ethereum, Base, BNB Chain, Polygon, Arbitrum… (same address)', addr: '0xa06c46cd9de5c358d696475146f2dffd8bdc9323' },
];
function tipJar() {
  return h('div', { class: 'tipjar', id: 'tip' },
    h('h3', {}, `🍋 ${t('tipTitle')}`),
    h('p', {}, t('tipNote')),
    h('div', { class: 'tip-list' }, TIP_WALLETS.map((w) => h('div', { class: 'tip-card' },
      h('div', { class: 'tip-head' }, h('b', {}, w.chain), h('small', {}, w.note)),
      h('code', { class: 'tip-addr' }, w.addr),
      h('button', { type: 'button', class: 'tip-copy', onclick: () => copyText(w.addr) }, t('copy'))))),
  );
}

/* ---------- smart drop: what can I do with this file? ---------- */
const SUGGEST = {
  pdf: ['pdf-compress', 'pdf-merge', 'pdf-split', 'pdf-organize', 'sign-pdf', 'pdf-editor', 'pdf-to-jpg', 'pdf-to-text', 'protect-pdf', 'unlock-pdf', 'pdf-watermark', 'pdf-header-footer', 'redact-pdf', 'ai-summary'],
  image: ['assignment-submit', 'photos-to-pdf', 'exam-photo', 'signature-clean', 'image-compress', 'image-resize', 'image-convert', 'photo-editor', 'image-crop', 'remove-white-background', 'ocr', 'social-image-resizer', 'remove-metadata', 'image-watermark'],
  text: ['word-counter', 'ai-summary', 'ai-flashcards', 'text-cleaner', 'case-converter', 'text-to-pdf', 'remove-line-breaks', 'text-diff'],
  audio: ['audio-trimmer', 'audio-converter', 'audio-speed-changer', 'remove-silence', 'audio-volume-booster', 'normalize-audio', 'audio-inspector', 'audio-joiner'],
  video: ['video-compressor', 'video-trimmer', 'video-to-audio', 'video-to-gif', 'video-cropper', 'video-info', 'video-rotate-flip', 'video-thumbnail-sheet'],
  data: ['csv-studio', 'json-studio', 'csv-to-json', 'json-to-csv', 'csv-chart', 'csv-analyzer'],
  other: ['file-inspector', 'zip-creator', 'file-hash-checksum', 'encrypt-file', 'hex-viewer', 'file-to-base64'],
  zip: ['zip-extractor', 'archive-browser', 'file-inspector'],
};
function fileKind(f) {
  if (matchesAccept(f, 'application/pdf,.pdf')) return 'pdf';
  if (matchesAccept(f, 'image/*')) return 'image';
  if (matchesAccept(f, 'audio/*,.mp3,.wav,.m4a,.flac,.ogg,.opus')) return 'audio';
  if (matchesAccept(f, 'video/*,.mp4,.mov,.mkv,.webm')) return 'video';
  if (matchesAccept(f, '.csv,.tsv,.json,application/json,text/csv')) return 'data';
  if (matchesAccept(f, '.zip,.jar,.apk,.docx,.xlsx,.pptx,application/zip')) return 'zip';
  if (matchesAccept(f, 'text/*,.txt,.md')) return 'text';
  return 'other';
}

/* ---------- file-folder UI: tabs on top, each tab holds only its own tools ---------- */
const HOME_COLOR = '#f3e3c3';
const colorOf = (k) => (k === 'home' ? HOME_COLOR : catOf(k)?.color || HOME_COLOR);

function folderTabs(active) {
  const tabs = [{ k: 'home', name: t('home'), href: '#/', count: null },
    ...CATS.map((c) => ({ k: c.k, name: catName(c.k), href: `#/c/${c.k}`, count: inCat(c.k).length }))];
  const tab = (x) => h('a', { class: `ftab${x.k === 'ai' ? ' ai' : ''}`, href: x.href, style: { '--tabc': colorOf(x.k) }, 'aria-current': active === x.k ? 'page' : null },
    h('span', { class: 'ftab-name' }, x.name), x.count != null ? h('span', { class: 'ftab-count' }, x.count) : null);
  // Card-index style: two rows of tabs; the row holding the open folder sits in front, touching the folder.
  const half = Math.ceil(tabs.length / 2);
  const rows = [tabs.slice(0, half), tabs.slice(half)];
  const frontIdx = rows[1].some((x) => x.k === active) ? 1 : 0;
  const ordered = [rows[1 - frontIdx], rows[frontIdx]];
  const nav = h('nav', { class: 'folder-tabs', 'aria-label': t('folders') },
    h('div', { class: 'ftab-row rear' }, ordered[0].map(tab)),
    h('div', { class: 'ftab-row fore' }, ordered[1].map(tab)),
    h('div', { class: 'ftab-row all' }, tabs.map(tab)));
  requestAnimationFrame(() => { const a = nav.querySelector('.ftab-row.all [aria-current="page"]'); if (a && a.offsetParent) a.parentElement.scrollLeft = a.offsetLeft - a.parentElement.clientWidth / 2 + a.clientWidth / 2; });
  return nav;
}
function folder(active, ...children) {
  return [folderTabs(active), h('div', { class: 'folder', style: { '--tabc': colorOf(active) } }, ...children)];
}

function fileCard(x, { showCat = false } = {}) {
  return h('a', { class: 'file', href: `#/t/${x.id}`, style: { '--tabc': colorOf(x.cat) } },
    h('span', { class: 'file-top' },
      h('strong', {}, toolName(x)),
      x.remark ? h('span', { class: `remark-chip ${x.remark === 'AI' ? 'ai' : ''}` }, x.remark) : null),
    h('span', { class: 'file-desc' }, toolDesc(x)),
    showCat ? h('span', { class: 'file-cat' }, catName(x.cat)) : null);
}
const fileGrid = (list, opts) => h('div', { class: 'file-grid' }, list.map((x) => fileCard(x, opts)));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

function folderOverview() {
  return h('div', { class: 'shelf', role: 'list' },
    CATS.map((c) => h('a', { role: 'listitem', class: 'spine', href: `#/c/${c.k}`, style: { '--tabc': c.color } },
      h('b', {}, catName(c.k)), h('span', { class: 'cnt' }, `${inCat(c.k).length} ${t('tools')}`), h('small', {}, catNote(c.k)))));
}

function searchBox(onChange) {
  const s = h('input', { type: 'search', placeholder: t('findPh', N), value: query, 'aria-label': t('find'), oninput: () => { query = s.value; onChange(); } });
  return s;
}
const match = (x, q) => !q || q.split(/\s+/).every((w) => `${x.en.join(' ')} ${x[lang] ? x[lang].join(' ') : ''} ${x.id} ${x.cats.map((k) => `${catOf(k).en} ${catName(k)}`).join(' ')}`.toLowerCase().includes(w));

const AI_SPOTLIGHT_IDS = ['ai-summary', 'ai-flashcards', 'ai-quiz', 'ask-notes'];

function aiSpotlight() {
  const cards = t('aiCards') || {};
  return h('section', { class: 'ai-spotlight', 'aria-labelledby': 'ai-spot-h' },
    h('div', { class: 'ai-spot-head' },
      h('div', {},
        h('span', { class: 'remark-chip ai' }, t('aiBadge')),
        h('h2', { id: 'ai-spot-h' }, t('aiSpotTitle')),
        h('p', {}, t('aiSpotSub')),
      ),
      h('a', { class: 'ai-folder-btn', href: '#/c/ai' }, t('aiFolderBtn')),
    ),
    h('div', { class: 'ai-grid' },
      AI_SPOTLIGHT_IDS.map((id) => {
        const [title, desc] = cards[id] || [id, ''];
        return h('a', { class: 'ai-card', href: `#/t/${id}` },
          h('div', { class: 'ai-card-top' },
            h('span', { class: 'remark-chip ai' }, t('aiBadge')),
            h('strong', {}, title),
          ),
          h('p', {}, desc),
        );
      }),
    ),
  );
}

function home() {
  const suggestBox = h('div', { class: 'suggest' });
  const fileIn = h('input', { type: 'file', multiple: true, 'aria-label': t('dropBig') });
  const drop = h('label', { class: 'drop' }, h('b', {}, t('dropBig')), h('small', {}, t('dropHint')), fileIn);
  const take = (list) => {
    const files = [...(list || [])];
    if (!files.length) return;
    const kind = fileKind(files[0]);
    pendingFiles = files;
    suggestBox.replaceChildren(
      h('small', { style: { width: '100%' } }, `${files.length} file(s): ${files.map((f) => f.name).join(', ').slice(0, 90)}`),
      h('b', { style: { width: '100%', fontFamily: 'var(--hand)', color: 'var(--ink)' } }, t('suggest')),
      ...SUGGEST[kind].map(byId).filter(Boolean).map((x) => h('a', { href: `#/t/${x.id}`, class: 'pill' }, toolName(x))),
    );
  };
  fileIn.addEventListener('change', () => take(fileIn.files));
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); take(e.dataTransfer.files); });
  const onPaste = (e) => {
    if (!drop.isConnected) return window.removeEventListener('paste', onPaste);
    if (e.target.closest?.('input, textarea')) return;
    const files = [...(e.clipboardData?.items || [])].filter((i) => i.kind === 'file').map((i) => i.getAsFile()).filter(Boolean);
    if (files.length) take(files);
  };
  window.addEventListener('paste', onPaste);

  const cover = h('section', { class: 'cover' },
    h('div', { class: 'label' },
      h('h1', {}, t('label')),
      h('div', { class: 'label-row' }, h('span', {}, t('name')), h('em', { class: 'big' }, 'Lemonkit')),
      h('div', { class: 'label-row' }, h('span', {}, t('subject')), h('em', {}, t('subjectV', N))),
      h('div', { class: 'label-row' }, h('span', {}, t('class_')), h('em', {}, t('classV'))),
      h('div', { class: 'label-row' }, h('span', {}, t('school')), h('em', {}, t('schoolV'))),
      h('div', { class: 'stamp-line' }, t('pills').map((p) => h('span', { class: 'pill' }, p))),
    ),
    h('div', { class: 'dropbox' }, h('h2', {}, t('dropTitle')), drop, suggestBox),
  );

  const results = h('div');
  const overview = h('div', {}, h('h3', { class: 'shelf-h' }, t('folders')), folderOverview());
  const draw = () => {
    const q = query.trim().toLowerCase();
    overview.hidden = !!q;
    if (!q) { results.replaceChildren(); return; }
    const hits = ALL.filter((x) => match(x, q));
    results.replaceChildren(h('p', { class: 'progress-text' }, t('results', hits.length)), hits.length ? fileGrid(hits, { showCat: true }) : h('p', { class: 'empty' }, t('none')));
  };
  const search = searchBox(draw);
  draw();
  const index = h('section', { class: 'page', 'aria-labelledby': 'idx' },
    h('div', { class: 'page-head' }, h('h2', { id: 'idx' }, t('index')),
      h('div', { class: 'datebox' }, h('div', {}, `${t('date')}:`, h('i', {}, today())), h('div', {}, `${t('pageNo')}:`, h('i', {}, '1')))),
    h('div', { class: 'index-tools' }, h('label', { class: 'search' }, h('span', {}, t('find')), search)),
    results,
    overview,
  );
  return folder('home', cover, aiSpotlight(), index);
}

function catPage(k) {
  const c = catOf(k);
  if (!c) { location.hash = '#/'; return []; }
  document.title = `${catName(k)} — Lemonkit`;
  const base = inCat(k);
  const secs = sections(k, base);
  const body = h('div');
  const jump = secs.length > 1 ? h('div', { class: 'sec-jump' }, h('span', {}, t('jump')),
    secs.map((sct) => h('a', { href: `#/c/${k}`, onclick: (e) => { e.preventDefault(); document.getElementById(`sec-${slug(sct.label)}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, `${sct.label} (${sct.tools.length})`))) : null;
  const draw = () => {
    const q = query.trim().toLowerCase();
    if (q) {
      const hits = base.filter((x) => match(x, q));
      if (jump) jump.hidden = true;
      body.replaceChildren(h('p', { class: 'progress-text' }, t('results', hits.length)), hits.length ? fileGrid(hits) : h('p', { class: 'empty' }, t('none')));
      return;
    }
    if (jump) jump.hidden = false;
    body.replaceChildren(...secs.map((sct) => h('section', { class: 'fsec', id: `sec-${slug(sct.label)}` },
      h('h3', { class: 'fsec-h' }, sct.label, h('span', {}, sct.tools.length)), fileGrid(sct.tools))));
  };
  const search = h('input', { type: 'search', placeholder: t('searchIn'), value: query, 'aria-label': t('find'), oninput: () => { query = search.value; draw(); } });
  draw();
  return folder(k,
    h('div', { class: 'folder-head' },
      h('div', {}, h('h2', {}, catName(k)), h('p', {}, catNote(k))),
      h('div', { class: 'folder-count' }, h('b', {}, base.length), h('span', {}, t('tools')))),
    h('div', { class: 'index-tools' }, h('label', { class: 'search' }, h('span', {}, t('find')), search)),
    jump,
    body);
}

function toolPage(id) {
  const tool = byId(id);
  if (!tool) { location.hash = '#/'; return []; }
  const c = catOf(tool.cat);
  const root = h('div', { class: 'tool-body' }, h('div', { class: 'progress-text' }, t('opening')));
  const page = h('section', { class: 'page' },
    h('div', { class: 'page-head' }, h('h2', {}, toolName(tool)),
      h('div', { class: 'datebox' }, h('div', {}, `${t('date')}:`, h('i', {}, today())), h('div', {}, `${t('pageNo')}:`, h('i', {}, pageNo(tool))))),
    h('p', { class: 'tool-desc' }, toolDesc(tool)),
    root,
  );
  document.title = `${toolName(tool)} — Lemonkit`;
  let files = pendingFiles; pendingFiles = null;
  if (files && tool.old) { files = tool.accept ? files.filter((f) => tool.accept.includes(fileKind(f))) : null; }
  const fail = (e) => { console.error(e); root.replaceChildren(h('div', { class: 'note' }, t('loadErr'))); };
  if (tool.old) {
    tool.load().then((mod) => { root.replaceChildren(); mod.render(root, { lang, files: files?.length ? files : null, tool }); }).catch(fail);
  } else {
    Promise.all([MODULE[tool.cat](), import('./engine/engines.js')]).then(([mod, eng]) => {
      const def = mod.tools[id];
      if (!def) throw new Error(`missing tool ${id}`);
      root.replaceChildren();
      const run = eng.ENGINES[def.kind];
      if (!run) throw new Error(`unknown engine ${def.kind}`);
      run(root, { ...def, id }, { lang, files: files?.length ? files : null, tool });
    }).catch(fail);
  }
  const sec = sections(tool.cat, inCat(tool.cat)).find((x) => x.tools.includes(tool));
  return folder(tool.cat,
    h('nav', { class: 'crumbs' },
      h('a', { class: 'back', href: `#/c/${tool.cat}` }, `← ${catName(c.k)}`),
      sec && sec.label !== 'More' ? h('span', { class: 'crumb-sec' }, sec.label) : null),
    page);
}

let lastFolder = null;
function route() {
  const app = document.getElementById('app');
  const cur = (location.hash.match(/^#\/c\/([\w-]+)/) || [])[1] || (location.hash.startsWith('#/t/') ? 'tool' : 'home');
  if (cur !== lastFolder && cur !== 'tool') query = '';
  if (cur !== 'tool') lastFolder = cur;
  const m = location.hash.match(/^#\/(t|c)\/([\w-]+)/);
  if (m && m[1] === 't') app.replaceChildren(...toolPage(m[2]));
  else if (m && m[1] === 'c') app.replaceChildren(...catPage(m[2]));
  else { document.title = `Lemonkit — ${N} free tools in your browser`; app.replaceChildren(...home()); }
  if (!(m && m[1] === 'c' && query)) window.scrollTo(0, 0);
  app.focus({ preventScroll: true });
}

applyLangAttrs(lang);
renderTop();
renderFooter();
route();
window.addEventListener('hashchange', route);
window.addEventListener('keydown', (e) => { if (e.key === '/' && !e.target.closest?.('input, textarea, select, [contenteditable]')) { const s = document.querySelector('input[type=search]'); if (s) { e.preventDefault(); s.focus(); } } });

if ('serviceWorker' in navigator && location.protocol !== 'file:' && !import.meta.env.DEV) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
