// Exam upload specs. Checked against 2026 notifications / coaching summaries in Dec 2026.
// Rules change every cycle — the UI always tells students to confirm with the official notice.
// kind: photo | sign | thumb | decl — signature-type uploads get ink cleanup.
// Size: px:[w,h] exact pixels, or cm/in:[w,h] at dpi.
export const PRESETS = [
  { group: 'SSC (CGL, CHSL, MTS, GD, CPO, Steno)', items: [
    { id: 'ssc-sign', label: 'SSC — Signature', kind: 'sign', cm: [4.0, 2.0], dpi: 200, minKB: 10, maxKB: 20, file: 'signature',
      note: 'JPG, 10–20 KB, about 4.0 × 2.0 cm. In the SSC OTR form the photo is captured live by webcam, so normally only the signature is uploaded.' },
    { id: 'ssc-photo', label: 'SSC — Photo (where a file upload is asked)', kind: 'photo', cm: [3.5, 4.5], dpi: 200, minKB: 20, maxKB: 50, file: 'photo',
      note: 'JPG, 20–50 KB, 3.5 × 4.5 cm, recent colour photo, no cap or glasses.' },
  ] },
  { group: 'UPSC (CSE, NDA, CDS, CAPF, ESE…)', items: [
    { id: 'upsc-photo', label: 'UPSC — Photo (name & date at bottom)', kind: 'photo', px: [550, 550], minKB: 20, maxKB: 200, file: 'photo', nameDate: true,
      note: 'JPG, 20–200 KB, 350–1000 px each side, face covering about 3/4 of the photo. Name and date of photo must be printed at the bottom — fill them below. A live photo is also captured during the form.' },
    { id: 'upsc-sign', label: 'UPSC — Signature (3 signatures in one image)', kind: 'sign', px: [700, 400], minKB: 20, maxKB: 100, file: 'signature',
      note: 'JPG, 20–100 KB, black ink on white paper. Sign three times one below another and scan all three as one image.' },
  ] },
  { group: 'NEET UG (NTA)', items: [
    { id: 'neet-passport', label: 'NEET — Passport size photo', kind: 'photo', in: [2.5, 3.5], dpi: 150, minKB: 10, maxKB: 200, file: 'passport_photo', nameDate: true,
      note: 'JPG, 10–200 KB, white background, about 80% face with ears visible. Name and date printed at the bottom.' },
    { id: 'neet-postcard', label: 'NEET — Postcard size photo (4 × 6 in)', kind: 'photo', in: [4, 6], dpi: 120, minKB: 10, maxKB: 200, file: 'postcard_photo', nameDate: true,
      note: 'JPG, 10–200 KB, 4 × 6 inch, white background, name and date printed at the bottom.' },
    { id: 'neet-sign', label: 'NEET — Signature', kind: 'sign', px: [400, 160], minKB: 4, maxKB: 30, file: 'signature',
      note: 'JPG, 4–30 KB, black ink on white paper, running hand (not capital letters).' },
    { id: 'neet-thumb', label: 'NEET — Thumb / finger impressions', kind: 'thumb', px: [600, 450], minKB: 10, maxKB: 200, file: 'thumb',
      note: 'JPG, 10–200 KB, blue ink on white paper, as per the NTA template.' },
  ] },
  { group: 'JEE Main (NTA)', items: [
    { id: 'jee-photo', label: 'JEE Main — Photograph', kind: 'photo', cm: [3.5, 4.5], dpi: 200, minKB: 10, maxKB: 200, file: 'Photograph',
      note: 'JPG, 10–200 KB, colour, about 80% face (no mask) with ears visible, white background. File named "Photograph".' },
    { id: 'jee-sign', label: 'JEE Main — Signature', kind: 'sign', cm: [3.5, 1.5], dpi: 200, minKB: 10, maxKB: 100, file: 'Signature',
      note: 'JPG, 10–100 KB, signed on white paper. File named "Signature".' },
  ] },
  { group: 'Banking: IBPS (PO, Clerk, RRB, SO) / SBI / RBI', items: [
    { id: 'ibps-photo', label: 'IBPS/SBI — Photo', kind: 'photo', px: [200, 230], minKB: 20, maxKB: 50, file: 'photo',
      note: 'JPG, 20–50 KB, 200 × 230 px (preferred), light background.' },
    { id: 'ibps-sign', label: 'IBPS/SBI — Signature', kind: 'sign', px: [140, 60], minKB: 10, maxKB: 20, file: 'signature',
      note: 'JPG, 10–20 KB, 140 × 60 px (preferred), black ink on white paper, not in capital letters.' },
    { id: 'ibps-thumb', label: 'IBPS/SBI — Left thumb impression', kind: 'thumb', px: [240, 240], minKB: 20, maxKB: 50, file: 'thumb',
      note: 'JPG, 20–50 KB, 240 × 240 px (3 × 3 cm at 200 DPI), black or blue ink on white paper.' },
    { id: 'ibps-decl', label: 'IBPS/SBI — Handwritten declaration', kind: 'decl', px: [800, 400], minKB: 50, maxKB: 100, file: 'declaration',
      note: 'JPG, 50–100 KB, 800 × 400 px (10 × 5 cm at 200 DPI), black ink, in English, not in capital letters.' },
  ] },
  { group: 'Railways: RRB (NTPC etc.)', items: [
    { id: 'rrb-sign', label: 'RRB NTPC — Signature', kind: 'sign', px: [560, 220], minKB: 30, maxKB: 49, file: 'signature',
      note: 'JPG, 30–49 KB, at least 140 × 60 px. Photo is captured live during the application (CEN 06/2026 & 07/2026).' },
  ] },
  { group: 'Custom', items: [
    { id: 'custom', label: 'Custom size…', kind: 'photo', px: [300, 400], minKB: 20, maxKB: 50, file: 'image', custom: true, note: 'Set your own pixels and KB range.' },
  ] },
];

export const presetPx = (p) => {
  if (p.px) return p.px;
  if (p.cm) return p.cm.map((v) => Math.round((v / 2.54) * p.dpi));
  if (p.in) return p.in.map((v) => Math.round(v * p.dpi));
  return [300, 400];
};
export const allPresets = () => PRESETS.flatMap((g) => g.items);
