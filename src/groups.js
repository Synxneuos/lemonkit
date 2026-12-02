// Sections inside every folder tab. Each tool goes into the FIRST section whose pattern matches its id;
// anything left over goes into "More". Labels are English; other languages can add them in i18n (groupNames).
const R = (s) => new RegExp(s);

export const GROUPS = {
  ai: [['Study with AI', R('.')]],
  student: [
    ['Assignments & submissions', R('^(assignment-submit|photos-to-pdf|cover-page|name-date-photo)$')],
    ['Exam forms: photo & signature', R('^(exam-photo|signature-clean|image-compress|image-resize|image-convert)$')],
    ['PDF for students', R('^pdf-')],
    ['Marks & attendance', R('^(cgpa-percent|sgpa-cgpa|marks-needed|attendance)$')],
    ['Read & write', R('^(ocr|word-counter|citation)$')],
    ['Plan your time', R('^(timetable|pomodoro|exam-countdown|qr-code)$')],
  ],
  images: [
    ['Edit & adjust', R('^(photo-editor|image-filters|blur-image|sharpen-image|gamma-correction|hue-shift|pixelate|image-viewer)$')],
    ['Resize, crop & rotate', R('^(batch-resize|image-crop|batch-crop-ratio|image-rotate|image-flip|batch-rotate|image-splitter|add-border|rounded-corners|circle-crop|batch-image-processor)$')],
    ['Compress & optimise', R('^(image-optimizer|batch-compress)$')],
    ['Convert format', R('-to-(png|jpg|webp|ico)$|^gif-maker$')],
    ['Effects', R('^(grayscale-image|sepia-filter|invert-colors|duotone-effect|posterize-image|black-white-threshold|emboss-effect|edge-detection|pencil-sketch|halftone-generator|colorize-image|vignette-effect|film-grain|solarize-effect|image-to-ascii)$')],
    ['Background removal', R('background|green-screen')],
    ['Text, memes & watermark', R('^(meme-generator|add-caption|add-text-to-image|image-watermark)$')],
    ['Combine & collage', R('^(combine-|image-collage|contact-sheet|sprite-sheet)')],
    ['Mockups & frames', R('mockup|window-frame|screenshot-studio')],
    ['Icons', R('favicon|app-icon')],
    ['Colour', R('palette|color-')],
    ['Info, privacy & scan', R('^(image-dimensions|image-compare|exif-viewer|remove-metadata|image-qr-scanner|webcam-photo|image-to-base64|base64-to-image)$')],
  ],
  pdf: [
    ['View & read', R('^(pdf-viewer|pdf-presentation-mode|pdf-word-counter|compare-pdfs)$')],
    ['Edit, sign & annotate', R('^(pdf-editor|pdf-annotator|sign-pdf|redact-pdf|pdf-watermark|pdf-header-footer|add-date-to-pdf|bates-numbering|flatten-pdf-form)$')],
    ['Pages: split, order, rotate', R('^(pdf-split|pdf-extract-pages|pdf-delete-pages|pdf-rotate-pages|pdf-duplicate-pages|pdf-reverse-pages|pdf-odd-even-pages|merge-front-back-scans)$')],
    ['Layout & print', R('^(pdf-n-up|pdf-booklet-maker|crop-pdf|resize-pdf-pages|add-margins-to-pdf)$')],
    ['Make a PDF', R('-to-pdf$')],
    ['PDF to images & web', R('^pdf-to-|^extract-pdf-images$|^pdf-screenshot$')],
    ['Password & privacy', R('^(protect-pdf|unlock-pdf|change-pdf-password|restrict-pdf-permissions|remove-pdf-metadata|pdf-metadata)$')],
    ['Inspect', R('inspector|checker|counter|analyzer|page-size|attachment')],
  ],
  text: [
    ['Count & analyse', R('counter|reading-time|text-analyzer|word-frequency|duplicate-words|repeated-phrases')],
    ['Clean up', R('^(text-cleaner|remove-|trim-whitespace|strip-html|smart-quotes|whitespace-visualizer)')],
    ['Lines', R('-lines$|^line-numbers$|^wrap-text$|^add-prefix-suffix$')],
    ['Case & slugs', R('case|^lowercase$|^uppercase$|^slug-generator$')],
    ['Find & extract', R('^extract-|^find-replace$')],
    ['Markdown & HTML', R('markdown|html')],
    ['Compare', R('diff')],
    ['Privacy', R('redactor|crypt')],
    ['Fancy text for social', R('fancy|^(bold|italic|cursive|strikethrough|upside-down|small-caps|bubble|underline)-text$')],
    ['Generate & play', R('lorem|reverse-text')],
  ],
  data: [
    ['Studios', R('studio')],
    ['CSV tools', R('^csv-(analyzer|cleaner|chart|duplicates|missing|split-column|merge-columns|sort-filter|validator|formatter)$')],
    ['Convert', R('-to-|delimiter')],
    ['JSON tools', R('^json')],
    ['Statistics', R('deviation|percentile')],
    ['Mock data', R('^mock-')],
  ],
  developer: [
    ['Encode & decode', R('base64|base32|^url-(encoder|decoder)$|html-(entities|decode)|^hex-|^text-(binary|ascii|octal)$|unicode-escape|rot13|morse|number-base')],
    ['Hashes, tokens & IDs', R('hash|hmac|jwt|uuid|ulid|nanoid')],
    ['Regex', R('^regex-')],
    ['SQL', R('^sql-')],
    ['Format & minify', R('formatter|minifier|^yaml-json$|xml-validator')],
    ['URLs & links', R('^url-|utm|query-string|github-url')],
    ['HTTP & API', R('http|curl|fetch|axios|mime')],
    ['Git', R('git|commit|branch|semver')],
    ['Network', R('subnet|ip-|ipv6')],
    ['Time & cron', R('timestamp|cron')],
    ['Inspect & reference', R('inspector|codepoints|ascii-table|user-agent|browser-info|keyboard|chmod|diff-checker|code-to-image')],
  ],
  design: [
    ['Colour', R('color|palette|contrast')],
    ['Gradients & backgrounds', R('gradient|background|pattern|noise')],
    ['CSS generators', R('shadow|radius|morphism|brutalism|button|blob|clamp')],
    ['Typography', R('type-scale|font')],
    ['Sizes & units', R('px-rem|viewport|grid|golden|aspect|dpi|spacing')],
    ['SVG & icons', R('svg|favicon')],
  ],
  files: [
    ['ZIP & archives', R('zip|archive')],
    ['Inspect', R('inspector|type-detector|size-analyzer|folder-overview|hex-viewer')],
    ['Organise', R('rename|duplicate|compare')],
    ['Security', R('hash|crypt')],
    ['Convert', R('base64')],
  ],
  utilities: [
    ['Money & loans', R('interest|cagr|loan|emi|mortgage|sip|inflation|savings|rule-of-72|vat-gst|amount-in-words|roi|salary|freelance')],
    ['Everyday maths', R('^(percentage-|ratio|discount|tip|split-bill|average|weighted|unit-price|proportion|fraction|resolution)')],
    ['Science & maths', R('scientific|prime|gcd|factorial|exponent|logarithm|modulo|quadratic|roman|number-to-words')],
    ['Timers', R('stopwatch|countdown-timer')],
    ['Dates & time', R('date|week|iso-8601|countdown$|duration|working-days|add-subtract|age|world-clock|timezone|time-calculator')],
    ['Unit converters', R('converter$')],
    ['QR & barcodes', R('qr|barcode')],
    ['Random', R('random|dice')],
    ['Health & fitness', R('bmi|calorie|running')],
    ['Bills & costs', R('fuel-cost|electricity')],
  ],
  business: [
    ['Invoices & bills', R('invoice|bill|receipt|credit-note')],
    ['Quotes & orders', R('quote|purchase-order|packing')],
    ['Expenses', R('expense')],
    ['Profit & pricing', R('margin|markup|break-even|revenue|commission')],
    ['Ads & marketing', R('roas|conversion|ctr|cpm|cpc')],
  ],
  social: [
    ['Make a post image', R('maker')],
    ['Resize for each platform', R('image')],
    ['Captions & text', R('counter|formatter|splitter')],
  ],
  security: [
    ['Passwords & PINs', R('password|passphrase|pin')],
    ['Keys & secrets', R('key|secret')],
    ['Random values', R('random')],
    ['Two-factor (2FA)', R('totp')],
  ],
  media: [
    ['Audio: cut & join', R('^audio-(trimmer|splitter|joiner)$')],
    ['Audio: convert & extract', R('audio-converter|extract-audio|video-to-audio')],
    ['Audio: analyse', R('bpm|inspector|waveform|spectrogram')],
    ['Audio: fix & effects', R('^audio-|reverse-audio|normalize|remove-silence|stereo')],
    ['Video: edit', R('^video-(trimmer|cropper|resizer|compressor|rotate-flip|speed-changer|converter)$|remove-audio')],
    ['Video: frames, GIF & info', R('frame|thumbnail|gif|video-info')],
    ['Record', R('recorder')],
    ['Sound generators', R('generator|metronome')],
  ],
};

/** Split a list of tools (same folder) into [{label, tools}] keeping catalog order inside each section. */
export function sections(cat, list) {
  const rules = GROUPS[cat] || [];
  const out = rules.map(([label]) => ({ label, tools: [] }));
  const more = { label: 'More', tools: [] };
  for (const t of list) {
    const i = rules.findIndex(([, re]) => re.test(t.id));
    (i >= 0 ? out[i] : more).tools.push(t);
  }
  return [...out, more].filter((s) => s.tools.length);
}
