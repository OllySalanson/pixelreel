import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { figuresSaid } from '../src/figures.js';
import { asRead } from '../scripts/as-read.mjs';
const { default: reel } = await import('../answers/voice/reel.js'), lines = JSON.parse(readFileSync('visits/years-lines.json'));
const words = (say) => asRead(say).replace(/(?<![\d.,£$€\p{L}-])(\d{1,3}(?:,\d{3})+|\d{3,4})(?![\d%\p{L}-]|[.,:]\d)/gu, (n) => figuresSaid(n));
const pairs = lines.map((say) => [say, words(say)]);
writeFileSync('years-pairs.json', JSON.stringify(pairs));
for (const n of [1, 2]) { mkdirSync(`years/${n}`, { recursive: true }); writeFileSync(`years/${n}/reel.js`, 'export default ' + JSON.stringify({ ...reel, scenes: pairs.flat().filter((s, i, all) => all.indexOf(s) === i).map((say, i) => ({ ...reel.scenes[0], title: String(i), say })) }) + ';'); }
for (const [a, b] of pairs) console.log(a, '->', b);
