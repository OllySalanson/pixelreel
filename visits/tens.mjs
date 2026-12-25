import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { figuresSaid } from '../src/figures.js';
import { asRead } from '../scripts/as-read.mjs';
const { default: reel } = await import('../answers/voice/reel.js'), lines = JSON.parse(readFileSync('visits/tens-lines.json'));
const num = (n) => { const [whole, part] = n.replace(/,/g, '').split('.'); return figuresSaid(whole) + (part ? ' point ' + [...part].map((d) => figuresSaid(d)).join(' ') : ''); };
const words = (say) => asRead(say).replace(/(?<![\d.,£$€\p{L}])(\d+(?:[.,]\d+)*)(%)?/gu, (_, n, cent) => num(n) + (cent ? ' per cent' : ''));
const pairs = lines.map((say) => [say, words(say)]);
writeFileSync('tens-pairs.json', JSON.stringify(pairs));
for (const n of [1, 2]) { mkdirSync(`tens/${n}`, { recursive: true }); writeFileSync(`tens/${n}/reel.js`, 'export default ' + JSON.stringify({ ...reel, scenes: pairs.flat().filter((s, i, all) => all.indexOf(s) === i).map((say, i) => ({ ...reel.scenes[0], title: String(i), say })) }) + ';'); }
for (const [a, b] of pairs) console.log(a, '->', b);
