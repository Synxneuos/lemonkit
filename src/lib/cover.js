// Draws an assignment front page on an A4 canvas. Used by "Assignment Front Page" and "Assignment Submit".
import { makeCanvas } from './img.js';
import { ensureFonts } from './compose.js';

export async function coverCanvas(o = {}) {
  await ensureFonts();
  const dpi = o.dpi || 150;
  const W = Math.round(8.27 * dpi), H = Math.round(11.69 * dpi);
  const c = makeCanvas(W, H);
  const x = c.getContext('2d');
  const u = dpi / 100; // 1u ≈ 0.25 mm-ish scale unit
  const accent = o.accent || '#1f3c8f';
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  const style = o.style || 'classic';
  if (style === 'classic') {
    x.strokeStyle = accent; x.lineWidth = 6 * u; x.strokeRect(36 * u, 36 * u, W - 72 * u, H - 72 * u);
    x.lineWidth = 1.5 * u; x.strokeRect(48 * u, 48 * u, W - 96 * u, H - 96 * u);
  } else if (style === 'band') {
    x.fillStyle = accent; x.fillRect(0, 0, W, 150 * u); x.fillRect(0, H - 40 * u, W, 40 * u);
  } else {
    x.fillStyle = accent; x.fillRect(70 * u, 90 * u, 10 * u, H - 180 * u);
  }
  const center = style !== 'minimal';
  const cx = center ? W / 2 : 110 * u;
  x.textAlign = center ? 'center' : 'left';
  x.textBaseline = 'alphabetic';
  const maxW = W - (center ? 160 : 190) * u;
  const text = (t, y, size, weight = 500, color = '#1d1d1d') => {
    if (!t) return y;
    x.fillStyle = color;
    let fs = size * u;
    x.font = `${weight} ${fs}px Hind, Arial, sans-serif`;
    while (x.measureText(t).width > maxW && fs > 10) { fs -= 1; x.font = `${weight} ${fs}px Hind, Arial, sans-serif`; }
    x.fillText(t, cx, y);
    return y + fs * 1.35;
  };
  let y = style === 'band' ? 95 * u : 150 * u;
  if (style === 'band') { x.fillStyle = '#fff'; y = text(o.institute || '', 90 * u, 34, 700, '#fff'); y = 230 * u; }
  else y = text(o.institute || '', y, 34, 700, accent);
  y = text(o.dept || '', y, 20, 500, '#444');
  if (o.logo) {
    const lw = 170 * u, lh = (o.logo.height / o.logo.width) * lw;
    const lx = center ? W / 2 - lw / 2 : 110 * u;
    x.drawImage(o.logo, lx, y + 10 * u, lw, Math.min(lh, 200 * u));
    y += Math.min(lh, 200 * u) + 40 * u;
  } else y += 70 * u;
  y = text((o.title || 'ASSIGNMENT').toUpperCase(), y + 30 * u, 52, 700, accent);
  y = text(o.topic || '', y + 6 * u, 26, 500, '#222');
  y = text(o.subject ? `Subject: ${o.subject}${o.code ? ` (${o.code})` : ''}` : '', y + 16 * u, 24, 500, '#333');
  if (o.session) y = text(`Session: ${o.session}`, y, 20, 400, '#444');

  // submitted by / to blocks
  const by = [o.name, o.roll && `Roll No.: ${o.roll}`, o.klass, o.enroll && `Enrolment: ${o.enroll}`].filter(Boolean);
  const to = [o.teacher, o.designation, o.teacherDept].filter(Boolean);
  const top = H - 380 * u;
  x.textAlign = 'left';
  const block = (label, lines, bx) => {
    if (!lines.length) return;
    x.fillStyle = accent; x.font = `700 ${22 * u}px Hind, Arial, sans-serif`; x.fillText(label, bx, top);
    x.fillRect(bx, top + 8 * u, 150 * u, 2.5 * u);
    x.fillStyle = '#222'; x.font = `500 ${21 * u}px Hind, Arial, sans-serif`;
    lines.forEach((l, i) => x.fillText(l, bx, top + (44 + i * 32) * u, W / 2 - 140 * u));
  };
  block('Submitted by:', by, 110 * u);
  block('Submitted to:', to, W / 2 + 40 * u);
  if (o.date) { x.textAlign = 'center'; x.fillStyle = '#444'; x.font = `500 ${19 * u}px Hind, Arial, sans-serif`; x.fillText(`Date of submission: ${o.date}`, W / 2, H - 110 * u); }
  return c;
}
