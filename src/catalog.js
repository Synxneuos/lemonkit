// Lemonkit catalog: every tool, its category, name and one-line description.
// Line format:  id | description          (name is built from the id)
//          or:  id | Name | description
// Old student tools (src/tools/*.js, registry.js) keep their own Hindi + English text.
import { TOOLS as OLD } from './registry.js';

export const CATS = [
  { k: 'student', en: 'Student Desk', hi: 'स्टूडेंट डेस्क', color: '#ffd8a8', note: 'Assignments, exam forms, marks, AI study help' },
  { k: 'images', en: 'Images', hi: 'इमेज', color: '#c7ebbf', note: 'Edit, convert, resize, compress, mockups' },
  { k: 'pdf', en: 'PDF', hi: 'PDF', color: '#ffcfc4', note: 'Merge, split, sign, edit, protect, convert' },
  { k: 'text', en: 'Text', hi: 'टेक्स्ट', color: '#fff1a8', note: 'Counters, case, cleaning, Markdown, fancy text' },
  { k: 'data', en: 'Data', hi: 'डेटा', color: '#bfe3f5', note: 'CSV, JSON, stats, SQL, mock data' },
  { k: 'developer', en: 'Developer', hi: 'डेवलपर', color: '#d9d4ff', note: 'Encoders, formatters, regex, network, Git' },
  { k: 'design', en: 'Design', hi: 'डिज़ाइन', color: '#ffd6ec', note: 'Colours, gradients, CSS generators, fonts, SVG' },
  { k: 'files', en: 'Files', hi: 'फ़ाइलें', color: '#e6dccb', note: 'ZIP, rename, hashes, encrypt, inspect' },
  { k: 'utilities', en: 'Utilities', hi: 'यूटिलिटी', color: '#cdeee4', note: 'Calculators, converters, dates, QR, timers' },
  { k: 'business', en: 'Business', hi: 'बिज़नेस', color: '#f6e0b5', note: 'Invoices, receipts, quotes, margins, ads maths' },
  { k: 'social', en: 'Social', hi: 'सोशल', color: '#ffe0f0', note: 'Post images, banners, captions, hashtags' },
  { k: 'security', en: 'Security', hi: 'सिक्योरिटी', color: '#d8e2ef', note: 'Passwords, keys, 2FA, encryption, privacy' },
  { k: 'media', en: 'Audio & Video', hi: 'ऑडियो-वीडियो', color: '#e3d4ff', note: 'Trim, convert, compress, record, GIF' },
];

