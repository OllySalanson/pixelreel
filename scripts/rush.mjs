#!/usr/bin/env node
// A rush of visitors on this machine, at no cost: how many are turned away, and how long each waits.
//   node scripts/rush.mjs                         200 new reels asked for over an hour, played in three minutes
//   node scripts/rush.mjs --reels 25 --over 10    25 visitors inside ten seconds
// The real service answers (server.mjs, reels.mjs: its queue, its store on disk, its pages), with stand-ins that only
// wait in place of whoever writes, reads, looks at and draws a reel, so nothing is paid for and the processor is
// hardly used. Every wait is cut by --speed (20: an hour takes three minutes), and the times it prints are put back.
// What it cannot show is how fast a processor draws: time one reel with `npm run video`, and give the answer to --video.
//   --reels 200      how many new reels are asked for
//   --over 3600      over how many seconds, evenly but for chance
//   --send 0.3       the share of visitors who ask for the video, once they have watched the reel
//   --peter 0        the share read by Peter, on this machine; the rest are read by Speechify, somewhere else
//   --write 15       seconds a reel takes to write        --critic 15      seconds the critic takes to look
//   --line 1.2       seconds Speechify takes over a line  --peter-line 4.5 seconds Peter takes over one
//   --video 24       seconds a video takes to draw         --videos-at-once 1  as a bigger machine draws more (videosAtOnce)
// docs/service.md, "A rush of visitors", has what it said.
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { Reels, SPEECHIFY_NARRATORS } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';

const USUAL = { reels: 200, over: 3600, send: 0.3, peter: 0, write: 15, critic: 15, line: 1.2, 'peter-line': 4.5, video: 24, 'videos-at-once': 1, speed: 20 };
const { values } = parseArgs({ options: Object.fromEntries(Object.keys(USUAL).map((name) => [name, { type: 'string' }])) });
const of = Object.fromEntries(Object.entries(USUAL).map(([name, usual]) => [name, values[name] === undefined ? usual : Number(values[name])]));
for (const [name, value] of Object.entries(of)) if (!(value >= 0)) throw new Error(`--${name} must be a number`);

const sleep = (seconds) => new Promise((ok) => { setTimeout(ok, (seconds * 1000) / of.speed); });
const began = performance.now(), clock = () => ((performance.now() - began) / 1000) * of.speed;   // the rush's own seconds
/** The same chances every time, so that two runs can be set side by side. */
let seed = 7;
const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const reel = JSON.parse(await readFile(new URL('../reels/gas-meter/reel.json', import.meta.url), 'utf8'));
const PLAYS = 45;   // seconds a reel lasts, as most of the website's do
const told = { atOnce: 0, peters: 0, videos: 0 };
let reading = 0, peters = 0;

/** A question whose reel is kept ready, pressed all through the rush. */
const KEPT = 'Why is the sky blue?';

async function writer(source, { onProgress = () => {} } = {}) {
  await sleep(of.write / 2);
  onProgress({ title: reel.title, scenes: 1, done: reel.scenes.slice(0, 1) });
  await sleep(of.write / 2);
  return { ...reel, ...(source.notes[0] === KEPT ? { general: true } : {}) };
}

async function record(dir, _log, onLine, { voice = null } = {}) {
  const here = voice?.engine !== 'speechify', { scenes } = JSON.parse(await readFile(join(dir, 'reel.json'), 'utf8'));
  told.atOnce = Math.max(told.atOnce, ++reading);
  if (here) told.peters = Math.max(told.peters, ++peters);
  await mkdir(join(dir, 'audio'), { recursive: true });
  const clips = [];
  for (const [i, scene] of scenes.entries()) {
    await sleep(here ? of['peter-line'] : of.line);
    const clip = { text: scene.say ?? scene.caption, file: `${String(i).padStart(16, '0')}.mp3`, seconds: PLAYS / scenes.length };
    await writeFile(join(dir, 'audio', clip.file), 'a line');
    clips.push(clip);
    onLine(i + 1, scenes.length, clip);
  }
  await writeFile(join(dir, 'audio', 'manifest.json'), JSON.stringify({ ...(voice ?? { engine: 'pocket', voice: 'peter_yearsley' }), clips }));
  reading--;
  if (here) peters--;
}

async function video(_dir, out, progress = () => {}) {
  for (let i = 0; i < 4; i++) { progress(i / 4); await sleep(of.video / 4); }
  await writeFile(out, 'a video');
  told.videos++;
}

