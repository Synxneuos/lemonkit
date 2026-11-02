import './styles.css';
import { h, store, matchesAccept } from './lib/ui.js';
import { ALL, CATS, byId, inCat, MODULE } from './catalog.js';

const N = ALL.length;
const T = {
  en: {
    tagline: 'fresh, zesty tools — right in your browser',
    zero: 'uploads', label: 'Name label', name: 'Name', subject: 'Subject', class_: 'Class', school: 'School',
    subjectV: `${N} tools in one kit`, classV: 'Students · Creators · Developers · Shops', schoolV: 'Your own browser — files never leave your device',
    pills: ['No sign-up', 'No watermark', 'No limits', 'Works offline', 'Hindi + English'],
    dropTitle: 'Got a file? Drop it here', dropBig: 'Drop / paste a photo, PDF, audio, video or any file', dropHint: 'Lemonkit will suggest what you can do with it',
    shelf: 'SUBJECTS', index: 'INDEX', find: 'Topic dhoondho:', findPh: `Search ${N} tools — e.g. compress pdf, ringtone, invoice, json…`, all: 'All',
    sno: 'S.No.', topic: 'Topic', subj: 'Subject', page: 'Page No.', rem: 'Remarks', none: 'Nothing found. Try another word.',
    date: 'Date', pageNo: 'Page No.', back: 'Index', suggest: 'Try these:', more: (n) => `Show all ${n}`, tools: 'tools',
    bc1: 'Lemonkit — 569 fresh, zesty tools in your browser', bc2: 'Every tool runs inside your browser. Photos, PDFs, audio, video and notes are processed on your own phone or laptop and are never uploaded. No account, no tracking cookies.',
    bc3: 'Exam rules change every year — always match the final size with the official notification before you submit.',
  },
  hi: {
    tagline: 'ताज़ा टूल्स, सीधे आपके ब्राउज़र में',
    zero: 'अपलोड', label: 'नाम लेबल', name: 'नाम', subject: 'विषय', class_: 'कक्षा', school: 'स्कूल',
    subjectV: `एक किट में ${N} टूल`, classV: 'स्टूडेंट · क्रिएटर · डेवलपर · दुकानदार', schoolV: 'आपका अपना ब्राउज़र — फ़ाइलें कहीं नहीं जातीं',
    pills: ['साइन-अप नहीं', 'वॉटरमार्क नहीं', 'कोई लिमिट नहीं', 'ऑफ़लाइन भी', 'हिंदी + English'],
    dropTitle: 'कोई फ़ाइल है? यहाँ डालो', dropBig: 'फ़ोटो, PDF, ऑडियो, वीडियो या कोई भी फ़ाइल यहाँ डालें/पेस्ट करें', dropHint: 'लेमनकिट बताएगा इससे क्या-क्या कर सकते हैं',
    shelf: 'विषय', index: 'अनुक्रमणिका', find: 'टॉपिक ढूँढो:', findPh: `${N} टूल में खोजें — जैसे pdf छोटा, ringtone, invoice…`, all: 'सभी',
    sno: 'क्र.', topic: 'टॉपिक', subj: 'विषय', page: 'पेज', rem: 'रिमार्क', none: 'कुछ नहीं मिला। दूसरा शब्द आज़माएँ।',
    date: 'दिनांक', pageNo: 'पेज नं.', back: 'इंडेक्स', suggest: 'ये आज़माएँ:', more: (n) => `सभी ${n} दिखाएँ`, tools: 'टूल',
    bc1: 'लेमनकिट — ताज़ा टूल्स, सीधे आपके ब्राउज़र में', bc2: 'हर टूल आपके ब्राउज़र के अंदर चलता है। फ़ोटो, PDF, ऑडियो, वीडियो और नोट्स आपके अपने फ़ोन/लैपटॉप पर ही प्रोसेस होते हैं, कहीं अपलोड नहीं होते। न अकाउंट, न ट्रैकिंग।',
    bc3: 'एग्ज़ाम के नियम हर साल बदलते हैं — सबमिट करने से पहले ऑफ़िशियल नोटिफ़िकेशन से साइज़ ज़रूर मिलाएँ।',
  },
};

let lang = store.get('lang', (navigator.language || '').startsWith('hi') ? 'hi' : 'en');
let query = '';
let pendingFiles = null;

const t = (k) => T[lang][k];
const toolName = (tool) => (tool[lang] || tool.en)[0];
const toolDesc = (tool) => (tool[lang] || tool.en)[1];
const catOf = (k) => CATS.find((c) => c.k === k);
const today = () => new Date().toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
const pageNo = (tool) => String(ALL.indexOf(tool) * 2 + 3);

