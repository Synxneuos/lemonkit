import { h, btn, busy, remark, download, select, field, input, store, dropzone, safeName } from '../lib/ui.js';
import { coverCanvas } from '../lib/cover.js';
import { canvasesToPdf } from '../lib/pdfwrite.js';
import { canvasToBlob, drawTo, loadBitmap } from '../lib/img.js';
import { todayIso, fmtDate } from '../lib/strip.js';

export function render(root) {
  const st = store.get('student', {});
  const cv = store.get('cover', {});
  const f = {
    institute: input({ value: cv.institute || '', placeholder: 'e.g. Delhi Public School / ABC Institute of Technology' }),
    dept: input({ value: cv.dept || '', placeholder: 'Department (optional)' }),
    title: input({ value: cv.title || 'Assignment', placeholder: 'Assignment / Project Report / Practical File' }),
    topic: input({ value: cv.topic || '', placeholder: 'Topic' }),
    subject: input({ value: st.subject || cv.subject || '', placeholder: 'Subject' }),
    code: input({ value: cv.code || '', placeholder: 'Subject code (optional)' }),
    session: input({ value: cv.session || '', placeholder: 'e.g. 2026–27' }),
    name: input({ value: st.name || cv.name || '', placeholder: 'Your name' }),
    roll: input({ value: st.roll || cv.roll || '', placeholder: 'Roll No.' }),
    klass: input({ value: cv.klass || '', placeholder: 'Class / Semester / Section' }),
    enroll: input({ value: cv.enroll || '', placeholder: 'Enrolment No. (optional)' }),
    teacher: input({ value: cv.teacher || '', placeholder: 'Teacher name' }),
    designation: input({ value: cv.designation || '', placeholder: 'e.g. Asst. Professor' }),
    teacherDept: input({ value: cv.teacherDept || '', placeholder: 'Teacher department (optional)' }),
    date: h('input', { type: 'date', value: todayIso() }),
  };
  const style = select([{ value: 'classic', label: 'Classic double border' }, { value: 'band', label: 'Colour band' }, { value: 'minimal', label: 'Minimal side line' }]);
  const accent = select([{ value: '#1f3c8f', label: 'Ink blue' }, { value: '#7a1f2b', label: 'Maroon' }, { value: '#1e5e3a', label: 'Green' }, { value: '#222222', label: 'Black' }]);
  style.value = cv.style || 'classic';
  accent.value = cv.accent || '#1f3c8f';
  let logo = null;
  const preview = h('div', { class: 'preview-wrap' });
  const out = h('div');
  const opts = () => {
    const o = Object.fromEntries(Object.entries(f).map(([k, el]) => [k, el.value]));
    store.set('cover', { ...o, style: style.value, accent: accent.value });
    return { ...o, date: fmtDate(f.date.value), style: style.value, accent: accent.value, logo };
  };
  let timer;
  const refresh = () => { clearTimeout(timer); timer = setTimeout(async () => { const c = await coverCanvas({ ...opts(), dpi: 60 }); preview.replaceChildren(c); }, 150); };
  [...Object.values(f), style, accent].forEach((el) => el.addEventListener('input', refresh));
  refresh();
  const pdfBtn = btn('Download PDF', null, 'primary');
  pdfBtn.onclick = () => busy(pdfBtn, async () => {
    const c = await coverCanvas({ ...opts(), dpi: 200 });
    const blob = await canvasesToPdf([c], { size: 'A4', margin: 0, quality: 0.92 });
    const fn = `Front_Page_${safeName(f.subject.value || f.title.value) || 'Assignment'}.pdf`;
    download(blob, fn);
    remark(out, 'good', 'Very Good ✓', `Saved ${fn}. Tip: merge it with your assignment using "Merge PDFs".`);
  }, out);
  const pngBtn = btn('Download PNG', null);
  pngBtn.onclick = () => busy(pngBtn, async () => {
    const c = await coverCanvas({ ...opts(), dpi: 200 });
    download(await canvasToBlob(c, 'image/png'), 'Front_Page.png');
  }, out);
  const logoBox = dropzone({ accept: 'image/*', title: 'College / school logo (optional)', onFiles: async ([file]) => {
    const b = await loadBitmap(file); const s = Math.min(1, 600 / b.width); logo = drawTo(b, b.width * s, b.height * s, { bg: null }); refresh();
  } });
  root.append(
    h('div', { class: 'grid' }, ...Object.entries({ institute: 'School / College', dept: 'Department', title: 'Heading', topic: 'Topic', subject: 'Subject', code: 'Subject code', session: 'Session' }).map(([k, l]) => field(l, f[k]))),
    h('div', { class: 'subhead' }, 'Submitted by'),
    h('div', { class: 'grid' }, field('Name', f.name), field('Roll No.', f.roll), field('Class / Sem', f.klass), field('Enrolment No.', f.enroll)),
    h('div', { class: 'subhead' }, 'Submitted to'),
    h('div', { class: 'grid' }, field('Teacher', f.teacher), field('Designation', f.designation), field('Department', f.teacherDept), field('Date', f.date)),
    h('div', { class: 'grid' }, field('Design', style), field('Colour', accent)), logoBox,
    h('div', { class: 'row-btns' }, pdfBtn, pngBtn), out, preview);
}