const data = await mkdtemp(join(tmpdir(), 'pixelreel-rush-')), baseUrl = 'http://rush.example';
const reels = new Reels({ store: new DiskStore(data), record, video, picture: async () => 'a picture', critic: async () => { await sleep(of.critic); return null; }, wait: (ms) => sleep(ms / 1000), narrators: SPEECHIFY_NARRATORS, usual: 'imogen', atOnce: { video: of['videos-at-once'] } });
const server = createService({ reels, baseUrl, writer, kept: { typed: true } });
await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
const at = `http://127.0.0.1:${server.address().port}`;
const post = (path, body = {}) => fetch(at + path, { method: 'POST', headers: { origin: baseUrl, 'content-type': 'application/json', 'x-reel-place': 'GB' }, body: JSON.stringify(body) });

/** One visitor: asks for a reel, waits on its page, watches it, and perhaps asks for its video. */
async function visit(n, comes) {
  await sleep(comes);
  const asked = clock(), peter = chance() < of.peter, sends = chance() < of.send, seen = { asked };
  const res = await post('/try', { notes: [`Why is number ${n} the best?`], narrator: peter ? 'peter' : 'imogen' }), answer = await res.json();
  if (!answer.id) return { ...seen, away: answer.error };
  const play = async () => (await fetch(`${at}/r/${answer.id}/play.json`)).json();
  const until = async (so) => { for (;;) { const now = await play(); if (now.state === 'failed') throw new Error(now.error); if (so(now)) return clock(); await sleep(3); } };
  seen.plays = await until((now) => now.playable || now.state === 'ready') - asked;
  seen.whole = await until((now) => now.state === 'ready') - asked;
  if (!sends) return seen;
  await sleep(PLAYS);
  const wants = clock();
  await post(`/r/${answer.id}/video`);
  seen.video = await until((now) => now.video) - wants;
  return seen;
}

// one reel kept ready before the rush begins, and pressed every minute of it: how long that takes, in real time
await post('/try', { notes: [KEPT] });
await server.kept();
const presses = [];
let over = false;
const pressing = (async () => {
  while (!over) {
    const pressed = performance.now(), given = await (await post('/try', { notes: [KEPT] })).json();
    const play = await (await fetch(`${at}/r/${given.id}/play.json`)).json();
    presses.push({ ms: performance.now() - pressed, ready: play.state === 'ready' });
    await sleep(60);
  }
})();

const visits = await Promise.all(Array.from({ length: of.reels }, (_, n) => visit(n, (n + chance()) * (of.over / of.reels))));
over = true;
await pressing;
const inAll = (some, part) => { const sorted = [...some].sort((a, b) => a - b); return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * part))]; };
const said = (what, some) => console.log(`${what.padEnd(30)}${some.length ? `${Math.round(inAll(some, 0.5))} s for most, ${Math.round(inAll(some, 0.95))} s for 95 in 100, ${Math.round(inAll(some, 1))} s at worst (${some.length})` : 'none'}`);
const away = visits.filter((one) => one.away), got = (name) => visits.map((one) => one[name]).filter((time) => time !== undefined);
console.log(`${of.reels} new reels asked for in ${of.over} seconds, ${Math.round(of.send * 100)} in 100 videos asked for, each ${of.video} s to draw`);
console.log(`${'turned away'.padEnd(30)}${away.length}${away.length ? `, the first after ${visits.filter((one) => !one.away && one.asked < away[0].asked).length} were let in: "${away[0].away}"` : ''}`);
said('could be played after', got('plays'));
said('whole after', got('whole'));
const videos = got('video');
said('video, from asking', videos);
if (videos.length) console.log(`${'videos within five minutes'.padEnd(30)}${Math.round((100 * videos.filter((time) => time <= 300).length) / videos.length)} in 100`);
console.log(`${'a reel kept ready'.padEnd(30)}${presses.every((one) => one.ready) ? 'played at once' : 'WAITED'} every time of ${presses.length}, ${Math.round(inAll(presses.map((one) => one.ms), 1))} real ms at most`);
console.log(`${'read at once, at most'.padEnd(30)}${told.atOnce} (by Peter: ${told.peters})`);
server.close();
server.closeAllConnections();
if (!videos.length || told.videos < of.reels - away.length) console.log(`${'videos made by the end'.padEnd(30)}${told.videos}`);
await reels.stop();
await rm(data, { recursive: true, force: true });
process.exit(0);
