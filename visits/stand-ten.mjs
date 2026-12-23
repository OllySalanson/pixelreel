#!/usr/bin/env node
// The whole site on this machine, handing back the ten reels in visits/ten/ that were written for these ten jobs,
// each to whoever asks for it by its first words. Nobody's voice is recorded: the reels play in silence.
import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { drawPicture, Reels, SPEECHIFY_NARRATORS } from '../service/reels.mjs';
import { KEPT_PER_HOUR, RateLimit } from '../service/limits.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';

const port = Number(process.argv[2]) || 8795, here = new URL('./ten/', import.meta.url);
const log = (line) => console.log(line), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const jobs = JSON.parse(await readFile(new URL('asks.json', here), 'utf8')), written = new Set((await readdir(here)).map((f) => f.replace(/\.json$/, '')));
const askedIn = (source) => [source.about, source.text, ...(source.notes ?? [])].filter(Boolean).join(' ').replace(/\s+/g, ' ');
async function writer(source, { onProgress = () => {} } = {}) {
  const asked = askedIn(source), job = jobs.find((j) => written.has(j.name) && asked.startsWith(j.notes[0].replace(/\s+/g, ' ').slice(0, 40))) ?? jobs[0];
  const reel = JSON.parse(await readFile(new URL(`${job.name}.json`, here), 'utf8'));
  for (let i = 1; i <= reel.scenes.length; i++) { onProgress({ title: reel.title, scenes: i, done: reel.scenes.slice(0, i) }); await wait(150); }
  return { ...reel, taught: job.taught ?? reel.title, general: false };
}
async function record(dir, _log, onLine) {
  const reel = JSON.parse(await readFile(join(dir, 'reel.json'), 'utf8'));
  await mkdir(join(dir, 'audio'), { recursive: true });
  reel.scenes.forEach((_, i) => onLine(i + 1, reel.scenes.length, null));
  await writeFile(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips: [] }));
}
const store = new DiskStore(await mkdtemp(join(tmpdir(), 'ten-')));
const reels = new Reels({ store, record, log, picture: drawPicture, narrators: SPEECHIFY_NARRATORS, usual: 'imogen', languages: [] });
const many = () => new RateLimit({ perHour: 1000, perDay: 10000 });
const limits = { reels: many(), videos: many(), tries: many(), kept: new RateLimit({ perHour: KEPT_PER_HOUR, perDay: Infinity }), hearing: many() };
createService({ reels, baseUrl: `http://localhost:${port}`, writer, limits, log, fresh: true, kept: {}, hearing: null, door: null, money: null, trustProxy: 0 }).listen(port, () => log(`up on ${port}`));