const SRC = {
text: `
markdown-editor | Write Markdown with a live preview; save as .md or HTML
markdown-preview | See how Markdown will look, rendered instantly
markdown-to-html | Turn Markdown into clean HTML
html-to-markdown | HTML to Markdown | Convert a web page's HTML into readable Markdown
markdown-toc | Markdown Table of Contents | Build a linked table of contents from your headings
markdown-links | Markdown Link Checker | List every link and image in a Markdown file
markdown-formatter | Tidy Markdown: headings, lists, spacing, tables
markdown-diff | Compare two Markdown files line by line
text-diff | Text Compare | Spot every change between two texts, word or line wise
text-cleaner | Fix messy copy-paste: odd spaces, quotes, hidden characters
text-analyzer | Words, sentences, readability, keyword density in one view
character-counter | Characters with and without spaces, words, lines
reading-time | How long your text takes to read and to speak
sentence-counter | Count sentences and average sentence length
paragraph-counter | Count paragraphs and see their sizes
line-counter | Count total, empty and non-empty lines
remove-duplicate-lines | Keep only the first copy of each line
sort-lines | Sort lines A–Z, Z–A, by length or numerically
reverse-lines | Flip the order of lines
shuffle-lines | Put lines in a random order
remove-empty-lines | Delete blank lines
trim-whitespace | Remove spaces at the start and end of every line
remove-extra-spaces | Collapse double spaces into one
remove-line-breaks | Join broken lines from PDFs into proper paragraphs
strip-html | Strip HTML Tags | Keep only the text from HTML
smart-quotes | Switch between straight "quotes" and curly “quotes”
find-replace | Find & Replace | Find and replace with plain text or regex
line-numbers | Add numbers in front of every line
whitespace-visualizer | Show tabs, spaces and invisible characters
duplicate-words | Catch accidental repeated words like "the the"
repeated-phrases | Find phrases you use again and again
word-frequency | Which words appear most often
extract-urls | Pull every link out of any text
extract-emails | Pull every email address out of any text
extract-hashtags | List all #hashtags in a text
extract-mentions | List all @mentions in a text
extract-numbers | Pull out every number (with a total)
extract-phones | Extract Phone Numbers | Pull out phone numbers, Indian and international
case-converter | UPPER, lower, Title, Sentence, camelCase and more at once
camel-case | camelCase Converter | Turn words into camelCase
pascal-case | PascalCase Converter | Turn words into PascalCase
snake-case | snake_case Converter | Turn words into snake_case
kebab-case | kebab-case Converter | Turn words into kebab-case
constant-case | CONSTANT_CASE Converter | Turn words into CONSTANT_CASE
dot-case | dot.case Converter | Turn words into dot.case
path-case | path/case Converter | Turn words into path/case
lowercase | lowercase Converter | Make everything small letters
uppercase | UPPERCASE Converter | Make everything capital letters
title-case | Capitalise Titles Properly, Skipping Small Words
sentence-case | Make text sentence case. Like this.
slug-generator | URL Slug Generator | Make clean URL slugs from titles
reverse-text | Write text backwards, by letters or words
add-prefix-suffix | Add Prefix / Suffix | Add text before or after every line
wrap-text | Wrap long lines at a fixed width
lorem-ipsum | Lorem Ipsum Generator | Placeholder paragraphs, sentences or words
fancy-text | 𝓕𝓪𝓷𝓬𝔂 text styles for bios and captions
bold-text | 𝗕𝗼𝗹𝗱 Text Generator | Bold Unicode text that works on Instagram and X
italic-text | 𝘐𝘵𝘢𝘭𝘪𝘤 Text Generator | Italic Unicode text for social posts
cursive-text | 𝒞𝓊𝓇𝓈𝒾𝓋𝑒 Text Generator | Cursive / script Unicode text
strikethrough-text | S̶t̶r̶i̶k̶e̶ Text Generator | Strike-through text you can paste anywhere
upside-down-text | ʇxǝʇ uʍop ǝpısdn | Flip text upside down
small-caps-text | Sᴍᴀʟʟ Cᴀᴘs Text | Small capital letters
bubble-text | Ⓑⓤⓑⓑⓛⓔ Text | Letters inside circles
underline-text | U̲n̲d̲e̲r̲l̲i̲n̲e̲ Text | Underlined Unicode text
fancy-to-plain | Fancy Text to Normal | Turn 𝗳𝗮𝗻𝗰𝘆 Unicode back into normal letters
text-redactor | Black out names, numbers, emails before sharing
encrypt-text | Lock text with a password (AES-256)
decrypt-text | Unlock text encrypted with Encrypt Text
`,
developer: `
regex-tester | Regex Tester | Test a regular expression with live highlighting
regex-library | Regex Library | Ready patterns: email, phone, PIN code, PAN, URL…
regex-escape | Regex Escape | Escape special characters for use in a regex
regex-splitter | Regex Split | Split text using a regex
regex-extractor | Regex Extract | Pull out every match or group
diff-checker | Compare two pieces of code side by side
jwt-decoder | JWT Decoder | Read a JWT's header, payload and expiry
jwt-generator | JWT Generator | Sign or verify HS256/384/512 JWTs
base64 | Base64 Encode | Text to Base64
base64-decode | Base64 Decode | Base64 back to text
base64url | Base64URL Encode / Decode | URL-safe Base64 both ways
url-encoder | URL Encoder | Percent-encode text for URLs
url-decoder | URL Decoder | Decode %20-style URLs back to text
html-entities | HTML Entity Encoder | Escape < > & " for HTML
html-decode | HTML Entity Decoder | Turn &amp; and friends back into characters
hash-generator | MD5, SHA-1, SHA-256, SHA-512, SHA-3, BLAKE hashes of text
hmac-generator | HMAC Generator | HMAC-SHA signatures for APIs and webhooks
uuid-generator | UUID Generator | Random v4 or time-ordered v7 UUIDs
ulid-generator | ULID Generator | Sortable unique IDs
nanoid-generator | Nano ID Generator | Short, URL-safe random IDs
timestamp-converter | Dates ↔ Unix time, ISO, many formats
unix-timestamp | Unix Timestamp Now | Current epoch time, live
sql-formatter | SQL Formatter | Pretty-print SQL for any dialect
sql-minifier | SQL Minifier | Squash SQL onto one line
sql-in-clause | SQL IN Clause Builder | Turn a list into ('a','b','c')
sql-insert-generator | SQL INSERT Generator | Rows of values into INSERT statements
yaml-formatter | YAML Formatter | Validate and tidy YAML
yaml-json | YAML ↔ JSON | Convert between YAML and JSON
xml-formatter | XML Formatter | Pretty-print XML
xml-validator | XML Validator | Find XML errors with line numbers
html-formatter | HTML Formatter | Indent messy HTML
html-minifier | HTML Minifier | Make HTML smaller
css-formatter | CSS Formatter | Indent messy CSS
css-minifier | CSS Minifier | Make CSS smaller
js-formatter | JavaScript Formatter | Beautify JavaScript / JSON
cron-helper | Cron Expression Helper | Explain a cron line in plain words and show next runs
http-status | HTTP Status Codes | What 200, 301, 404, 502… mean
mime-lookup | MIME Type Lookup | File extension ↔ MIME type
http-headers-reference | HTTP Headers Reference | Common request and response headers explained
git-reference | Git Cheat Sheet | Searchable Git commands with examples
ascii-table | ASCII Table | All 128 ASCII codes in dec, hex, binary
user-agent | User Agent Parser | Which browser, OS and device a UA string means
browser-info | My Browser Info | Your browser, screen, language, features
keyboard-inspector | Keyboard Event Tester | See key, code and keyCode of any key press
hex-encoder | Text to Hex | Text into hexadecimal bytes
hex-decoder | Hex to Text | Hexadecimal bytes back into text
text-binary | Text ↔ Binary | Text to 0s and 1s and back
text-ascii | Text ↔ ASCII Codes | Characters to their codes and back
text-octal | Text ↔ Octal | Text to octal bytes and back
unicode-escape | Unicode Escape | Text to \\u escapes and back
text-codepoints | Unicode Code Points | U+ code point of every character
base32 | Base32 Encode / Decode | RFC 4648 Base32 both ways
rot13 | ROT13 | Classic letter-rotation cipher
morse-code | Morse Code | Text ↔ Morse, with sound
unicode-inspector | Unicode Inspector | Name, category and bytes of every character
url-parser | URL Parser | Break a URL into protocol, host, path, query
url-cleaner | URL Cleaner | Remove tracking junk from links
utm-cleaner | UTM Remover | Strip utm_ and other tracking params
query-string-parser | Query String Parser | ?a=1&b=2 into a table / JSON
query-string-builder | Query String Builder | Build a query string from key-values
utm-link-builder | UTM Link Builder | Campaign links with utm_source, medium, campaign
http-client | HTTP Request Tester | Send GET/POST requests from the browser (CORS permitting)
curl-converter | cURL Converter | Turn a curl command into fetch, axios, Python, PHP…
curl-generator | cURL Generator | Build a curl command from a form
fetch-generator | fetch() Generator | Build JavaScript fetch code
axios-generator | Axios Generator | Build axios request code
httpie-generator | HTTPie Generator | Build an HTTPie command
gitignore-generator | .gitignore Generator | Ready .gitignore for Node, Python, Java, Android…
commit-builder | Commit Message Builder | Conventional commit messages
branch-name-generator | Git Branch Name Generator | Clean branch names from a task title
semver-parser | SemVer Parser | Check and split a version number
semver-calculator | SemVer Bump & Compare | Next major/minor/patch and comparisons
github-url-parser | GitHub URL Parser | Owner, repo, branch, raw links from any GitHub URL
subnet-calculator | Subnet Calculator | Network, broadcast, hosts for any IPv4/CIDR
subnet-splitter | Subnet Splitter | Split a network into smaller subnets
ip-range-to-cidr | IP Range to CIDR | Turn a start–end range into CIDR blocks
ipv6-calculator | IPv6 Calculator | Expand, compress and analyse IPv6
ip-converter | IP Converter | IPv4 to decimal, hex, binary and back
chmod-calculator | chmod Calculator | Unix permissions: 755 ↔ rwxr-xr-x
number-base-converter | Binary / Octal / Decimal / Hex converter
code-to-image | Code to Image | Pretty code screenshots for posts and slides
`,
data: `
csv-studio | CSV Studio | View, edit, sort and filter CSV like a spreadsheet
json-studio | JSON Studio | Format, validate, explore and query JSON
csv-analyzer | CSV Analyzer | Column types, blanks, min/max/mean at a glance
csv-cleaner | CSV Cleaner | Trim, de-duplicate, fix headers and empty rows
csv-chart | CSV to Chart | Bar, line or pie chart from a CSV
csv-duplicates | CSV Duplicate Finder | Find and remove duplicate rows
csv-missing | CSV Missing Values | Find blanks and fill them
csv-split-column | CSV Split Column | Split one column into many
csv-merge-columns | CSV Merge Columns | Join columns into one
csv-sort-filter | CSV Sort & Filter | Sort and filter rows, then export
csv-to-json | CSV to JSON | Spreadsheet rows into JSON
json-to-csv | JSON to CSV | JSON arrays into a spreadsheet
json-formatter | JSON Formatter | Pretty-print JSON
json-validator | JSON Validator | Find the exact JSON error line
json-viewer | JSON Viewer | Collapsible tree view of JSON
json-schema-generator | JSON Schema Generator | Schema from sample JSON
json-diff | JSON Diff | Compare two JSON documents
tsv-to-csv | TSV to CSV | Tab-separated into comma-separated
csv-to-tsv | CSV to TSV | Comma-separated into tab-separated (paste into Excel)
csv-delimiter-converter | CSV Delimiter Converter | Switch between , ; | and tabs
csv-validator | CSV Validator | Check rows have the right number of columns
csv-formatter | CSV Formatter | Align columns, fix quoting
standard-deviation | Standard Deviation Calculator | Mean, variance, SD of a list
percentile-calculator | Percentile Calculator | Percentiles, quartiles, median
json-minifier | JSON Minifier | Make JSON one compact line
json-sort-keys | JSON Sort Keys | Sort object keys A–Z
json-flatten | JSON Flatten | Nested JSON into dot.keys
json-unflatten | JSON Unflatten | dot.keys back into nested JSON
json-escape | JSON Escape | Escape text for a JSON string
json-unescape | JSON Unescape | Unescape a JSON string
jsonpath-tester | JSONPath Tester | Query JSON with $.path expressions
json-to-typescript | JSON to TypeScript | Interfaces from sample JSON
csv-to-sql | CSV to SQL | CREATE TABLE + INSERTs from a CSV
json-to-sql | JSON to SQL | INSERT statements from JSON
mock-data-generator | Mock Data Generator | Realistic fake rows (Indian names too)
mock-csv-generator | Mock CSV Generator | Fake CSV for testing
mock-json-generator | Mock JSON Generator | Fake JSON for testing
`,
images: `
photo-editor | Crop, rotate, adjust light and colour, add filters
screenshot-studio | Put screenshots on pretty backgrounds with shadow
image-optimizer | Smaller images with the same look
batch-resize | Resize many images at once
batch-compress | Compress many images at once
pixelate | Pixelate / Blur Faces | Hide parts of a photo with pixels
image-splitter | Cut an image into a grid (Instagram carousel)
combine-vertical | Combine Images Vertically | Stack images top to bottom
combine-horizontal | Combine Images Side by Side | Join images left to right
image-collage | Photo grid collage
contact-sheet | Thumbnails of many photos on one sheet
palette-from-image | Colour Palette from Image | Main colours of any photo
color-picker-image | Image Colour Picker | Click a photo to get the exact colour
image-dimensions | Image Size Checker | Width, height, ratio and file size
image-compare | Before / after slider for two images
image-watermark | Add Watermark | Text or logo watermark on photos
image-filters | Instagram-style photo filters
grayscale-image | Black & White Photo | Turn a photo grey
sepia-filter | Old brown photo look
invert-colors | Invert Colours | Photo negative
duotone-effect | Two-colour poster look
posterize-image | Flat poster colours
black-white-threshold | Pure black and white (great for signatures)
emboss-effect | Raised, stamped look
edge-detection | Outline edges of objects
pencil-sketch | Photo to Sketch | Turn a photo into a pencil drawing
halftone-generator | Comic-dot halftone effect
colorize-image | Tint a photo with one colour
vignette-effect | Darker corners for a classic look
film-grain | Add film grain / noise
blur-image | Blur a whole image
sharpen-image | Make a soft photo crisper
gamma-correction | Fix too-dark or washed-out photos
hue-shift | Rotate all the colours
solarize-effect | Retro solarised colours
color-blindness-simulator | See an image as people with colour blindness do
image-viewer | View any image with zoom and details
image-rotate | Rotate Image | 90°, 180° or any angle
image-flip | Flip Image | Mirror left-right or top-bottom
batch-rotate | Rotate many images at once
image-crop | Crop Image | Free crop or fixed ratios
batch-crop-ratio | Crop many images to one ratio
add-border | Add a coloured border or padding
rounded-corners | Rounded corners with transparency
circle-crop | Round profile-picture crop
browser-mockup | Put a screenshot in a browser window
macos-window-frame | macOS Window Frame | Mac-style window around a screenshot
windows-window-frame | Windows Window Frame | Windows-style window around a screenshot
phone-mockup | Screenshot inside a phone
laptop-mockup | Screenshot inside a laptop
jpg-to-png | JPG to PNG | Convert JPG/JPEG to PNG
png-to-jpg | PNG to JPG | Convert PNG to JPG
jpg-to-webp | JPG to WebP | Smaller WebP from JPG
png-to-webp | PNG to WebP | Smaller WebP from PNG
webp-to-jpg | WebP to JPG | Open WebP anywhere
webp-to-png | WebP to PNG | WebP into PNG
avif-to-jpg | AVIF to JPG | Convert AVIF to JPG
avif-to-png | AVIF to PNG | Convert AVIF to PNG
bmp-to-png | BMP to PNG | Convert old BMP files
gif-to-png | GIF to PNG | First frame of a GIF as PNG
svg-to-png | SVG to PNG | Sharp PNG from SVG at any size
gif-maker | GIF Maker | Animated GIF from photos
favicon-generator | Favicon Generator | Website icons from one image
image-to-ico | Image to ICO | Windows .ico file from any image
app-icon-generator | App Icon Generator | All Android / iOS icon sizes
remove-solid-background | Remove a plain coloured background
remove-white-background | Make white transparent (logos, signatures)
green-screen-remover | Remove a green-screen background
meme-generator | Meme Maker | Top and bottom text memes
add-caption | Caption bar above or below a photo
add-text-to-image | Write text anywhere on a photo
image-to-ascii | Image to ASCII Art | Photo made of text characters
sprite-sheet-generator | Sprite Sheet Generator | Many images into one sheet + CSS
image-to-base64 | Image to Base64 | Data URI for CSS/HTML
base64-to-image | Base64 to Image | Data URI back to a picture
batch-image-processor | Resize, convert, rename many images in one go
webcam-photo | Webcam Photo | Take a photo with your camera
exif-viewer | EXIF Viewer | Camera, date and GPS hidden in a photo
remove-metadata | Remove EXIF / Location | Strip hidden data before sharing
image-qr-scanner | QR Code Scanner | Read a QR code from a photo or camera
`,
pdf: `
pdf-viewer | PDF Viewer | Read a PDF with zoom and search
pdf-editor | PDF Editor | Add text, images, shapes and whiteout
pdf-annotator | PDF Annotator | Highlight, draw and comment
sign-pdf | Sign PDF | Draw, type or upload a signature and place it
redact-pdf | Redact PDF | Permanently black out parts of pages
pdf-split | Split PDF | Every page or ranges into separate PDFs
pdf-extract-pages | Extract PDF Pages | Keep just the pages you need
pdf-delete-pages | Delete PDF Pages | Remove unwanted pages
pdf-rotate-pages | Rotate PDF Pages | Turn sideways pages upright
pdf-duplicate-pages | Duplicate PDF Pages | Repeat pages
pdf-reverse-pages | Reverse PDF Pages | Last page first
pdf-odd-even-pages | Odd / Even Pages | Split out odd or even pages
pdf-metadata | PDF Metadata Editor | Title, author, subject, keywords
remove-pdf-metadata | Remove PDF Metadata | Wipe author and other hidden info
pdf-size-analyzer | PDF Size Analyzer | What makes a PDF heavy
pdf-watermark | PDF Watermark | Text watermark on every page
extract-pdf-images | Extract Images from PDF | Save the pictures inside a PDF
pdf-screenshot | PDF Area Screenshot | Snip part of a page as an image
compare-pdfs | Compare PDFs | Text differences between two PDFs
pdf-header-footer | PDF Header & Footer | Page numbers, name, roll no. on every page
add-date-to-pdf | Add Date to PDF | Date stamp on pages
bates-numbering | Bates Numbering | Legal-style page IDs
flatten-pdf-form | Flatten PDF Form | Lock filled form fields
pdf-structure-inspector | PDF Structure Inspector | Objects, pages, fonts, images inside
pdf-page-counter | PDF Page Counter | Pages in many PDFs at once
pdf-page-size | PDF Page Size | A4, Letter or custom? See each page
pdf-version-checker | PDF Version Checker | Which PDF version a file uses
pdf-font-inspector | PDF Font Inspector | Fonts used and whether embedded
pdf-attachment-extractor | PDF Attachments | Save files attached inside a PDF
pdf-color-space-inspector | PDF Colour Inspector | RGB / CMYK / grey per page (print check)
text-to-pdf | Text to PDF | Plain text into a neat PDF (Hindi works)
markdown-to-pdf | Markdown to PDF | Formatted PDF from Markdown
html-to-pdf | HTML to PDF | Print HTML to a PDF
word-to-pdf | Word to PDF | .docx into PDF (basic formatting)
powerpoint-to-pdf | PowerPoint to PDF | .pptx text and images into PDF (basic)
pdf-word-counter | PDF Word Counter | Words and characters in a PDF
pdf-to-html | PDF to HTML | Text of a PDF as a web page
pdf-presentation-mode | PDF Presentation Mode | Full-screen slides with keyboard
pdf-to-jpg | PDF to JPG | Every page as a JPG
pdf-to-png | PDF to PNG | Every page as a PNG
pdf-to-webp | PDF to WebP | Every page as WebP
unlock-pdf | Unlock PDF | Remove a password you know
protect-pdf | Protect PDF | Add a password (AES-256)
change-pdf-password | Change PDF Password | Swap the old password for a new one
restrict-pdf-permissions | Restrict PDF Permissions | Block printing, copying or editing
pdf-n-up | N-up PDF | 2, 4 or more pages per sheet (save paper)
pdf-booklet-maker | PDF Booklet Maker | Print and fold into a booklet
crop-pdf | Crop PDF | Trim page edges
resize-pdf-pages | Resize PDF Pages | Fit to A4, Letter or custom
add-margins-to-pdf | Add Margins to PDF | Extra space for binding or notes
merge-front-back-scans | Merge Front & Back Scans | Interleave odd and even scanned pages
`,
design: `
color-tools | Colour Converter | HEX, RGB, HSL, CMYK and shades
palette-generator | Colour Palette Generator | Matching colours from one base
gradient-generator | CSS Gradient Generator | Linear, radial and conic gradients
css-shadow-generator | CSS Box Shadow Generator | Soft and layered shadows
border-radius-generator | Border Radius Generator | Rounded and blob corners
contrast-checker | Contrast Checker | WCAG AA/AAA text contrast
type-scale | Type Scale Generator | Harmonious heading sizes
font-pairing | Font Pairing | Heading + body font combinations
font-preview | Font Preview | Try text in many fonts
svg-viewer | SVG Viewer | Open and preview SVG code
svg-optimizer | SVG Optimizer | Make SVG files smaller (SVGO)
svg-inspector | SVG Inspector | Size, elements and colours inside an SVG
spacing-calculator | Spacing Scale | Consistent margin/padding steps
text-shadow-generator | Text Shadow Generator | Glow, outline, 3D text
glassmorphism-generator | Glassmorphism Generator | Frosted-glass cards
neumorphism-generator | Neumorphism Generator | Soft UI cards
neo-brutalism-generator | Neo-Brutalism Generator | Bold borders and hard shadows
css-button-generator | CSS Button Generator | Styled buttons with hover
css-blob-generator | CSS Blob Generator | Organic blob shapes
css-noise-generator | CSS Noise Generator | Grainy backgrounds in CSS
css-clamp-generator | CSS clamp() Generator | Fluid sizes between two screens
responsive-font-calculator | Responsive Font Calculator | Fluid font sizes
background-generator | Background Generator | Gradient and shape backgrounds
mesh-gradient-generator | Mesh Gradient Generator | Soft multi-colour mesh backgrounds
pattern-generator | Pattern Generator | Dots, stripes, grids as images
noise-texture-generator | Noise Texture Generator | Grain texture images
css-pattern-generator | CSS Pattern Generator | Repeating patterns in pure CSS
px-rem-converter | PX ↔ REM Converter | Pixels to rem/em and back
viewport-unit-calculator | Viewport Unit Calculator | px ↔ vw / vh
8px-grid-calculator | 8px Grid Calculator | Snap sizes to an 8-point grid
golden-ratio-calculator | Golden Ratio Calculator | 1.618 proportions for layouts
letter-favicon | Letter Favicon Maker | Favicon from a letter or emoji
aspect-ratio-calculator | Aspect Ratio Calculator | Keep 16:9, 4:3 etc. while resizing
dpi-print-size | DPI & Print Size | Pixels ↔ cm/inches at any DPI
`,
files: `
file-inspector | File Inspector | What any file really is, size, dates, hashes
zip-extractor | Unzip Files | Open ZIP files in the browser
zip-creator | Create ZIP | Pack files into a ZIP
file-type-detector | File Type Detector | Real type from the file's bytes
file-size-analyzer | File Size Analyzer | Biggest files in a selection
batch-rename | Batch Rename Files | Rename many files with a pattern
duplicate-file-finder | Duplicate File Finder | Same files with different names
file-compare | Compare Two Files | Are two files exactly the same?
folder-overview | Folder Overview | File list, sizes and types of a folder
archive-browser | Archive Browser | Look inside ZIP/JAR/APK/DOCX
hex-viewer | Hex Viewer | Raw bytes of any file
file-hash-checksum | File Checksum | MD5 / SHA-256 to verify downloads
encrypt-file | Encrypt File | Lock any file with a password
decrypt-file | Decrypt File | Unlock a .tkenc file
file-to-base64 | File to Base64 | Any file as Base64 / data URI
`,
utilities: `
unit-converter | Unit Converter | All units in one place
length-converter | Length Converter | km, m, cm, inch, feet, mile…
weight-converter | Weight Converter | kg, g, lb, oz, tola…
temperature-converter | Temperature Converter | °C, °F, K
speed-converter | Speed Converter | km/h, m/s, mph, knots
area-converter | Area Converter | sq ft, sq m, acre, bigha, gaj…
volume-converter | Volume Converter | litre, ml, gallon, cup…
bytes-converter | Data Size Converter | KB, MB, GB, KiB, MiB…
time-converter | Time Converter | seconds to years
pressure-converter | Pressure Converter | bar, psi, Pa, atm
energy-converter | Energy Converter | J, kcal, kWh, BTU
power-converter | Power Converter | W, kW, HP
angle-converter | Angle Converter | degrees, radians, grads
frequency-converter | Frequency Converter | Hz, kHz, MHz, GHz, rpm
fuel-economy-converter | Fuel Economy Converter | km/l, l/100km, mpg
data-rate-converter | Data Rate Converter | Mbps, MB/s, Gbps
percentage-calculator | Percentage Calculator | X% of Y, X is what % of Y
percentage-change | Percentage Change | Increase or decrease between two numbers
ratio-calculator | Ratio Calculator | Simplify and scale ratios
compound-interest | Compound Interest | Growth with yearly / monthly compounding
simple-interest | Simple Interest | SI and total amount
cagr-calculator | CAGR Calculator | Yearly growth rate
loan-calculator | Loan Calculator | Total interest and payments
emi-calculator | EMI Calculator | Monthly EMI with schedule
mortgage-calculator | Home Loan Calculator | Mortgage payments
discount-calculator | Discount Calculator | Sale price after % off
tip-calculator | Tip Calculator | Tip and total per person
split-bill-calculator | Split Bill | Share a bill among friends
time-calculator | Time Calculator | Add / subtract hours and minutes
date-difference | Date Difference | Days, weeks, months between dates
timezone-converter | Time Zone Converter | IST to anywhere
world-clock | World Clock | Times in many cities live
resolution-calculator | Screen Resolution Calculator | PPI, ratio, size
scientific-calculator | Scientific Calculator | sin, log, powers, roots
sip-calculator | SIP Calculator | Mutual fund SIP growth
inflation-calculator | Inflation Calculator | Future cost of today's money
savings-goal-calculator | Savings Goal | Monthly saving needed for a target
rule-of-72 | Rule of 72 | Years to double your money
unit-price-comparison | Unit Price Compare | Which pack is cheaper per unit
vat-gst-calculator | GST / VAT Calculator | Add or remove GST, CGST/SGST split
average-calculator | Average Calculator | Mean, median, mode
weighted-average | Weighted Average | Average with weights / credits
prime-number-checker | Prime Number Checker | Is it prime? Factors too
gcd-lcm-calculator | HCF / LCM Calculator | Highest common factor and LCM
factorial-calculator | Factorial Calculator | n! for big numbers
exponent-root-calculator | Power & Root Calculator | xⁿ and n-th roots
logarithm-calculator | Logarithm Calculator | log, ln, any base
modulo-calculator | Modulo Calculator | Remainder of a division
quadratic-solver | Quadratic Equation Solver | Roots of ax² + bx + c with steps
fraction-calculator | Fraction Calculator | Add, subtract, multiply, divide fractions
proportion-calculator | Proportion Calculator | Solve a/b = c/x
wifi-qr-code | WiFi QR Code | Guests join WiFi by scanning
vcard-qr-code | Contact QR Code | Share your contact by QR
barcode-generator | Barcode Generator | Code128, EAN, UPC and more
ean-13-barcode | EAN-13 Barcode | Retail barcode with check digit
upc-a-barcode | UPC-A Barcode | US retail barcode
week-number | Week Number | ISO week of any date
iso-8601-formatter | ISO 8601 Formatter | Dates in standard formats
relative-time | Relative Time | "3 days ago" for any date
countdown | Countdown to Date | Days left to an event
duration-calculator | Duration Calculator | Add up durations
working-days-calculator | Working Days | Weekdays between dates, minus holidays
add-subtract-days | Add / Subtract Days | Date after N days
age-calculator | Age Calculator | Exact age in years, months, days
random-number-generator | Random Number Generator | Fair random numbers
random-color-generator | Random Colour Generator | Random colours with codes
random-name-generator | Random Name Generator | Indian and global names
random-picker | Random Picker | Pick a winner / team from a list
dice-coin | Dice & Coin | Roll dice, flip a coin
roman-numeral-converter | Roman Numerals | Numbers ↔ Roman
number-to-words | Number to Words | 123 → one hundred twenty-three
amount-in-words | Amount in Words (₹) | Rupees in words for cheques (lakh/crore)
stopwatch | Stopwatch | With laps
countdown-timer | Countdown Timer | Timer with alarm
bmi-calculator | BMI Calculator | With Asian cut-offs
calorie-calculator | Calorie Calculator | Daily calories (TDEE)
fuel-cost-calculator | Trip Fuel Cost | Petrol/diesel cost for a trip
electricity-cost-calculator | Electricity Bill Calculator | Units and cost of appliances
running-pace-calculator | Running Pace Calculator | Pace, time, distance
salary-converter | Salary Converter | Yearly ↔ monthly ↔ hourly, CTC
roi-calculator | ROI Calculator | Return on investment
freelance-rate-calculator | Freelance Rate Calculator | What to charge per hour
`,
business: `
invoice-generator | Invoice Generator | GST invoice PDF, no sign-up, no watermark
proforma-invoice | Proforma Invoice | Advance invoice PDF
receipt-generator | Receipt Generator | Payment receipt PDF
quote-generator | Quotation Generator | Price quote / estimate PDF
bill-generator | Bill Generator | Simple shop bill PDF
purchase-order-generator | Purchase Order Generator | PO PDF for suppliers
credit-note | Credit Note Generator | Credit note PDF for returns
packing-slip | Packing Slip Generator | Packing list PDF
expense-report | Expense Report | Claim form PDF with totals
timesheet-invoice | Timesheet Invoice | Hours × rate invoice PDF
profit-margin-calculator | Profit Margin Calculator | Margin, profit, cost
markup-calculator | Markup Calculator | Selling price from cost + markup
break-even-calculator | Break-Even Calculator | Units needed to stop losing money
revenue-calculator | Revenue Calculator | Price × units, growth
commission-calculator | Commission Calculator | Sales commission
roas-calculator | ROAS Calculator | Return on ad spend
conversion-rate-calculator | Conversion Rate Calculator | Visitors to buyers %
ctr-calculator | CTR Calculator | Click-through rate
cpm-calculator | CPM Calculator | Cost per 1,000 views
cpc-calculator | CPC Calculator | Cost per click
`,
social: `
social-image-maker | Social Post Maker | Quote / announcement images in every size
social-image-resizer | Social Image Resizer | One photo → right size for any platform
instagram-post-image | Instagram Post Resizer | 1080×1080 without cropping your photo
instagram-story-image | Instagram Story Resizer | 1080×1920 with blurred background
x-post-image | X (Twitter) Post Image | 1600×900 image
x-header-image | X (Twitter) Header | 1500×500 banner
linkedin-post-image | LinkedIn Post Image | 1200×627 image
linkedin-banner-image | LinkedIn Banner | 1584×396 cover
youtube-thumbnail-image | YouTube Thumbnail Resizer | 1280×720 thumbnail
youtube-banner-image | YouTube Banner | 2560×1440 channel art
og-image-maker | OG Image Maker | Link-preview image (1200×630)
profile-picture-maker | Profile Picture Maker | Round DP with a gradient ring
social-character-counter | Social Character Counter | Limits for X, Instagram, LinkedIn, YouTube…
caption-formatter | Caption Formatter | Keep line breaks on Instagram, tidy hashtags
line-break-formatter | Line Break Formatter | Invisible blank lines for captions
hashtag-formatter | Hashtag Formatter | Clean, unique hashtags (max 30)
thread-splitter | Thread Splitter | Long text → numbered X / Threads posts
`,
security: `
password-generator | Password Generator | Strong random passwords
passphrase-generator | Passphrase Generator | Easy-to-type, hard-to-guess word passwords
password-strength-checker | Password Strength Checker | How fast it could be cracked (stays on your device)
random-string-generator | Random String Generator | Random characters, any set
secret-key-generator | Secret Key Generator | 256-bit keys for apps and .env
random-hex-generator | Random Hex Generator | Secure random hex
random-base64-generator | Random Base64 Generator | Secure random Base64
pin-generator | PIN Generator | Random PINs, skipping easy ones
totp-generator | 2FA / TOTP Code Tester | Live 6-digit codes from a secret (for testing your app)
key-pair-generator | Key Pair Generator | ECDSA / Ed25519 / RSA keys as PEM or JWK
rsa-key-generator | RSA Key Generator | 2048–4096-bit RSA keys
ssh-key-generator | SSH Key Generator | Ed25519 / RSA keys for GitHub and servers
`,
media: `
audio-inspector | Audio Info | Length, format, sample rate, loudness
audio-waveform | Waveform Image | Picture of a sound's waveform
audio-spectrogram | Spectrogram | See the frequencies over time
audio-trimmer | Audio Trimmer / Ringtone Maker | Cut a part, add fades, save MP3
audio-splitter | Audio Splitter | Cut long audio into equal parts
extract-audio-from-video | Extract Audio from Video | Get the sound of a video
audio-volume-booster | Volume Booster | Make audio louder or quieter
audio-fade-in-out | Fade In / Fade Out | Smooth start and end
audio-speed-changer | Audio Speed Changer | Faster lectures without chipmunk voice
audio-tempo-changer | Tempo Changer | Change BPM, keep pitch
audio-pitch-shifter | Pitch Shifter | Change key, keep length
reverse-audio | Reverse Audio | Play sound backwards
normalize-audio | Normalize Audio | Even out loudness
remove-silence | Remove Silence | Cut long pauses from recordings
stereo-to-mono | Stereo ↔ Mono | Mix, split or duplicate channels
audio-converter | Audio Converter | Any audio to MP3 or WAV
audio-joiner | Audio Joiner | Join songs/clips with crossfade
bpm-detector | BPM Detector | Estimate a song's tempo
video-info | Video Info | Resolution, length, ratio, bitrate
video-frame-grabber | Video Frame Grabber | Save one frame as a photo
video-to-frames | Video to Frames | Many frames as images (ZIP)
video-thumbnail-sheet | Video Thumbnail Sheet | Grid preview of a whole video
video-to-gif | Video to GIF | Short clip into an animated GIF
gif-to-frames | GIF to Frames | Split an animated GIF into PNGs
video-trimmer | Video Trimmer | Cut the part you need
video-cropper | Video Cropper | 9:16 Reels, 1:1, 16:9 or custom
video-resizer | Video Resizer | 1080p / 720p / 480p
video-compressor | Video Compressor | Shrink to a target size in MB
remove-audio-from-video | Mute Video | Remove the sound track
video-rotate-flip | Rotate / Flip Video | Fix sideways phone videos
video-speed-changer | Video Speed Changer | Slow motion or fast forward
video-converter | Video Converter | To MP4 or WebM
video-to-audio | Video to MP3 | Save a video's sound as MP3
screen-recorder | Screen Recorder | Record screen + mic, no watermark
webcam-recorder | Webcam Recorder | Record yourself
voice-recorder | Voice Recorder | Record and save as MP3
tone-generator | Tone Generator | Pure test tones at any frequency
noise-generator | White / Pink / Brown Noise | Focus and sleep sounds
frequency-sweep-generator | Frequency Sweep | 20 Hz–20 kHz test sweep
binaural-beats-generator | Binaural Beats | Two-tone beats for headphones
dtmf-tone-generator | DTMF Tone Generator | Phone keypad tones
metronome | Metronome | With accents and tap tempo
`,
};