function renderTop() {
  const langBtn = (code, label) => h('button', { type: 'button', 'aria-pressed': String(lang === code), onclick: () => { lang = code; store.set('lang', code); document.documentElement.lang = code; route(); renderTop(); renderFooter(); } }, label);
  document.getElementById('topbar').replaceChildren(h('div', { class: 'topbar-in' },
    h('a', { class: 'brand', href: '#/' }, h('img', { src: './icon.svg', alt: '' }), h('span', {}, h('b', {}, 'lemonkit'), h('small', {}, t('tagline')))),
    h('span', { class: 'spacer' }),
    h('span', { class: 'chip-zero', title: 'Nothing you open here is uploaded' }, h('b', {}, '0'), ` ${t('zero')}`),
    h('div', { class: 'lang', role: 'group', 'aria-label': 'Language' }, langBtn('en', 'EN'), langBtn('hi', 'हिं')),
  ));
}

function renderFooter() {
  const rows = [];
  for (let i = 1; i <= 10; i++) rows.push(h('span', {}, `2 × ${i} = ${2 * i}`), h('span', {}, `5 × ${i} = ${5 * i}`), h('span', {}, `9 × ${i} = ${9 * i}`));
  document.getElementById('backcover').replaceChildren(h('div', { class: 'backcover-in' },
    h('div', {}, h('h3', {}, t('bc1')), h('p', {}, t('bc2')), h('p', {}, t('bc3'))),
    h('div', { class: 'tables', 'aria-hidden': 'true' }, rows),
  ));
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

function shelf(active) {
  return h('div', { class: 'shelf', role: 'list' },
    CATS.map((c) => h('a', { role: 'listitem', class: 'spine', href: `#/c/${c.k}`, style: { '--tabc': c.color }, 'aria-current': active === c.k ? 'page' : null },
      h('b', {}, c[lang]), h('span', { class: 'cnt' }, `${inCat(c.k).length} ${t('tools')}`), h('small', {}, c.note))));
}

function indexTable(list, { showCat = true } = {}) {
  const tbody = h('tbody');
  let limit = 80;
  const more = h('div', { class: 'row-btns', style: { justifyContent: 'center' } });
  const draw = () => {
    const rows = list.slice(0, limit);
    tbody.replaceChildren(...(rows.length ? rows.map((x) => {
      const n = ALL.indexOf(x) + 1;
      const c = catOf(x.cat);
      return h('tr', { class: 'row', onclick: (e) => { if (e.target.tagName !== 'A') location.hash = `#/t/${x.id}`; } },
        h('td', { class: 'sno' }, `${n}.`),
        h('td', { class: 'topic' }, h('a', { href: `#/t/${x.id}` }, toolName(x)), h('p', {}, toolDesc(x))),
        showCat ? h('td', { class: 'subj' }, h('span', { style: { '--tabc': c.color } }, c[lang])) : null,
        h('td', { class: 'pg' }, pageNo(x)),
        h('td', { class: 'rem' }, x.remark ? h('span', { class: `remark-chip ${x.remark === 'AI' ? 'ai' : ''}` }, x.remark) : ''),
      );
    }) : [h('tr', {}, h('td', { colspan: 5, class: 'empty' }, t('none')))]));
    more.replaceChildren(...(list.length > limit ? [h('button', { type: 'button', class: 'btn', onclick: () => { limit = list.length; draw(); } }, t('more')(list.length))] : []));
  };
  draw();
  return [h('table', { class: 'index' },
    h('thead', {}, h('tr', {}, h('th', {}, t('sno')), h('th', {}, t('topic')), showCat ? h('th', {}, t('subj')) : null, h('th', {}, t('page')), h('th', {}, t('rem')))),
    tbody), more];
}

function searchBox(onChange) {
  const s = h('input', { type: 'search', placeholder: t('findPh'), value: query, 'aria-label': t('find'), oninput: () => { query = s.value; onChange(); } });
  return s;
}
const match = (x, q) => !q || q.split(/\s+/).every((w) => `${x.en.join(' ')} ${x.hi ? x.hi.join(' ') : ''} ${x.id} ${x.cats.map((k) => catOf(k).en).join(' ')}`.toLowerCase().includes(w));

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
      h('div', { class: 'label-row' }, h('span', {}, t('name')), h('em', { class: 'big' }, lang === 'hi' ? 'लेमनकिट' : 'Lemonkit')),
      h('div', { class: 'label-row' }, h('span', {}, t('subject')), h('em', {}, t('subjectV'))),
      h('div', { class: 'label-row' }, h('span', {}, t('class_')), h('em', {}, t('classV'))),
      h('div', { class: 'label-row' }, h('span', {}, t('school')), h('em', {}, t('schoolV'))),
      h('div', { class: 'stamp-line' }, t('pills').map((p) => h('span', { class: 'pill' }, p))),
    ),
    h('div', { class: 'dropbox' }, h('h2', {}, t('dropTitle')), drop, suggestBox),
  );

  const results = h('div');
  const shelfWrap = h('div');
  const draw = () => {
    const q = query.trim().toLowerCase();
    shelfWrap.hidden = !!q;
    results.replaceChildren(...indexTable(q ? ALL.filter((x) => match(x, q)) : inCat('student')));
  };
  const search = searchBox(draw);
  draw();
  const index = h('section', { class: 'page', 'aria-labelledby': 'idx' },
    h('div', { class: 'page-head' }, h('h2', { id: 'idx' }, t('index')),
      h('div', { class: 'datebox' }, h('div', {}, `${t('date')}:`, h('i', {}, today())), h('div', {}, `${t('pageNo')}:`, h('i', {}, '1')))),
    h('div', { class: 'index-tools' }, h('label', { class: 'search' }, h('span', {}, t('find')), search)),
    shelfWrap,
    results,
  );
  shelfWrap.append(h('h3', { class: 'shelf-h' }, t('shelf')), shelf(null), h('h3', { class: 'shelf-h' }, `${catOf('student')[lang]} — ${inCat('student').length} ${t('tools')}`));
  return [cover, index];
}

