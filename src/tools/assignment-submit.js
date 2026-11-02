import { h, field, input, select, btn, busy, remark, progress, download, fmtBytes, store, safeName, checkbox } from '../lib/ui.js';
import { imageList } from '../lib/imagelist.js';
import { scanClean, rotateCanvas, drawTo, dims } from '../lib/img.js';
import { composeA4, ensureFonts } from '../lib/compose.js';
import { canvasesToPdf } from '../lib/pdfwrite.js';
import { coverCanvas } from '../lib/cover.js';

const PATTERNS = [
  { value: '{roll}_{name}_{subject}', label: 'RollNo_Name_Subject.pdf' },
  { value: '{name}_{roll}_{subject}', label: 'Name_RollNo_Subject.pdf' },
  { value: '{subject}_{title}_{roll}', label: 'Subject_Assignment_RollNo.pdf' },
  { value: '{roll}_{title}', label: 'RollNo_Assignment.pdf' },
  { value: '{name}_{title}', label: 'Name_Assignment.pdf' },
];
const LIMITS = [
  { value: '512', label: 'Under 500 KB' }, { value: '1024', label: 'Under 1 MB' }, { value: '2048', label: 'Under 2 MB', selected: true },
  { value: '5120', label: 'Under 5 MB' }, { value: '10240', label: 'Under 10 MB' }, { value: '0', label: 'No limit (best quality)' },
];

export function render(root, ctx) {
  const saved = store.get('student', {});
  const name = input({ placeholder: 'Your full name', value: saved.name || '' });
  const roll = input({ placeholder: 'e.g. 22CS041', value: saved.roll || '' });
  const subject = input({ placeholder: 'e.g. Physics', value: saved.subject || '' });
  const title = input({ placeholder: 'e.g. Assignment 3', value: saved.title || '' });
  const pattern = select(PATTERNS);
  pattern.value = saved.pattern || PATTERNS[0].value;
  const look = select([
    { value: 'color', label: 'Clean scan (colour ink kept)' }, { value: 'gray', label: 'Clean scan (grey)' },
    { value: 'bw', label: 'Black & white (smallest file)' }, { value: 'none', label: 'Original photo' }]);
  const limit = select(LIMITS);
  const header = checkbox('Print name · roll no. · subject at the top of every page', true);
  const pnum = checkbox('Page numbers at the bottom (Page 1 of N)', true);
  const cover = checkbox('Add a simple front page', false);

  const list = imageList({ title: 'Drop your assignment photos', hint: 'Take photos from straight above, in good light. Pages go in this order.' });
  if (ctx.files) list.add(ctx.files);

  const fname = h('div', { class: 'progress-text' });
  const fileName = () => {
    const v = { name: safeName(name.value) || 'Name', roll: safeName(roll.value) || 'Roll', subject: safeName(subject.value) || 'Subject', title: safeName(title.value) || 'Assignment' };
    return `${pattern.value.replace(/\{(\w+)\}/g, (_, k) => v[k])}.pdf`;
  };
  const updateName = () => { fname.textContent = `File will be saved as: ${fileName()}`; store.set('student', { name: name.value, roll: roll.value, subject: subject.value, title: title.value, pattern: pattern.value }); };
  [name, roll, subject, title, pattern].forEach((el) => el.addEventListener('input', updateName));
  updateName();

  const prog = progress();
  const out = h('div');
  const go = btn('Make my PDF', null, 'primary');
  go.onclick = () => busy(go, async () => {
    if (!list.items.length) throw new Error('Add at least one photo of your assignment first.');
    await ensureFonts();
    const n = list.items.length;
    const headTxt = header.input.checked ? [name.value, roll.value && `Roll No. ${roll.value}`, subject.value, title.value].filter(Boolean).join('  ·  ') : '';
    const cleaned = [];
    for (let i = 0; i < n; i++) {
      prog.set(i / n * 0.5, `Cleaning page ${i + 1} of ${n}…`);
      const it = list.items[i];
      let c = it.rotate ? rotateCanvas(it.bmp, it.rotate) : it.bmp;
      c = look.value === 'none' ? (() => { const { w, h: ht } = dims(c); const s = Math.min(1, 2200 / Math.max(w, ht)); return drawTo(c, w * s, ht * s); })() : scanClean(c, look.value);
      cleaned.push(c);
      await new Promise((r) => setTimeout(r));
    }
    const total = n + (cover.input.checked ? 1 : 0);
    const target = +limit.value * 1024;
    const ladder = target ? [[150, 0.82], [130, 0.72], [110, 0.62], [96, 0.55], [84, 0.48], [72, 0.42], [64, 0.36]] : [[170, 0.9]];
    let result = null;
    for (let s = 0; s < ladder.length; s++) {
      const [dpi, q] = ladder[s];
      prog.set(0.5 + (s / ladder.length) * 0.5, `Building PDF (try ${s + 1})…`);
      const pages = [];
      if (cover.input.checked) pages.push(await coverCanvas({ dpi, title: title.value || 'ASSIGNMENT', subject: subject.value, name: name.value, roll: roll.value }));
      cleaned.forEach((c, i) => {
        const pageNo = i + 1 + (cover.input.checked ? 1 : 0);
        pages.push(composeA4(c, { dpi, header: headTxt, footer: pnum.input.checked ? `Page ${pageNo} of ${total}` : '' }));
      });
      const blob = await canvasesToPdf(pages, { size: 'A4', margin: 0, quality: q, title: `${title.value} ${name.value}`.trim() });
      result = blob;
      if (!target || blob.size <= target) break;
    }
    prog.hide();
    const fits = !target || result.size <= target;
    const name_ = fileName();
    remark(out, fits ? 'good' : 'bad', fits ? 'Very Good ✓' : 'Too big',
      fits ? `${total} page(s), ${fmtBytes(result.size)}${target ? ` (limit ${fmtBytes(target)})` : ''}.` : `Smallest we could make is ${fmtBytes(result.size)}. Pick "Black & white", remove extra pages, or choose a bigger limit.`,
      btn(`Download ${name_}`, () => download(result, name_), 'primary'));
    download(result, name_);
  }, out);

  root.append(
    h('div', { class: 'subhead' }, '1. Your details'),
    h('div', { class: 'grid' }, field('Name', name), field('Roll No.', roll), field('Subject', subject), field('Assignment title', title), field('File name format', pattern)),
    fname,
    h('div', { class: 'subhead' }, '2. Photos of your pages'),
    list.el,
    h('div', { class: 'subhead' }, '3. Look & size'),
    h('div', { class: 'grid two' }, field('Scan look', look), field('Portal size limit', limit)),
    h('div', { class: 'tool-body', style: { gap: '6px' } }, header, pnum, cover),
    h('div', { class: 'row-btns' }, go), prog.el, out,
    h('p', { class: 'note blue' }, 'Your photos are processed on this device only — nothing is uploaded.'),
  );
}
