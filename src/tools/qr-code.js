import { h, btn, field, input, select, seg, download, store } from '../lib/ui.js';

export function render(root) {
  let mode = 'link';
  const text = input({ placeholder: 'https://github.com/you/project' });
  const upi = input({ placeholder: 'yourname@okaxis' }), payee = input({ placeholder: 'Name' }), amt = input({ placeholder: 'optional', inputmode: 'decimal' }), note = input({ placeholder: 'e.g. Fest entry' });
  const fg = h('input', { type: 'color', value: '#1f3c8f' }), bg = h('input', { type: 'color', value: '#ffffff' });
  const ec = select([{ value: 'M', label: 'Normal' }, { value: 'Q', label: 'Strong' }, { value: 'H', label: 'Strongest (for printing)' }]);
  const size = select([{ value: '512', label: '512 px' }, { value: '1024', label: '1024 px', selected: true }, { value: '2048', label: '2048 px (posters)' }]);
  const form = h('div');
  const canvas = h('canvas', { width: 300, height: 300, style: { width: '260px', height: '260px', background: '#fff' } });
  const msg = h('div', { class: 'progress-text' });
  const payload = () => {
    if (mode === 'link') return text.value.trim();
    if (!upi.value.trim()) return '';
    const p = new URLSearchParams({ pa: upi.value.trim(), pn: payee.value.trim() || upi.value.trim(), cu: 'INR' });
    if (+amt.value > 0) p.set('am', (+amt.value).toFixed(2));
    if (note.value.trim()) p.set('tn', note.value.trim());
    return `upi://pay?${p.toString()}`;
  };
  let QR = null;
  const opts = (w) => ({ errorCorrectionLevel: ec.value, margin: 2, width: w, color: { dark: fg.value, light: bg.value } });
  const draw = async () => {
    QR = QR || (await import('qrcode')).default;
    const data = payload();
    store.set('qrLast', text.value);
    if (!data) { canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height); msg.textContent = mode === 'link' ? 'Type a link or any text.' : 'Enter a UPI ID.'; return; }
    try { await QR.toCanvas(canvas, data, opts(300)); canvas.style.width = '260px'; canvas.style.height = '260px'; msg.textContent = mode === 'upi' ? 'Scan with any UPI app to test before printing.' : `${data.length} characters encoded.`; }
    catch (e) { msg.textContent = `Too long for a QR code: ${e.message}`; }
  };
  const drawForm = () => {
    form.replaceChildren(mode === 'link' ? field('Link or text', text) : h('div', { class: 'grid' }, field('UPI ID', upi), field('Name', payee), field('Amount ₹', amt), field('Note', note)));
    draw();
  };
  text.value = store.get('qrLast', '');
  [text, upi, payee, amt, note, fg, bg, ec].forEach((e) => e.addEventListener('input', draw));
  const tabs = seg([{ value: 'link', label: 'Link / text' }, { value: 'upi', label: 'UPI payment' }], mode, (v) => { mode = v; drawForm(); });
  const png = btn('Download PNG', async () => {
    const data = payload(); if (!data) return;
    const url = await QR.toDataURL(data, opts(+size.value));
    download(await (await fetch(url)).blob(), 'qr-code.png');
  }, 'primary');
  const svg = btn('Download SVG', async () => {
    const data = payload(); if (!data) return;
    download(new Blob([await QR.toString(data, { ...opts(+size.value), type: 'svg' })], { type: 'image/svg+xml' }), 'qr-code.svg');
  });
  drawForm();
  root.append(tabs, form, h('div', { class: 'grid' }, field('Colour', fg), field('Background', bg), field('Error correction', ec), field('Download size', size)),
    h('div', { class: 'preview-wrap' }, canvas), msg, h('div', { class: 'row-btns' }, png, svg));
}
