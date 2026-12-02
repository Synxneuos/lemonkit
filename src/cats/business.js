import { h, btn, download, store, remark } from '../lib/ui.js';
import { renderResult } from '../engine/engines.js';
import { form } from '../engine/form.js';
import { makeCanvas, canvasToBlob, drawTo } from '../lib/img.js';
import { canvasesToPdf } from '../lib/pdfwrite.js';
import { ensureFonts } from '../lib/compose.js';
import { fmtNum } from '../engine/util.js';
import { words } from './utilities.js';

const CALC = (fields, calc, extra = {}) => ({ kind: 'calc', fields, calc, ...extra });
const m2 = (v, c = '₹') => `${c}${(+(v || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const today = () => new Date().toISOString().slice(0, 10);
const plus = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
const dmy = (s) => (s ? new Date(`${s}T12:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '');

/* --------- document types --------- */
const DOCS = {
  invoice: { title: 'TAX INVOICE', no: 'INV-0001', cols: 'price', due: true, pay: true, words: true },
  'proforma-invoice': { title: 'PROFORMA INVOICE', no: 'PI-0001', cols: 'price', due: true, pay: true, note: 'This is not a tax invoice. Final invoice will be issued on delivery.' },
  receipt: { title: 'PAYMENT RECEIPT', no: 'RCPT-0001', cols: 'price', paid: true, words: true },
  quote: { title: 'QUOTATION', no: 'QT-0001', cols: 'price', valid: true },
  bill: { title: 'BILL', no: 'B-0001', cols: 'price', simple: true },
  'purchase-order': { title: 'PURCHASE ORDER', no: 'PO-0001', cols: 'price', due: true, fromLabel: 'Buyer', toLabel: 'Vendor' },
  'credit-note': { title: 'CREDIT NOTE', no: 'CN-0001', cols: 'price', ref: true },
  'packing-slip': { title: 'PACKING SLIP', no: 'PS-0001', cols: 'qty', toLabel: 'Ship to' },
  'expense-report': { title: 'EXPENSE REPORT', no: 'EXP-2026-12', cols: 'expense', fromLabel: 'Employee', toLabel: 'Submitted to' },
  'timesheet-invoice': { title: 'INVOICE (TIMESHEET)', no: 'TS-0001', cols: 'hours', due: true, pay: true },
};
const SAMPLE_ITEMS = { price: 'Website design | 1 | 15000 | 18\nLogo pack | 1 | 4000 | 18\nHosting (12 months) | 12 | 250 | 18', qty: 'Notebooks A4 (pack of 6) | 4\nGeometry box | 10\nWater bottle 1L | 5', expense: '2026-12-01 | Travel | Cab to client office | 640\n2026-12-02 | Meals | Team lunch | 1850\n2026-12-03 | Software | Canva Pro (month) | 499', hours: '2026-12-01 | UI design | 6\n2026-12-02 | Frontend build | 7.5\n2026-12-03 | Testing & fixes | 4' };

function parseItems(s, cols) {
  return s.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((r) => r[0]).map((r) => {
    if (cols === 'price') return { d: r[0], q: +r[1] || 1, rate: +r[2] || 0, tax: +r[3] || 0 };
    if (cols === 'qty') return { d: r[0], q: +r[1] || 1, sku: r[2] || '' };
    if (cols === 'expense') return { date: r[0], cat: r[1] || '', d: r[2] || '', amt: +r[3] || 0 };
    return { date: r[0], d: r[1] || '', hrs: +r[2] || 0 };
  });
}
function totals(items, cols, o) {
  if (cols === 'price') { const sub = items.reduce((a, i) => a + i.q * i.rate, 0); const disc = Math.min(sub, +o.disc || 0); const k = sub ? (sub - disc) / sub : 1; const tax = items.reduce((a, i) => a + i.q * i.rate * k * i.tax / 100, 0); const ship = +o.ship || 0; return { sub, disc, tax, ship, total: sub - disc + tax + ship }; }
  if (cols === 'expense') { const total = items.reduce((a, i) => a + i.amt, 0); const adv = +o.disc || 0; return { sub: total, total: total - adv, adv }; }
  if (cols === 'hours') { const hrs = items.reduce((a, i) => a + i.hrs, 0); const sub = hrs * (+o.rate || 0); const tax = sub * (+o.taxp || 0) / 100; return { hrs, sub, tax, total: sub + tax }; }
  return { qty: items.reduce((a, i) => a + i.q, 0) };
}

