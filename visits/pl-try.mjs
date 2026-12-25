// node try.mjs <folder> [out prefix]: how much of the name is covered, and how much of anything else
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { whoseLetter } from '../site/js/whose.js'; import { readerOf } from '../site/js/reader.js';
const bin = readFileSync('site/art/reader.bin'), read = readerOf(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
const { createCanvas, loadImage } = createRequire(process.cwd() + '/package.json')('@napi-rs/canvas');
const [folder, out] = process.argv.slice(2);
const inside = ([x, y], q) => q.every(([ax, ay], i) => { const [bx, by] = q[(i + 1) % 4]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0; });
const share = (quad, bars) => { let on = 0, all = 0; for (let a = 0.02; a < 1; a += 0.04) for (const b of [0.3, 0.5, 0.7]) { const at = [0, 1].map((i) => { const t = quad[0][i] + (quad[1][i] - quad[0][i]) * a, f = quad[3][i] + (quad[2][i] - quad[3][i]) * a; return t + (f - t) * b; }); all++; if (bars.some((bar) => inside(at, bar))) on++; } return on / all; };
let n = 0; const sum = { name: 0, whole: 0, dear: 0, dears: 0, harm: 0, ms: 0, theirs: 0 };
for (const file of readdirSync(folder).filter((one) => one.endsWith('.json')).sort()) {
  const [s, seed] = file.replace('.json', '').split('-'), spec = JSON.parse(readFileSync(`${folder}/${file}`, 'utf8')), { face, scan, truth } = spec, image = await loadImage(`${folder}/${s}-${seed}.jpg`);
  const c = createCanvas(image.width, image.height), g = c.getContext('2d'); g.drawImage(image, 0, 0); const photo = g.getImageData(0, 0, image.width, image.height);
  const at = performance.now(), whose = await whoseLetter(photo, read), ms = performance.now() - at, bars = whose ? [...whose.address, ...whose.dear] : [];
  const theirs = truth.filter((t) => t.kind === 'theirs').map((t) => share(t.quad, bars)), dear = truth.filter((t) => t.kind === 'dear' && !/^\S+ (?:the |registered |pet |vehicle )?(?:occupier|parent|sir|madam|customer|resident|tenant|keeper|owner|colleague|member)/i.test(t.line)).map((t) => share(t.quad, bars)), own = new Set(truth.filter((t) => t.kind !== 'body').flatMap((t) => t.line.toLowerCase().split(/[^a-z]+/).filter((one) => one.length > 2 && !/^(?:mrs|miss|dear|the|road|street|close|house|flat|and)$/.test(one)))), body = truth.filter((t) => t.kind === 'body' && t.line.trim() && !t.line.toLowerCase().split(/[^a-z]+/).some((one) => own.has(one))).map((t) => [t.line, share(t.quad, bars)]).filter(([, one]) => one > 0.25);
  n++; sum.ms += ms; if (theirs.length) { sum.theirs++; if (theirs[0] > 0.95) sum.name++; if (Math.min(...theirs) > 0.9) sum.whole++; } if (dear.length) { sum.dears++; if (dear[0] > 0.85) sum.dear++; } if (body.length) sum.harm++;
  const bad = (theirs.length && Math.min(...theirs) <= 0.9) || (dear.length && dear[0] <= 0.85) || body.length;
  if (bad) console.log(`${s}.${seed} ${spec.from} (${face}${scan ? ', scan' : ''}) name ${theirs.map((x) => x.toFixed(1)).join(' ') || '-'} | dear ${dear.map((x) => x.toFixed(1)).join() || '-'} | also ${body.map(([l, x]) => `"${l.slice(0, 30)}" ${x.toFixed(1)}`).join(', ') || '-'}`);
  if (out && (seed === '1' || bad)) { g.fillStyle = 'rgba(17,17,17,0.72)'; for (const bar of bars) { g.beginPath(); bar.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); } writeFileSync(`${out}-${s}-${seed}.jpg`, c.toBuffer('image/jpeg', 70)); }
}
console.log(`${n} photos: name covered ${sum.name}/${sum.theirs}, whole address ${sum.whole}/${sum.theirs}, after Dear ${sum.dear}/${sum.dears}, something else covered ${sum.harm}/${n}, ${Math.round(sum.ms / n)} ms each`);