function catPage(k) {
  const c = catOf(k);
  if (!c) { location.hash = '#/'; return []; }
  document.title = `${c.en} tools — Lemonkit`;
  const results = h('div');
  const base = inCat(k);
  const draw = () => { const q = query.trim().toLowerCase(); results.replaceChildren(...indexTable(base.filter((x) => match(x, q)), { showCat: false })); };
  const search = searchBox(draw);
  draw();
  return [h('nav', { class: 'crumbs' }, h('a', { class: 'back', href: '#/' }, `← ${t('back')}`)),
    h('section', { class: 'page' },
      h('div', { class: 'page-head' }, h('h2', {}, `${c[lang]} — ${base.length} ${t('tools')}`),
        h('div', { class: 'datebox' }, h('div', {}, `${t('date')}:`, h('i', {}, today())))),
      h('p', { class: 'tool-desc' }, c.note),
      shelf(k),
      h('div', { class: 'index-tools' }, h('label', { class: 'search' }, h('span', {}, t('find')), search)),
      results)];
}

function toolPage(id) {
  const tool = byId(id);
  if (!tool) { location.hash = '#/'; return []; }
  const c = catOf(tool.cat);
  const root = h('div', { class: 'tool-body' }, h('div', { class: 'progress-text' }, 'Opening…'));
  const page = h('section', { class: 'page' },
    h('div', { class: 'page-head' }, h('h2', {}, toolName(tool)),
      h('div', { class: 'datebox' }, h('div', {}, `${t('date')}:`, h('i', {}, today())), h('div', {}, `${t('pageNo')}:`, h('i', {}, pageNo(tool))))),
    h('p', { class: 'tool-desc' }, toolDesc(tool)),
    root,
  );
  document.title = `${tool.en[0]} — Lemonkit`;
  let files = pendingFiles; pendingFiles = null;
  if (files && tool.old) { files = tool.accept ? files.filter((f) => tool.accept.includes(fileKind(f))) : null; }
  const fail = (e) => { console.error(e); root.replaceChildren(h('div', { class: 'note' }, 'This tool could not load. Check your connection once and reload — after that it works offline.')); };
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
  return [h('nav', { class: 'crumbs' }, h('a', { class: 'back', href: '#/' }, `← ${t('back')}`), h('a', { class: 'back', href: `#/c/${tool.cat}`, style: { '--tabc': c.color } }, c[lang])), page];
}

function route() {
  const app = document.getElementById('app');
  const m = location.hash.match(/^#\/(t|c)\/([\w-]+)/);
  if (m && m[1] === 't') app.replaceChildren(...toolPage(m[2]));
  else if (m && m[1] === 'c') app.replaceChildren(...catPage(m[2]));
  else { document.title = `Lemonkit — ${N} free tools in your browser`; app.replaceChildren(...home()); }
  if (!(m && m[1] === 'c' && query)) window.scrollTo(0, 0);
  app.focus({ preventScroll: true });
}

document.documentElement.lang = lang;
renderTop();
renderFooter();
route();
window.addEventListener('hashchange', route);
window.addEventListener('keydown', (e) => { if (e.key === '/' && !e.target.closest?.('input, textarea, select, [contenteditable]')) { const s = document.querySelector('input[type=search]'); if (s) { e.preventDefault(); s.focus(); } } });

if ('serviceWorker' in navigator && location.protocol !== 'file:' && !import.meta.env.DEV) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