/** Draws the document on A4 canvases (browser fonts → multi-script & currency symbols work). */
async function renderDoc(type, o, dpi = 150) {
  await ensureFonts();
  const T = DOCS[type]; const cols = T.cols; const cur = o.cur || '₹';
  const items = parseItems(o.items, cols); const tot = totals(items, cols, o);
  const W = Math.round(8.27 * dpi), H = Math.round(11.69 * dpi), u = dpi / 72; // 1u = 1pt
  const M = 40 * u; const pages = []; let c, x, y;
  const accent = o.accent || '#1f3c8f';
  const font = (sz, wt = 400) => { x.font = `${wt} ${sz * u}px Inter, Arial, sans-serif`; };
  const text = (t, X, Y, { sz = 10, wt = 400, col = '#222', al = 'left', max } = {}) => { font(sz, wt); x.fillStyle = col; x.textAlign = al; x.fillText(String(t ?? ''), X, Y, max); };
  const newPage = () => { c = makeCanvas(W, H); x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic'; pages.push(c); y = M; };
  newPage();
  // header band
  x.fillStyle = accent; x.fillRect(0, 0, W, 6 * u);
  if (o.logo) { const lh = 46 * u, lw = Math.min(140 * u, lh * o.logo.width / o.logo.height); x.drawImage(o.logo, M, y, lw, lh); }
  text(T.title, W - M, y + 22 * u, { sz: 20, wt: 700, col: accent, al: 'right' });
  text(`${T.title.includes('RECEIPT') ? 'Receipt' : 'No.'} # ${o.no}`, W - M, y + 40 * u, { sz: 10, al: 'right', col: '#555' });
  y += 62 * u;
  // from / to
  const block = (label, lines, X) => { text(label.toUpperCase(), X, y, { sz: 8, wt: 700, col: accent }); lines.filter(Boolean).forEach((l, i) => text(l, X, y + (14 + i * 13) * u, { sz: i ? 9.5 : 11, wt: i ? 400 : 700, max: W / 2 - M - 10 * u })); return lines.filter(Boolean).length; };
  const fl = block(T.fromLabel || 'From', [o.fromName, ...o.fromAddr.split('\n'), o.fromTax && `${o.taxLabel || 'GSTIN'}: ${o.fromTax}`, o.fromContact], M);
  const tl = block(T.toLabel || (type === 'receipt' ? 'Received from' : 'Bill to'), [o.toName, ...o.toAddr.split('\n'), o.toTax && `${o.taxLabel || 'GSTIN'}: ${o.toTax}`], W / 2 + 10 * u);
  // meta (right column under title area)
  y += (Math.max(fl, tl) * 13 + 22) * u;
  const meta = [['Date', dmy(o.date)], T.due && ['Due date', dmy(o.due)], T.valid && ['Valid until', dmy(o.due)], T.ref && o.ref && ['Against invoice', o.ref], T.paid && ['Payment mode', o.mode], o.po && ['Ref / PO', o.po]].filter(Boolean);
  meta.forEach(([k, v], i) => { text(`${k}:`, M + (i % 3) * (W - 2 * M) / 3, y, { sz: 9, col: '#666' }); text(v, M + (i % 3) * (W - 2 * M) / 3 + 70 * u, y, { sz: 9.5, wt: 600 }); if (i % 3 === 2) y += 15 * u; });
  y += (meta.length % 3 ? 15 : 0) * u + 14 * u;
  // table
  const colsDef = { price: [['#', 0.05, 'l'], ['Description', 0.43, 'l'], ['Qty', 0.08, 'r'], ['Rate', 0.14, 'r'], ['Tax %', 0.1, 'r'], ['Amount', 0.2, 'r']], qty: [['#', 0.07, 'l'], ['Item', 0.63, 'l'], ['SKU', 0.15, 'l'], ['Qty', 0.15, 'r']], expense: [['#', 0.05, 'l'], ['Date', 0.16, 'l'], ['Category', 0.17, 'l'], ['Description', 0.42, 'l'], ['Amount', 0.2, 'r']], hours: [['#', 0.06, 'l'], ['Date', 0.18, 'l'], ['Task', 0.56, 'l'], ['Hours', 0.2, 'r']] }[cols];
  const TW = W - 2 * M; const head = () => { x.fillStyle = accent; x.fillRect(M, y, TW, 20 * u); let cx = M; colsDef.forEach(([n0, w, al]) => { text(n0, al === 'r' ? cx + w * TW - 6 * u : cx + 6 * u, y + 14 * u, { sz: 9, wt: 700, col: '#fff', al: al === 'r' ? 'right' : 'left' }); cx += w * TW; }); y += 20 * u; };
  head();
  items.forEach((it, i) => {
    if (y > H - 200 * u) { newPage(); head(); }
    const cells = cols === 'price' ? [i + 1, it.d, fmtNum(it.q, 3), m2(it.rate, cur), `${it.tax}%`, m2(it.q * it.rate, cur)] : cols === 'qty' ? [i + 1, it.d, it.sku, fmtNum(it.q, 3)] : cols === 'expense' ? [i + 1, dmy(it.date) || it.date, it.cat, it.d, m2(it.amt, cur)] : [i + 1, dmy(it.date) || it.date, it.d, fmtNum(it.hrs, 2)];
    if (i % 2) { x.fillStyle = '#f6f3ea'; x.fillRect(M, y, TW, 20 * u); }
    let cx = M; colsDef.forEach(([, w, al], k) => { text(cells[k], al === 'r' ? cx + w * TW - 6 * u : cx + 6 * u, y + 14 * u, { sz: 9.5, al: al === 'r' ? 'right' : 'left', max: w * TW - 10 * u }); cx += w * TW; });
    y += 20 * u;
  });
  x.strokeStyle = '#ccc'; x.beginPath(); x.moveTo(M, y); x.lineTo(W - M, y); x.stroke(); y += 16 * u;
  // totals
  const sumRow = (k, v, big) => { text(k, W - M - 150 * u, y, { sz: big ? 11 : 9.5, wt: big ? 700 : 400, col: big ? accent : '#444', al: 'right' }); text(v, W - M, y, { sz: big ? 12 : 9.5, wt: big ? 700 : 500, al: 'right' }); y += (big ? 20 : 15) * u; };
  let totalVal = null;
  if (cols === 'price') { sumRow('Subtotal', m2(tot.sub, cur)); if (tot.disc) sumRow('Discount', `− ${m2(tot.disc, cur)}`); if (o.split && cur === '₹') { sumRow('CGST', m2(tot.tax / 2, cur)); sumRow('SGST', m2(tot.tax / 2, cur)); } else sumRow(o.taxLabel === 'VAT' ? 'VAT' : 'Tax', m2(tot.tax, cur)); if (tot.ship) sumRow('Shipping', m2(tot.ship, cur)); sumRow(type === 'credit-note' ? 'Credit total' : type === 'receipt' ? 'Amount received' : 'Total', m2(tot.total, cur), true); totalVal = tot.total; }
  else if (cols === 'expense') { sumRow('Total expenses', m2(tot.sub, cur)); if (tot.adv) sumRow('Less advance', `− ${m2(tot.adv, cur)}`); sumRow('Amount to reimburse', m2(tot.total, cur), true); totalVal = tot.total; }
  else if (cols === 'hours') { sumRow('Total hours', fmtNum(tot.hrs, 2)); sumRow('Hourly rate', m2(+o.rate, cur)); sumRow('Subtotal', m2(tot.sub, cur)); if (tot.tax) sumRow('Tax', m2(tot.tax, cur)); sumRow('Total', m2(tot.total, cur), true); totalVal = tot.total; }
  else sumRow('Total items', fmtNum(tot.qty, 3), true);
  if (T.words && totalVal != null && cur === '₹') { const r = Math.floor(totalVal), p = Math.round((totalVal - r) * 100); text(`Amount in words: Rupees ${words(r).replace(/\b\w/g, (q) => q.toUpperCase())}${p ? ` and ${words(p)} Paise` : ''} Only`, M, y + 4 * u, { sz: 9, col: '#444', max: TW }); y += 18 * u; }
  y += 10 * u;
  const para = (label, body) => { if (!body?.trim()) return; if (y > H - 120 * u) newPage(); text(label.toUpperCase(), M, y, { sz: 8, wt: 700, col: accent }); y += 13 * u; font(9.5); for (const raw of body.split('\n')) { let line = ''; for (const w of raw.split(' ')) { if (x.measureText(`${line} ${w}`).width > TW && line) { text(line, M, y, { sz: 9.5, col: '#333' }); y += 13 * u; line = w; } else line = line ? `${line} ${w}` : w; } text(line, M, y, { sz: 9.5, col: '#333' }); y += 13 * u; } y += 8 * u; };
  if (T.pay) para('Payment details', o.payment);
  if (T.note) para('Note', T.note);
  para('Notes', o.notes); para('Terms', o.terms);
  // signature
  const sy = Math.max(y + 30 * u, H - 120 * u);
  if (o.sig) { const sh = 40 * u, sw = Math.min(160 * u, sh * o.sig.width / o.sig.height); x.drawImage(o.sig, W - M - sw, sy - sh - 4 * u, sw, sh); }
  x.strokeStyle = '#999'; x.beginPath(); x.moveTo(W - M - 170 * u, sy); x.lineTo(W - M, sy); x.stroke();
  text(o.signName ? `For ${o.signName}` : 'Authorised signatory', W - M, sy + 14 * u, { sz: 9, col: '#555', al: 'right' });
  text(o.footer || 'Thank you for your business!', W / 2, H - 28 * u, { sz: 9, col: '#888', al: 'center' });
  pages.forEach((pg, i) => { if (pages.length > 1) { const cx2 = pg.getContext('2d'); cx2.font = `${8 * u}px Inter, Arial`; cx2.fillStyle = '#999'; cx2.textAlign = 'right'; cx2.fillText(`Page ${i + 1} of ${pages.length}`, W - M, H - 14 * u); } });
  return { pages, total: totalVal };
}

function docTool(type) {
  const T = DOCS[type];
  return { kind: 'custom', render(root) {
    const saved = store.get('biz:from', {});
    const fields = [
      { k: 'fromName', l: `${T.fromLabel || 'Your business'} name`, t: 'text', v: saved.fromName || 'Riya Designs' },
      { k: 'fromAddr', l: 'Address', t: 'area', rows: 2, v: saved.fromAddr || '12 MG Road, Indore\nMadhya Pradesh 452001' },
      { k: 'fromTax', l: 'Your GSTIN / Tax ID (optional)', t: 'text', v: saved.fromTax || '' },
      { k: 'fromContact', l: 'Phone / email', t: 'text', v: saved.fromContact || 'hello@riyadesigns.in · +91 98765 43210' },
      { k: 'toName', l: `${T.toLabel || 'Customer'} name`, t: 'text', v: 'Acme Coaching Centre' },
      { k: 'toAddr', l: `${T.toLabel || 'Customer'} address`, t: 'area', rows: 2, v: 'Sector 21, Noida\nUttar Pradesh 201301' },
      { k: 'toTax', l: 'Their GSTIN (optional)', t: 'text' },
      { k: 'no', l: 'Document number', t: 'text', v: T.no },
      { k: 'date', l: 'Date', t: 'date', v: today() },
      ...(T.due || T.valid ? [{ k: 'due', l: T.valid ? 'Valid until' : 'Due date', t: 'date', v: plus(15) }] : []),
      ...(T.ref ? [{ k: 'ref', l: 'Original invoice no.', t: 'text', v: 'INV-0001' }] : []),
      ...(T.paid ? [{ k: 'mode', l: 'Paid by', t: 'sel', o: ['UPI', 'Cash', 'Bank transfer', 'Card', 'Cheque'] }] : []),
      { k: 'po', l: 'Reference / PO (optional)', t: 'text' },
      { k: 'cur', l: 'Currency symbol', t: 'sel', o: [['₹', '₹ INR'], ['$', '$ USD'], ['€', '€ EUR'], ['£', '£ GBP'], ['AED ', 'AED'], ['', 'None']] },
      { k: 'items', l: { price: 'Items — Description | Qty | Rate | Tax %', qty: 'Items — Item | Qty | SKU (optional)', expense: 'Expenses — Date (YYYY-MM-DD) | Category | Description | Amount', hours: 'Time — Date | Task | Hours' }[T.cols], t: 'area', rows: 5, v: SAMPLE_ITEMS[T.cols] },
      ...(T.cols === 'price' ? [{ k: 'disc', l: 'Discount (amount)', t: 'num', v: 0 }, { k: 'ship', l: 'Shipping / other charges', t: 'num', v: 0 }, { k: 'split', l: 'Show tax as CGST + SGST (same state, India)', t: 'chk', v: true }, { k: 'taxLabel', l: 'Tax ID label', t: 'sel', o: ['GSTIN', 'VAT', 'Tax ID'] }] : []),
      ...(T.cols === 'expense' ? [{ k: 'disc', l: 'Advance already received', t: 'num', v: 0 }] : []),
      ...(T.cols === 'hours' ? [{ k: 'rate', l: 'Hourly rate', t: 'num', v: 1200 }, { k: 'taxp', l: 'Tax %', t: 'num', v: 18 }] : []),
      ...(T.pay ? [{ k: 'payment', l: 'Payment details (bank / UPI)', t: 'area', rows: 2, v: saved.payment || 'UPI: riyadesigns@okhdfc\nBank: HDFC Bank · A/c 50100XXXXXXX · IFSC HDFC0001234' }] : []),
      { k: 'notes', l: 'Notes', t: 'area', rows: 2, v: '' },
      { k: 'terms', l: 'Terms', t: 'area', rows: 2, v: T.cols === 'price' ? 'Payment due within 15 days. Late payments attract 1.5% interest per month.' : '' },
      { k: 'signName', l: 'Signed for (business name)', t: 'text', v: saved.fromName || 'Riya Designs' },
      { k: 'logo', l: 'Logo (optional)', t: 'img' }, { k: 'sig', l: 'Signature / stamp image (optional)', t: 'img' },
      { k: 'accent', l: 'Colour', t: 'color', v: '#1f3c8f' }, { k: 'footer', l: 'Footer line', t: 'text', v: 'Thank you for your business!' },
    ];
    const prev = h('div', { class: 'preview-wrap' }); const out = h('div');
    let t;
    const f = form(fields, () => { clearTimeout(t); t = setTimeout(draw, 250); });
    const draw = async () => { const o = f.values(); store.set('biz:from', { fromName: o.fromName, fromAddr: o.fromAddr, fromTax: o.fromTax, fromContact: o.fromContact, payment: o.payment }); const { pages } = await renderDoc(type, o, 72); prev.replaceChildren(...pages.map((p) => { p.style.cssText = 'max-width:100%;box-shadow:0 4px 14px -6px rgba(0,0,0,.35)'; return p; })); };
    const pdf = btn('Download PDF', async () => { const o = f.values(); const { pages } = await renderDoc(type, o, 200); const blob = await canvasesToPdf(pages, { size: 'fit', quality: 0.92, title: `${DOCS[type].title} ${o.no}` }); download(blob, `${o.no || type}.pdf`); remark(out, 'good', 'Very Good ✓', `${pages.length} page(s) saved.`); }, 'primary');
    const png = btn('Download PNG', async () => { const o = f.values(); const { pages } = await renderDoc(type, o, 200); download(await canvasToBlob(pages[0], 'image/png'), `${o.no || type}.png`); });
    root.append(h('p', { class: 'note blue' }, 'Fill your own details. Your business info is remembered on this device for next time. Always issue documents with correct, real details.'), f.el, h('div', { class: 'row-btns' }, pdf, png), out, h('div', { class: 'subhead' }, 'Preview'), prev);
    draw();
  } };
}

export const tools = {
  ...Object.fromEntries(Object.keys(DOCS).map((k) => [k === 'invoice' ? 'invoice-generator' : k === 'receipt' ? 'receipt-generator' : k === 'quote' ? 'quote-generator' : k === 'bill' ? 'bill-generator' : k === 'purchase-order' ? 'purchase-order-generator' : k, docTool(k)])),
  'profit-margin-calculator': CALC([{ k: 'cost', l: 'Cost price', t: 'num', v: 650 }, { k: 'price', l: 'Selling price', t: 'num', v: 999 }], (o) => { const p = o.price - o.cost; return { big: `${fmtNum(p / o.price * 100)}%`, bigSub: 'profit margin', rows: [['Profit per unit', m2(p)], ['Markup', `${fmtNum(p / o.cost * 100)}%`]] }; }),
  'markup-calculator': CALC([{ k: 'cost', l: 'Cost price', t: 'num', v: 400 }, { k: 'mk', l: 'Markup %', t: 'num', v: 60 }], (o) => { const price = o.cost * (1 + o.mk / 100); return { big: m2(price), bigSub: 'selling price', rows: [['Profit', m2(price - o.cost)], ['Margin', `${fmtNum((price - o.cost) / price * 100)}%`], ['For a 30% margin, price at', m2(o.cost / 0.7)]] }; }),
  'break-even-calculator': CALC([{ k: 'fixed', l: 'Fixed costs per month (rent, salaries)', t: 'num', v: 120000 }, { k: 'price', l: 'Price per unit', t: 'num', v: 499 }, { k: 'var', l: 'Variable cost per unit', t: 'num', v: 220 }], (o) => { const cm = o.price - o.var; if (cm <= 0) return { error: 'Price must be higher than variable cost.' }; const u = o.fixed / cm; return { big: `${Math.ceil(u).toLocaleString('en-IN')} units`, bigSub: 'per month to break even', rows: [['Break-even sales', m2(u * o.price)], ['Contribution per unit', m2(cm)], ['Contribution margin', `${fmtNum(cm / o.price * 100)}%`], ['Per day (30 days)', `${Math.ceil(u / 30)} units`]] }; }),
  'revenue-calculator': CALC([{ k: 'price', l: 'Price', t: 'num', v: 299 }, { k: 'units', l: 'Units sold per month', t: 'num', v: 850 }, { k: 'growth', l: 'Monthly growth %', t: 'num', v: 5 }, { k: 'months', l: 'Months to project', t: 'num', v: 12 }], (o) => { let u = o.units, tot = 0; const rows = []; for (let i = 1; i <= Math.min(60, o.months); i++) { tot += u * o.price; if (i % 3 === 0 || i === o.months) rows.push([`Month ${i}`, `${m2(u * o.price)} (cumulative ${m2(tot)})`]); u *= 1 + o.growth / 100; } return { big: m2(o.price * o.units), bigSub: 'this month', stats: [[`${o.months}-month total`, m2(tot)], ['Yearly run-rate', m2(o.price * o.units * 12)]], rows }; }),
  'commission-calculator': CALC([{ k: 'sale', l: 'Sale amount', t: 'num', v: 250000 }, { k: 'rate', l: 'Commission %', t: 'num', v: 5 }, { k: 'tier', l: 'Bonus % above target (optional)', t: 'num', v: 2 }, { k: 'target', l: 'Target', t: 'num', v: 200000 }], (o) => { const base = o.sale * o.rate / 100; const bonus = o.sale > o.target ? (o.sale - o.target) * (o.tier || 0) / 100 : 0; return { big: m2(base + bonus), bigSub: 'total commission', rows: [['Base', m2(base)], ['Bonus', m2(bonus)]] }; }),
  'roas-calculator': CALC([{ k: 'rev', l: 'Revenue from ads', t: 'num', v: 90000 }, { k: 'spend', l: 'Ad spend', t: 'num', v: 25000 }, { k: 'margin', l: 'Profit margin % (optional)', t: 'num', v: 40 }], (o) => { const r = o.rev / o.spend; return { big: `${fmtNum(r)}×`, bigSub: `ROAS (₹${fmtNum(r)} back per ₹1)`, rows: [['ROAS %', `${fmtNum(r * 100)}%`], ...(o.margin ? [['Break-even ROAS', `${fmtNum(100 / o.margin)}×`], ['Profit after ads', m2(o.rev * o.margin / 100 - o.spend)]] : [])] }; }),
  'conversion-rate-calculator': CALC([{ k: 'v', l: 'Visitors', t: 'num', v: 12000 }, { k: 'c', l: 'Conversions (sales / sign-ups)', t: 'num', v: 312 }, { k: 'aov', l: 'Average order value (optional)', t: 'num', v: 650 }], (o) => ({ big: `${fmtNum(o.c / o.v * 100)}%`, bigSub: 'conversion rate', rows: [['Visitors per conversion', fmtNum(o.v / o.c, 1)], ...(o.aov ? [['Revenue', m2(o.c * o.aov)], ['Value per visitor', m2(o.c * o.aov / o.v)]] : [])] })),
  'ctr-calculator': CALC([{ k: 'imp', l: 'Impressions', t: 'num', v: 48000 }, { k: 'clk', l: 'Clicks', t: 'num', v: 960 }], (o) => ({ big: `${fmtNum(o.clk / o.imp * 100)}%`, bigSub: 'click-through rate', rows: [['Impressions per click', fmtNum(o.imp / o.clk, 1)]] })),
  'cpm-calculator': CALC([{ k: 'cost', l: 'Campaign cost', t: 'num', v: 5000 }, { k: 'imp', l: 'Impressions', t: 'num', v: 250000 }], (o) => ({ big: m2(o.cost / o.imp * 1000), bigSub: 'cost per 1,000 impressions', rows: [['Cost per impression', m2(o.cost / o.imp)]] })),
  'cpc-calculator': CALC([{ k: 'cost', l: 'Ad spend', t: 'num', v: 5000 }, { k: 'clk', l: 'Clicks', t: 'num', v: 1250 }, { k: 'conv', l: 'Conversions (optional)', t: 'num', v: 40 }], (o) => ({ big: m2(o.cost / o.clk), bigSub: 'cost per click', rows: o.conv ? [['Cost per conversion (CPA)', m2(o.cost / o.conv)], ['Click → conversion', `${fmtNum(o.conv / o.clk * 100)}%`]] : [] })),
};
