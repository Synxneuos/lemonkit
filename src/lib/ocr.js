// OCR (photo -> text) with tesseract.js. The engine runs from our own site (public/vendor/tesseract).
// Multi-language OCR data (~3–15 MB per language) downloads once on first use, then works offline.
let worker = null;
let workerLang = null;
let onLog = null;

const abs = (p) => new URL(p, document.baseURI).href;

export async function ocrImage(src, { lang = 'eng', onProgress } = {}) {
  onLog = onProgress;
  const T = await import('tesseract.js');
  if (!worker || workerLang !== lang) {
    if (worker) await worker.terminate();
    worker = await T.createWorker(lang, 1, {
      workerPath: abs('vendor/tesseract/worker.min.js'),
      corePath: abs('vendor/tesseract/'),
      logger: (m) => onLog?.(m.progress || 0, labelFor(m.status)),
    });
    workerLang = lang;
  }
  const { data } = await worker.recognize(src);
  return (data.text || '').replace(/\n{3,}/g, '\n\n').trim();
}

function labelFor(status = '') {
  if (status.includes('loading language')) return 'Downloading language data (first time only)…';
  if (status.includes('core')) return 'Starting the OCR engine…';
  if (status.includes('recognizing')) return 'Reading text…';
  return status;
}
