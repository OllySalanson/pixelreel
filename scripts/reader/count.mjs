// node scripts/reader/count.mjs <pages.json>... [photos=2] [show=<folder>] [numbers=say]: how well the black pen finds whose letter it is (site/js/whose.js, reader.js), on made-up letters photographed
// (photo.mjs). Each page is { from, font, items } (test/fixtures/letters.json), its lines marked theirs, dear or body, and with a list of its `numbers` that are theirs, where it has one; numbers=say says each line a number was covered on. Count it on pages nobody here has read before changing a rule for one of them.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readerOf } from '../../site/js/reader.js';
import { whoseLetter } from '../../site/js/whose.js';
import { createCanvas, drawPage, FONTS, photograph } from './photo.mjs';

const given = process.argv.slice(2), told = (name, none) => given.find((one) => one.startsWith(`${name}=`))?.slice(name.length + 1) ?? none;
const files = given.filter((one) => !one.includes('=')), photos = Number(told('photos', '2')), show = told('show', null), saying = told('numbers', null);
if (!files.length) { console.error('Say which pages: node scripts/reader/count.mjs test/fixtures/letters.json'); process.exit(1); }
const numbers = readFileSync(new URL('../../site/art/reader.bin', import.meta.url)), read = readerOf(numbers.buffer.slice(numbers.byteOffset, numbers.byteOffset + numbers.length));
const NOT_NAMED = /^\S+ (?:the |registered |pet |vehicle )?(?:occupier|parent|sir|madam|customer|resident|tenant|keeper|owner|colleague|member|friend|neighbour)/i;
const inside = ([x, y], bar) => bar.every(([ax, ay], i) => { const [bx, by] = bar[(i + 1) % 4]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0; });
/** How much of a line, its four corners `quad`, is under the bars, 0 to 1. */
function covered(quad, bars) {
  let on = 0, all = 0;
  for (let a = 0.02; a < 1; a += 0.04) for (const b of [0.3, 0.5, 0.7]) {
    const at = [0, 1].map((i) => { const top = quad[0][i] + (quad[1][i] - quad[0][i]) * a, foot = quad[3][i] + (quad[2][i] - quad[3][i]) * a; return top + (foot - top) * b; });
    all++;
    if (bars.some((bar) => inside(at, bar))) on++;
  }
  return on / all;
}
if (show) mkdirSync(show, { recursive: true });
const sum = { photos: 0, letters: 0, name: 0, whole: 0, dears: 0, dear: 0, more: 0, numbers: 0, number: 0, ms: 0 };
for (const file of files) for (const [n, spec] of JSON.parse(readFileSync(file, 'utf8')).entries()) for (let seed = 1; seed <= photos; seed++) {
  const faces = FONTS[spec.font] ?? FONTS.sans, { photo, truth } = photograph(drawPage(spec, faces[(n + seed) % faces.length]), n * 100 + seed, { scan: seed % 4 === 0 }), from = performance.now();
  const whose = await whoseLetter(photo, read), bars = whose ? [...whose.address, ...whose.dear] : [], counted = whose?.numbers ?? [], of = (kind) => truth.filter((one) => one.kind === kind && one.line.trim());
  sum.ms += performance.now() - from; sum.photos++;
  // the name said again somewhere else is covered too, and is no fault
  const theirs = of('theirs').map(({ quad }) => covered(quad, bars)), dear = of('dear').filter(({ line }) => !NOT_NAMED.test(line)).map(({ quad }) => covered(quad, bars)), names = new Set([...of('theirs').slice(0, 1), ...of('dear')].flatMap(({ line }) => line.toLowerCase().match(/[\p{L}'-]{3,}/gu) ?? []).filter((word) => !/^(?:dear|mrs|miss|the|and)$/.test(word)));
  const its = of('body').filter(({ line }) => spec.numbers?.some((one) => line.includes(one))), bare = its.filter(({ quad }) => covered(quad, counted) < 0.2), over = of('body').filter(({ line, quad }) => !its.some((one) => one.line === line) && covered(quad, counted) > 0.1);
  sum.numbers += its.length; sum.number += its.length - bare.length;
  if (saying && whose) for (const { line, quad } of of('body')) {
    if (covered(quad, counted) > 0.1) console.log(`   ${spec.from.slice(0, 40)}: a number on "${line.slice(0, 70)}"`);
    else if (line.replace(/\D/g, '').length > 4 && !/£|\b0\d{2,4} \d{3}/.test(line)) console.log(`   ${spec.from.slice(0, 40)}: left bare "${line.slice(0, 90)}"`);
  }
  const more = of('body').filter(({ line, quad }) => covered(quad, bars) > 0.25 && !(line.toLowerCase().match(/[\p{L}'-]{3,}/gu) ?? []).some((word) => names.has(word)));
  if (theirs.length) { sum.letters++; if (theirs[0] > 0.95) sum.name++; if (Math.min(...theirs) > 0.9) sum.whole++; }
  if (dear.length) { sum.dears++; if (dear[0] > 0.85) sum.dear++; }
  if (more.length) sum.more++;
  const wrong = [theirs.length && theirs[0] <= 0.95 && 'the name', theirs.length && theirs[0] > 0.95 && Math.min(...theirs) <= 0.9 && 'part of the address', dear.length && dear[0] <= 0.85 && 'the name after Dear', ...bare.map(({ line }) => `their number on "${line.slice(0, 40)}"`), ...(spec.numbers ? over : []).map(({ line }) => `covered as a number "${line.slice(0, 40)}"`), ...more.map(({ line }) => `covered "${line.slice(0, 40)}"`)].filter(Boolean);
  if (wrong.length) console.log(`${file.split('/').at(-1)} ${n}.${seed} ${spec.from}: ${wrong.join(', ')}`);
  if (show && (wrong.length || seed === 1)) {
    const c = createCanvas(photo.width, photo.height), g = c.getContext('2d'), image = g.createImageData(photo.width, photo.height);
    image.data.set(photo.data); g.putImageData(image, 0, 0); g.fillStyle = 'rgba(17,17,17,0.72)';
    for (const bar of [...bars, ...counted]) { g.beginPath(); bar.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
    writeFileSync(`${show}/${file.split('/').at(-1).replace('.json', '')}-${n}-${seed}.jpg`, c.toBuffer('image/jpeg', 60));
  }
}
console.log(`${sum.photos} photos of ${files.length > 1 ? 'made-up pages' : 'the pages'}: the name covered on ${sum.name} of ${sum.letters}, all of the address on ${sum.whole}, the name after Dear on ${sum.dear} of ${sum.dears}, something else covered on ${sum.more},${sum.numbers ? ` ${sum.number} of their ${sum.numbers} numbers covered,` : ''} ${Math.round(sum.ms / sum.photos)} ms each`);
