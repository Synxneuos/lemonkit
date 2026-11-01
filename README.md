# Lemonkit — 569 fresh, zesty tools in your browser

569 free tools in one website. Every tool runs **inside the browser**: photos, PDFs, audio, video and notes are processed on the student's own phone or laptop and are never uploaded. No sign-up, no watermark, no limits, works offline after the first visit, English + Hindi.

## Run it

```bash
npm install        # also copies the OCR engine into public/vendor
npm run dev        # http://localhost:5173
npm run build      # production files in dist/
npm run preview    # serve dist/ on http://localhost:4173
```

`dist/` is a plain static site, so it can go on any static host (Vercel, Netlify, Cloudflare Pages, S3, nginx). It has no server code, no database and no API keys.

## The 569 tools

| Subject | Count | What's inside |
|---|---|---|
| Student Desk | 43 | Assignment Submit (1-click), Notes Scanner → PDF, Compress PDF to size, exam photo/signature presets (SSC, UPSC, NEET, JEE, IBPS, RRB), AI notes/flashcards/quiz, OCR, attendance, CGPA, timetable, citations |
| Images | 87 | Editor, compress, resize, crop, convert (JPG/PNG/WebP/AVIF/BMP/GIF/SVG), filters, mockups, collage, GIF maker, favicon/ICO, background removal, memes, EXIF |
| PDF | 59 | Merge, split, organise, sign, edit, annotate, redact, watermark, header/footer, protect/unlock, N-up, booklet, crop, convert to/from images, Word/PPT/Markdown/HTML to PDF |
| Text | 70 | Counters, case converters, cleaners, line tools, extractors, Markdown, diff, fancy Unicode text, encrypt text |
| Data | 37 | CSV & JSON studios, converters, validators, charts, stats, JSONPath, SQL, mock data |
| Developer | 83 | Base64/URL/hex encoders, hashes, JWT, UUID, regex, formatters, cron, HTTP, cURL converters, Git, subnet/IP, chmod, code images |
| Design | 38 | Colour, palette, gradients, shadows, glass/neu/brutal UI, clamp(), fonts, SVG optimise, patterns |
| Files | 17 | ZIP create/extract, rename, duplicates, hashes, hex viewer, encrypt/decrypt files |
| Utilities | 85 | Unit converters, finance (EMI, SIP, GST), maths, dates, QR/barcodes, timers, health |
| Business | 25 | Invoice, receipt, quote, PO, credit note, packing slip PDFs + margin, break-even, ROAS, CPM, CPC |
| Social | 38 | Post/banner/thumbnail sizes, OG images, profile pictures, character counter, caption & hashtag formatters, thread splitter |
| Security | 40 | Passwords, passphrases, strength check, keys (RSA, ECDSA, Ed25519, SSH), TOTP tester + privacy tools |
| Audio & Video | 44 | Trim, convert to MP3, speed/tempo/pitch, normalise, remove silence, join; video trim/crop/compress/resize/rotate/to GIF; screen, webcam & voice recorders; tones, noise, metronome |

(Counts include tools that are listed in more than one subject; there are 569 different tools.)

## How it is built

* `src/catalog.js` lists every tool (id, subject, name, one-line description).
* New tools are small declarative objects in `src/cats/<subject>.js`, run by shared engines in `src/engine/engines.js` (text, generator, calculator, converter, image, canvas, file/PDF, custom).
* The original student tools live in `src/tools/*.js`.
* Each subject's code loads only when one of its tools is opened.

## How the AI works (no server)

* **Lite mode** (default): text algorithms that pick key sentences, make cloze cards and MCQs. Instant, works on every phone.
* **Smart AI mode**: runs Qwen2.5 (0.5B or 1.5B) on the device's GPU through WebGPU ([WebLLM](https://github.com/mlc-ai/web-llm)). The model downloads once from Hugging Face (≈0.9 GB / ≈1.6 GB) and is cached by the browser. The student's notes still never leave the device. Needs a WebGPU browser (recent Chrome/Edge on laptops and many Android phones); otherwise it falls back to Lite.

## Network use (all optional, none carries user data)

* OCR language data (English ≈11 MB, Hindi ≈3 MB) from jsDelivr on first OCR use, cached by the service worker.
* AI model files from Hugging Face on first Smart AI use.
* Everything else (fonts, PDF engine, OCR engine) is bundled with the site.

## Theme: "Brown Cover"

The whole site is an Indian school notebook: brown-paper notebook cover, the name-label sticker as the hero, subject spines for the 13 categories, the notebook INDEX page as the tool list (S.No. / Topic / Subject / Page No. / Remarks), ruled pages with a red margin for every tool, rubber-stamp buttons and the teacher's red-pen "Very Good ✓" when a job finishes.

## Keep updated

Exam upload rules change every cycle. Presets live in `src/lib/presets.js` (last checked Dec 2026) and CGPA formulas in `src/lib/calc.js`.

## Project layout

```
index.html, public/ (icons, manifest, service worker)
scripts/vendor.mjs     copies the tesseract OCR engine into public/vendor
src/main.js            router, home (label + smart drop + index), tool pages, EN/HI
src/registry.js        list of all 30 tools (lazy-loaded)
src/styles.css         Brown Cover theme
src/lib/               shared: ui, img, pdf, ocr, ai (+worker), crop, compose, cover, presets, calc, cite…
src/tools/             one file per tool
```
