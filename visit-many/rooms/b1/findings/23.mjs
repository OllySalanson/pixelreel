// The 21st logo tried in a day is answered "Try again in a minute", though none is looked at until tomorrow. Needs no browser: the site's own Endings and look, with a stand-in for Claude, as the site here has no limit of its own on looks.
import { createRequire } from 'node:module';
const from = '/srv/pixelreel/service/', { createFitLook } = await import(`${from}fit.mjs`), { Endings } = await import(`${from}ending.mjs`), { MemoryDb } = await import(`${from}db.mjs`);
const { createCanvas } = createRequire('/srv/pixelreel/package.json')('@napi-rs/canvas');
let asked = 0, now = Date.UTC(2026, 11, 24, 9);
const yes = { content: [{ type: 'text', text: '{"fit":true}' }, { type: 'tool_use', name: 'say', input: { fit: true } }], usage: { input_tokens: 1, output_tokens: 1 }, stop_reason: 'end_turn', parsed_output: { fit: true } };
const answer = async () => { asked++; return yes; }, client = { messages: { create: answer, parse: answer }, beta: { messages: { create: answer, parse: answer } } };
const endings = new Endings({ db: new MemoryDb(), fit: createFitLook({ client, now: () => now }) }), said = [];
for (let i = 0; i < 22; i++) {
  const c = createCanvas(64, 32), g = c.getContext('2d'); g.fillStyle = `rgb(${i * 9},80,120)`; g.fillRect(4, 4, 50, 20);
  said.push(await endings.set('a'.repeat(32), { name: 'Jo', web: '', logo: c.toBuffer('image/png').toString('base64') }).then(() => 'saved', (err) => err.message));
}
now += 3 * 3_600_000;
console.log(`logos looked at: ${asked}; the 20th: ${said[19]}; the 21st: ${said[20]}`);
const bad = said[19] === 'saved' && /try again in a minute/i.test(said[20]);
process.exitCode = bad ? 1 : 0;
console.log(bad ? 'STILL THERE: past the day\'s 20 logos, "Try again in a minute" is said until midnight' : said[19] === 'saved' ? 'GONE' : `could not be tried: ${said[0]}`);