// cross-listing: tools also shown in other categories
const ALSO = {
  security: ['encrypt-text', 'decrypt-text', 'text-redactor', 'encrypt-file', 'decrypt-file', 'file-hash-checksum', 'hash-generator', 'hmac-generator', 'jwt-decoder', 'jwt-generator', 'exif-viewer', 'remove-metadata', 'pixelate', 'redact-pdf', 'protect-pdf', 'unlock-pdf', 'change-pdf-password', 'restrict-pdf-permissions', 'remove-pdf-metadata', 'uuid-generator', 'url-cleaner', 'utm-cleaner', 'base64', 'rot13', 'wifi-qr-code', 'subnet-calculator', 'chmod-calculator', 'user-agent'],
  social: ['meme-generator', 'add-caption', 'add-text-to-image', 'image-watermark', 'image-splitter', 'image-collage', 'circle-crop', 'fancy-text', 'bold-text', 'italic-text', 'cursive-text', 'fancy-to-plain', 'extract-hashtags', 'character-counter', 'utm-link-builder', 'url-cleaner', 'qr-code', 'video-cropper', 'video-to-gif', 'code-to-image', 'screenshot-studio'],
  media: ['gif-maker', 'webcam-photo'],
  student: ['percentage-calculator', 'scientific-calculator', 'age-calculator', 'quadratic-solver', 'fraction-calculator', 'pdf-to-jpg', 'sign-pdf', 'pdf-split', 'audio-speed-changer', 'remove-silence', 'voice-recorder', 'markdown-to-pdf', 'text-to-pdf'],
  utilities: ['qr-code', 'pomodoro', 'exam-countdown'],
  text: ['word-counter', 'citation'],
  images: ['image-compress', 'image-resize', 'image-convert', 'signature-clean', 'exam-photo', 'name-date-photo', 'ocr'],
  pdf: ['pdf-compress', 'pdf-merge', 'pdf-organize', 'pdf-to-images', 'pdf-stamp', 'photos-to-pdf', 'pdf-to-text', 'ocr'],
  developer: ['jsonpath-tester', 'json-formatter'],
  design: ['palette-from-image', 'color-picker-image', 'favicon-generator', 'svg-to-png'],
  files: ['image-to-base64', 'base64-to-image'],
  business: ['amount-in-words', 'vat-gst-calculator', 'discount-calculator', 'barcode-generator', 'ean-13-barcode'],
};

