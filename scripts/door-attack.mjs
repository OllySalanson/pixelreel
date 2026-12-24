#!/usr/bin/env node
// The front door attacked, on this machine, at no cost: what each attack gets through, and what it could cost at most.
//   node scripts/door-attack.mjs
// The real service answers (server.mjs and door.mjs: the robot check, accounts, allowances, the free pot and the safety
// stop), with stand-ins for Cloudflare's siteverify (its test keys' ways: a solved token passes once, anything else
// fails), the writer (each reel costs --cost pence), the voice and the email, so nothing is paid for or sent. Each
// attack starts from a fresh day, its counts kept as the service keeps them (tally.mjs), so one restarts the service halfway.
// The settings are those suggested for the switch on (docs/deploy.md), each one can be
// given: --without 1/day --free 3/day --connection 40 --pot 2 --stop 10 --cost 1.
// docs/service.md, "The front door", has what it said.
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { MailBudget } from '../service/accounts.mjs';
import { MemoryDb } from '../service/db.mjs';
import { Door, doorSettings, MADE_COOKIE } from '../service/door.mjs';
import { RateLimit } from '../service/limits.mjs';
import { HOLD, Money, POUND_PER_DOLLAR } from '../service/money.mjs';
import { Reels } from '../service/reels.mjs';
import { createRobotCheck, TURNSTILE_TEST } from '../service/robot.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { Tally } from '../service/tally.mjs';

const USUAL = { without: '1/day', free: '3/day', connection: '40', pot: '2', stop: '10', cost: '1' };
const { values } = parseArgs({ options: Object.fromEntries(Object.keys(USUAL).map((name) => [name, { type: 'string' }])) });
const of = { ...USUAL, ...Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined)) };
const BASE = 'https://reels.example', BUTTON = 'abcdefghijklmnopabcdefghijklmnop';
const cost = Number(of.cost);
if (!(cost > 0)) throw new Error('--cost must be pence a reel');

const reel = JSON.parse(await readFile(new URL('../reels/gas-meter/reel.json', import.meta.url), 'utf8'));
const dir = await mkdtemp(join(tmpdir(), 'pixelreel-door-attack-'));
const say = (line) => process.stdout.write(`${line}\n`);

/** Google, as if every sign-in were a real Google account of its own (the most Continue with Google could let in): the address is the code. */
const anyGoogle = () => ({
  start: () => ({ location: 'https://accounts.google.com/', cookie: 'pixelreel_google=trip; Path=/' }),
  done: () => 'pixelreel_google=; Path=/; Max-Age=0',
  finish: async (req, query) => ({ company: 'google', sub: query.get('code'), email: `${query.get('code')}@gmail.com`, checked: true, back: '/' })
});

