// Stands in for scripts/pocket_speak.py --serve in test/voice.test.js: the same lines in and
// out, with no voice model. FAKE_VOICE says how it misbehaves: "broken" stops before it is
// ready, "dies" stops after one line, "stuck" goes quiet after one line, "refuses" answers
// every job with an error, "silence" writes half a second of real sound with nothing in it, "fills" says it is full and stops once it has spoken two other languages. Each start adds its arguments as a line to the file FAKE_VOICE_LOG names.
import { appendFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

// A stand-in, not a test: voice.mjs always starts it with --serve. A bare `node --test` runs every file under test/, this
// one too, and with no one to answer it waited for a first line for ever (12 Dec 2026): started without --serve, it stops.
if (!process.argv.includes('--serve')) process.exit(0);
const how = process.env.FAKE_VOICE ?? '';
if (process.env.FAKE_VOICE_LOG) appendFileSync(process.env.FAKE_VOICE_LOG, `${process.argv.slice(2).join(' ')}\n`);
if (how === 'broken') process.exit(3);
const say = (message) => process.stdout.write(`${JSON.stringify(message)}\n`);
/** Half a second of nothing, as a WAV file: 16,000 numbers a second, two bytes each. */
const silence = () => { const b = Buffer.alloc(44 + 16_000); b.write('RIFF', 0); b.writeUInt32LE(b.length - 8, 4); b.write('WAVEfmt ', 8); [[16, 4, 16], [20, 2, 1], [22, 2, 1], [24, 4, 16_000], [28, 4, 32_000], [32, 2, 2], [34, 2, 16], [40, 4, 16_000]].forEach(([at, bytes, n]) => b.writeUIntLE(n, at, bytes)); b.write('data', 36); return b; };
const spoken = new Set();   // the languages whose models it has "loaded"
say({ ready: true });
createInterface({ input: process.stdin }).on('line', (text) => {
  const job = JSON.parse(text);
  if (how === 'refuses') { say({ id: job.id, error: `no voice called ${job.voice}` }); return; }
  if (job.language && !spoken.has(job.language)) { spoken.add(job.language); say({ id: job.id, loaded: job.language, seconds: 0.1, holds: 1200 + 400 * spoken.size }); }
  for (const [i, line] of job.lines.entries()) {
    if (i === 1 && how === 'dies') process.exit(1);
    if (i === 1 && how === 'stuck') return;
    writeFileSync(line.wav, how === 'silence' ? silence() : `${job.voice} says${job.language ? ` in ${job.language}` : ''}: ${line.text}`);
    say({ id: job.id, wav: line.wav, seconds: line.text.length / 10 });
  }
  say({ id: job.id, done: true });
  if (how === 'fills' && spoken.size > 1) { say({ full: true, holds: 2700 }); process.exit(0); }
});