const UP = { pdf: 'PDF', json: 'JSON', csv: 'CSV', tsv: 'TSV', sql: 'SQL', url: 'URL', html: 'HTML', css: 'CSS', svg: 'SVG', gif: 'GIF', png: 'PNG', jpg: 'JPG', webp: 'WebP', avif: 'AVIF', bmp: 'BMP', ico: 'ICO', exif: 'EXIF', qr: 'QR', ai: 'AI', ocr: 'OCR', bpm: 'BPM', dtmf: 'DTMF', mp3: 'MP3' };
const nameFromId = (id) => id.split('-').map((w) => UP[w] || w[0].toUpperCase() + w.slice(1)).join(' ');

const NEW = [];
for (const [cat, block] of Object.entries(SRC)) {
  for (const line of block.trim().split('\n')) {
    const p = line.split(' | ').map((s) => s.trim());
    const [id, a, b] = p;
    NEW.push({ id, cat, en: b != null ? [a, b] : [nameFromId(id), a] });
  }
}

const OLD_CAT = 'student';
export const ALL = [
  ...OLD.map((t) => ({ id: t.id, cat: OLD_CAT, en: t.en, hi: t.hi, remark: t.remark, accept: t.accept, load: t.load, old: true })),
  ...NEW,
];
const BY = new Map(ALL.map((t) => [t.id, t]));
export const byId = (id) => BY.get(id);
for (const t of ALL) t.cats = [t.cat];
for (const [cat, ids] of Object.entries(ALSO)) for (const id of ids) { const t = BY.get(id); if (t && !t.cats.includes(cat)) t.cats.push(cat); }
export const inCat = (k) => ALL.filter((t) => t.cats.includes(k));
export const MODULE = { text: () => import('./cats/text.js'), developer: () => import('./cats/developer.js'), data: () => import('./cats/data.js'), images: () => import('./cats/images.js'), pdf: () => import('./cats/pdf.js'), design: () => import('./cats/design.js'), files: () => import('./cats/files.js'), utilities: () => import('./cats/utilities.js'), business: () => import('./cats/business.js'), social: () => import('./cats/social.js'), security: () => import('./cats/security.js'), media: () => import('./cats/media.js') };
