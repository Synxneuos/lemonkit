// Copies the OCR engine (tesseract worker + wasm core) into public/vendor so OCR
// runs from our own site — no CDN needed for the engine itself.
import { mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const out = join('public', 'vendor', 'tesseract');
mkdirSync(out, { recursive: true });
const files = [
  ['node_modules/tesseract.js/dist/worker.min.js', 'worker.min.js'],
  ['node_modules/tesseract.js-core/tesseract-core.wasm.js', 'tesseract-core.wasm.js'],
  ['node_modules/tesseract.js-core/tesseract-core-simd.wasm.js', 'tesseract-core-simd.wasm.js'],
  ['node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js', 'tesseract-core-lstm.wasm.js'],
  ['node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js'],
];
let n = 0;
for (const [src, name] of files) {
  if (!existsSync(src)) { console.warn('[vendor] missing', src); continue; }
  copyFileSync(src, join(out, name)); n++;
}
console.log(`[vendor] copied ${n} OCR files to ${out}`);
