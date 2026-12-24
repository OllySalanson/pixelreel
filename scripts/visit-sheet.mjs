// What a visit made (scripts/visit.mjs), small enough for a phone's internet: node scripts/visit-sheet.mjs <folder> <small folder>
// Its pictures go on one sheet, or one for every 24, each over its name; its words are copied, the ends of a long file;
// and all.txt lists every file it made, films too, with how big each is. Run by .github/workflows/visit.yml, where
// Playwright is. The files themselves are kept there beside it, for whoever needs one (--all).
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, extname, join, relative } from 'node:path';
import { chromium } from 'playwright';

const [from, to] = process.argv.slice(2);
const A_SHEET = 24, ACROSS = 6, WIDE = 1680, WORDS = 100_000;
const files = readdirSync(from, { recursive: true, withFileTypes: true }).filter((one) => one.isFile()).map((one) => join(one.parentPath ?? one.path, one.name)).sort();
const named = (file) => relative(from, file), kind = (file) => extname(file).slice(1).toLowerCase();
const PICTURES = { png: 'png', jpg: 'jpeg', jpeg: 'jpeg', webp: 'webp' }, WRITTEN = ['txt', 'log', 'json', 'md', 'csv'];
mkdirSync(to, { recursive: true });
writeFileSync(join(to, 'all.txt'), files.map((file) => `${(statSync(file).size / 1000).toFixed(0)} kB  ${named(file)}\n`).join(''));

for (const file of files.filter((one) => WRITTEN.includes(kind(one)))) {
  const words = readFileSync(file, 'utf8');
  writeFileSync(join(to, named(file).replaceAll(/[\\/]/g, '-')), words.length > 2 * WORDS ? `${words.slice(0, WORDS)}\n... ${words.length - 2 * WORDS} letters left out ...\n${words.slice(-WORDS)}` : words);
}

const pictures = files.filter((one) => PICTURES[kind(one)]);
if (pictures.length) {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: WIDE, height: 900 } });
  const safe = (words) => words.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  for (let at = 0; at < pictures.length; at += A_SHEET) {
    const shown = pictures.slice(at, at + A_SHEET).map((file) => `<figure><img src="data:image/${PICTURES[kind(file)]};base64,${readFileSync(file).toString('base64')}"><figcaption>${safe(named(file))}</figcaption></figure>`);
    await page.setContent(`<!doctype html><style>body{margin:6px;background:#ddd;font:13px sans-serif;columns:${Math.min(ACROSS, shown.length)};column-gap:6px}figure{margin:0 0 8px;break-inside:avoid}img{display:block;width:100%;max-height:900px;object-fit:contain;object-position:top}</style>${shown.join('')}`);
    await page.screenshot({ path: join(to, `sheet-${1 + at / A_SHEET}.jpg`), type: 'jpeg', quality: 60, fullPage: true });
  }
  await browser.close();
}
console.log(`${files.length} files from ${basename(from)}, ${(files.reduce((sum, file) => sum + statSync(file).size, 0) / 1e6).toFixed(1)} MB; small, ${(readdirSync(to).reduce((sum, file) => sum + statSync(join(to, file)).size, 0) / 1e6).toFixed(1)} MB`);
