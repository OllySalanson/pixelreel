// Every letter of the lab photographed once: word for word what the pen covered of the numbers, and whether any of it is a number to ring, a sum, a day or an hour that stands on the letter
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const T = process.cwd(), { drawPage, FONTS, photograph } = await import(T + '/scripts/reader/photo.mjs'), { readerOf } = await import(T + '/site/js/reader.js');
const src = readFileSync(T + '/site/js/whose.js', 'utf8'), put = '    done.set(line, [...had, [from, to]]);'; if (!src.includes(put)) throw new Error('the place has moved');
writeFileSync(T + '/site/js/whose-told.js', src.replace(put, `${put} globalThis.COVERED.push([line.text.slice(from, to), line.text]);`));
const { whoseLetter } = await import(T + '/site/js/whose-told.js'), n = readFileSync(T + '/site/art/reader.bin'), read = readerOf(n.buffer.slice(n.byteOffset, n.byteOffset + n.length));
const KINDS = { 'numbers to ring': /(?<![\d/-])(?:\(?0\d{2,4}\)?[ ]?\d{3,4}[ ]?\d{3,4}|0800 \d{4}|\+44[ \d]{10,})(?!\d)/g, sums: /£\s?\d[\d,]*(?:\.\d\d)?|(?<![\d.])\d[\d,]*\.\d\d(?![\d.])/g, days: /\b\d{1,2}(?:st|nd|rd|th)? (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*(?: \d{4})?|\b\d\d?[/.]\d\d?[/.]\d{2,4}\b/g, hours: /\b\d{1,2}(?:[.:]\d\d)? ?(?:am|pm)\b|\b\d{1,2}[.:]\d\d(?= to| -)/gi };
const all = Object.fromEntries(Object.keys(KINDS).map((kind) => [kind, 0])), plain = (text) => text.replace(/\W/g, '').toLowerCase(); let spans = 0, letters = 0; const bad = [];
for (const file of readdirSync(new URL('.', import.meta.url)).filter((one) => /^pl-s\d+\.json$/.test(one))) for (const spec of JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))) {
  const text = spec.items.filter((i) => i.lines).flatMap((i) => i.lines).join('\n'), there = {}; letters++;
  for (const [kind, of] of Object.entries(KINDS)) { there[kind] = [...text.matchAll(of)].map(([it]) => plain(it)); all[kind] += there[kind].length; }
  globalThis.COVERED = []; await whoseLetter(photograph(drawPage(spec, (FONTS[spec.font] ?? FONTS.sans)[0]), 7, { scan: false }).photo, read);
  for (const [span, line] of COVERED) { spans++; const its = plain(span); for (const kind of Object.keys(KINDS)) if (there[kind].some((one) => one.length > 3 && (its.includes(one) || (its.length > 3 && one.includes(its))))) bad.push(`${kind}: ${span} | ${line} | ${spec.from.slice(0, 40)}`); }
  console.log(`${spec.from.slice(0, 40).padEnd(40)} ${COVERED.map(([span]) => span).join(' | ')}`);
}
console.log(`LETTERS ${letters}, SPANS ${spans}, ON THEM ${JSON.stringify(all)}, UNDER THE PEN ${bad.length}`); for (const one of bad) console.log('BAD', one);