/** A day of the service, from nothing (its own clock, database, money, reels and counts), or started again on `db` and `counts`. */
async function freshDay(n, { db = new MemoryDb(), counts = new DiskStore(join(dir, `counts-${n}`)) } = {}) {
  const day = Date.parse('2026-12-18T00:00:00Z') + n * 86_400_000;
  const logged = [], mails = [];
  const tally = new Tally({ store: counts, now: () => day, log: (line) => logged.push(line) });
  await tally.load();
  const settings = doorSettings({
    PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: TURNSTILE_TEST.passes, PIXELREEL_TURNSTILE_SECRET: 'live-secret', PIXELREEL_DOOR_SECRET: 'an attack test secret of more than 32 letters', PIXELREEL_DOOR_DB: 'memory',
    PIXELREEL_REELS_WITHOUT_ACCOUNT: of.without, PIXELREEL_REELS_PLAN_FREE: of.free, PIXELREEL_REELS_PER_CONNECTION: of.connection, PIXELREEL_FREE_POT: of.pot, PIXELREEL_STOP: of.stop
  });
  const money = new Money({ stop: settings.stop, pot: settings.pot, db, now: () => day, log: (line) => logged.push(line) });
  let written = 0;
  // the writer, as Claude: it costs `cost` pence a reel, told as it is spent
  const writer = async (source, more = {}) => { written++; more.onCost?.(cost / POUND_PER_DOLLAR); return reel; };
  const record = async (folder) => {
    const raw = JSON.parse(await readFile(join(folder, 'reel.json'), 'utf8'));
    await mkdir(join(folder, 'audio'), { recursive: true });
    const clips = raw.scenes.map((s, i) => ({ text: s.say ?? s.caption, file: `clip${i}.mp3`, seconds: 6 }));
    await Promise.all(clips.map((c) => writeFile(join(folder, 'audio', c.file), 'ID3')));
    await writeFile(join(folder, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
  };
  const reels = new Reels({ store: new DiskStore(join(dir, `day-${n}`)), record, video: async () => {}, maxQueue: 1000, spend: (c, about) => money.spend(c, about), ended: (id) => money.end(id), now: () => day });
  // Cloudflare's siteverify as its keys behave: a token that was solved passes once, for its action; anything else fails
  const solved = new Set(), spent = new Set();
  const siteverify = async (url, { body }) => {
    const token = new URLSearchParams(body).get('response');
    if (!solved.has(token) || spent.has(token)) return Response.json({ success: false, 'error-codes': [solved.has(token) ? 'timeout-or-duplicate' : 'invalid-input-response'] });
    spent.add(token);
    return Response.json({ success: true, hostname: 'reels.example', action: token.split(':')[0] });
  };
  let solves = 0;
  const solve = (action = 'make') => { const token = `${action}:${++solves}`; solved.add(token); return token; };
  const door = new Door({
    settings, db, money, reels, baseUrl: BASE, mail: async (message) => { mails.push(message); return { id: 'm' }; }, budget: new MailBudget({ db, now: () => day }),
    robot: createRobotCheck({ secret: 'live-secret', hostname: 'reels.example', fetch: siteverify, now: () => day }), google: anyGoogle(),
    resolve: async () => [{ exchange: 'mx.example.org', priority: 10 }], tally, now: () => day
  });
  // the live service's five new reels an hour for each account, and for the browser's button; its limit for everyone
  // together in a day (PIXELREEL_TRIES_PER_DAY, 30) is left out, to show what the front door holds by itself
  const limits = { tries: new RateLimit({ perHour: 5, perDay: Infinity, tally, name: 'tries', now: () => day }) };
  const server = createService({ reels, baseUrl: BASE, limits, writer, trustProxy: true, extensions: [BUTTON], door, money, log: (line) => logged.push(line) });
  server.keepAliveTimeout = 60_000;   // a busy machine pausing this program must not close a connection its next request reuses
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const local = `http://127.0.0.1:${server.address().port}`;
  const ask = (headers = {}) => fetch(`${local}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-reel-place': 'anywhere', 'x-forwarded-for': '203.0.113.1', ...headers }, body: JSON.stringify({ about: 'how a gas meter works' }) });
  const post = (path, body, headers = {}) => fetch(`${local}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-forwarded-for': '203.0.113.1', ...headers }, body: JSON.stringify(body) });
  const settle = async () => { await server.written(); await reels.idle(); };
  const close = async () => { await settle(); server.close(); server.closeAllConnections(); await tally.stop(); };
  const google = (code, headers = {}) => fetch(`${local}/account/google/back?code=${code}`, { redirect: 'manual', headers });
  return { ask, post, google, solve, settle, close, money, mails, logged, written: () => written, settings };
}

const cookieOf = (res, name) => res.headers.getSetCookie().find((line) => line.startsWith(`${name}=`))?.split(';')[0] ?? null;
const pence = (p) => (p >= 100 ? `£${(p / 100).toFixed(2)}` : `${Math.round(p * 10) / 10}p`);
const rows = [];
let days = 0;

/** One attack on a fresh day: `run(day)` makes its requests and gives back what it tried; the row says what got through. */
async function attack(name, run, most) {
  const day = await freshDay(++days);
  const tried = await run(day);
  await day.settle();
  const sums = await day.money.sums();
  rows.push({ name, tried, begun: day.written(), mails: day.mails.length, spent: sums.spent, most: most(day.settings) });
  await day.close();
}

const connection = (settings) => settings.perConnection;
const pot = (settings) => settings.pot;

await attack('No robot check: 200 requests with no token', async ({ ask }) => {
  for (let i = 0; i < 200; i++) await ask();
  return 200;
}, () => 'nothing');

await attack('A forged or made-up token: 200 requests', async ({ ask }) => {
  for (let i = 0; i < 200; i++) await ask({ 'x-reel-check': `forged-${i}` });
  return 200;
}, () => 'nothing');

await attack('One solved token sent 50 times, at once', async ({ ask, solve }) => {
  const token = solve();
  await Promise.all(Array.from({ length: 50 }, () => ask({ 'x-reel-check': token })));
  return 50;
}, () => `one reel, ${pence(HOLD.question)} at the very most`);

await attack('Many devices on one connection (fresh cookies each, every check solved): 50', async ({ ask, solve }) => {
  for (let i = 0; i < 50; i++) await ask({ 'x-reel-check': solve() });
  return 50;
}, (s) => `${connection(s)} reels, ${pence(connection(s) * HOLD.question)} at the very most`);

await attack('One device clearing its cookies on one connection: 50', async ({ ask, solve }) => {
  let cookie = null;
  for (let i = 0; i < 50; i++) {
    const res = await ask({ 'x-reel-check': solve(), ...(cookie && i % 2 ? { cookie } : {}) });   // every other one with its cookie cleared
    cookie = cookieOf(res, MADE_COOKIE) ?? cookie;
  }
  return 50;
}, (s) => `${connection(s)} reels, ${pence(connection(s) * HOLD.question)} at the very most`);

await attack('Many connections (a botnet, every check solved): 1,000 connections, 3 each', async ({ ask, solve, settle }) => {
  for (let c = 0; c < 1000; c++) {
    let cookie = null;
    for (let i = 0; i < 3; i++) {
      const res = await ask({ 'x-reel-check': solve(), 'x-forwarded-for': `10.${(c >> 8) & 255}.${c & 255}.9`, ...(cookie ? { cookie } : {}) });
      cookie = cookieOf(res, MADE_COOKIE) ?? cookie;
    }
    if (c % 50 === 49) await settle();
  }
  return 3000;
}, (s) => `the free pot: ${pence(pot(s))}, and what reels under way held then`);

{
  // the service starts again halfway (a deploy, or after it was idle): the day's counts are where it left them
  const n = ++days, db = new MemoryDb(), counts = new DiskStore(join(dir, `counts-${n}`));
  let begun = 0;
  for (const half of [1, 2]) {
    const day = await freshDay(n, { db, counts });
    for (let i = 0; i < 25; i++) await day.ask({ 'x-reel-check': day.solve() });
    await day.settle();
    begun += day.written();
    if (half === 2) rows.push({ name: 'The service started again halfway: 25 from one connection (every check solved), a restart, 25 more', tried: 50, begun, mails: 0, spent: (await day.money.sums()).spent, most: `${day.settings.perConnection} reels: the connection's day, kept across the restart` });
    await day.close();
  }
}

await attack('The browser button\'s address forged by a script: 100 from one connection', async ({ ask }) => {
  for (let i = 0; i < 100; i++) await ask({ origin: `chrome-extension://${BUTTON}` });
  return 100;
}, () => '5 reels an hour, inside the free pot');

await attack('Throwaway email addresses: 100 sign-ups, every check solved', async ({ post, solve }) => {
  const domains = ['mailinator.com', 'guerrillamail.com', '10minutemail.com', 'yopmail.com', 'temp-mail.org'];
  for (let i = 0; i < 100; i++) await post('/account/email', { email: `bot${i}@${domains[i % domains.length]}`, check: solve('email') }, { 'x-forwarded-for': `10.1.${i}.1` });
  return 100;
}, () => 'no email sent, no account');

await attack('Sign-up emails without a robot check: 100', async ({ post }) => {
  for (let i = 0; i < 100; i++) await post('/account/email', { email: `person${i}@example.org` });
  return 100;
}, () => 'no email sent');

await attack('A burst of sign-ups from one connection: 200 addresses, every check solved', async ({ post, solve }) => {
  await Promise.all(Array.from({ length: 200 }, (_, i) => post('/account/email', { email: `person${i}@example.org`, check: solve('email') })));
  return 200;
}, () => '40 emails (a connection\'s day), nothing spent: Resend\'s free plan');

await attack('A burst of sign-ups from 500 connections, every check solved', async ({ post, solve }) => {
  for (let i = 0; i < 500; i++) await post('/account/email', { email: `person${i}@example.org`, check: solve('email') }, { 'x-forwarded-for': `10.2.${i >> 8}.${i & 255}` });
  return 500;
}, () => '95 emails (of Resend\'s free day), nothing spent; the last five are for emails about money');

await attack('Accounts made with working inboxes, each making all it may: 100 accounts', async ({ post, solve, ask, mails, settle }) => {
  for (let i = 0; i < 100; i++) {
    const at = { 'x-forwarded-for': `10.3.${i >> 8}.${i & 255}` };
    await post('/account/email', { email: `owner${i}@example.org`, check: solve('email') }, at);
    const code = /#signin=([\w.-]+)/.exec(mails.at(-1)?.text ?? '')?.[1];
    const account = code ? cookieOf(await post('/account/in', { code }, at), 'pixelreel_account') : null;
    for (let j = 0; j < 10; j++) await ask({ ...at, 'x-reel-check': solve(), ...(account ? { cookie: account } : {}) });
    if (i % 10 === 9) await settle();
  }
  return 1000;
}, (s) => `the safety stop: ${pence(s.stop)} (alarm at ${pence(s.stop * 0.75)})`);

await attack('Google accounts, as many as can be had, each making all it may: 600 accounts on 600 connections', async ({ ask, solve, settle, google }) => {
  for (let i = 0; i < 600; i++) {
    const at = { 'x-forwarded-for': `10.4.${i >> 8}.${i & 255}` };
    const back = await google(`robot${i}`, at);
    const account = cookieOf(back, 'pixelreel_account');
    for (let j = 0; j < 3; j++) await ask({ ...at, 'x-reel-check': solve(), ...(account ? { cookie: account } : {}) });
    if (i % 20 === 19) await settle();
  }
  return 1800;
}, (s) => `the safety stop: ${pence(s.stop)}, and what reels under way held then`);

say(`The front door, attacked (${of.without} without an account, ${of.free} with a free one, ${of.connection} a connection, free pot £${of.pot}, stop £${of.stop}, a reel ${pence(cost)}):\n`);
say('| Attack | Tried | Reels written | Emails sent | Spent | At most |');
say('|---|---:|---:|---:|---:|---|');
for (const row of rows) say(`| ${row.name} | ${row.tried} | ${row.begun} | ${row.mails} | ${pence(row.spent)} | ${row.most} |`);
say(`\nA reel is held at ${pence(HOLD.question)} while it is made (money.mjs, HOLD), so "at the very most" is that many held; spent is what the stand-in writer's ${pence(cost)} a reel came to.`);
say('The live limit for everyone together in a day (PIXELREEL_TRIES_PER_DAY) was left out, as it is with the door on and a safety stop set.');
await rm(dir, { recursive: true, force: true });
