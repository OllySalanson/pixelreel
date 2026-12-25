// The day book: a line for every reel made, and each day's summary for the admin. Kept under
// daybook/<day>/<id>.json in the reels' store, apart from the reels, so it outlives them. It
// keeps no more than the summary needs: a reel's title cut to a few words, its topic (one of
// TOPICS), how many scenes and of what kind, which drawings it used, what it wished the
// library had, what the critic made of it, how many web searches its writer made, which
// are paid for one by one, and, for a typed question, whether it was given a kept reel for the
// same words or for a question that meant the same, and what checking that cost (alike.mjs).
// And, for a reel the website wrote (since 17 Dec 2026; writerOf), which model wrote it, what writing it cost, and which
// writer gave it up first and why, if one did (writeChecked in writer.mjs).
// And where it was made from (since 16 Dec 2026; madeOf): which way it was asked for, and the visitor's country or UK
// nation as the reel used it, never an address. Never what was said, a caption, a label, or anything the visitor gave.
import { CAST } from '../src/stage.js';

/** The folder in the store. */
export const DAYBOOK = 'daybook';

/**
 * What a reel can be about, as its writer says (the topic in make_reel and the website's
 * writer): a few broad words, so that the admin can see what people make reels about, here and in
 * Google Analytics (site/js/count.js), and never anything a visitor wrote.
 */
export const TOPICS = ['bills', 'money', 'health', 'cooking', 'tech help', 'school', 'work', 'home', 'family', 'letters and forms', 'law', 'travel', 'science', 'nature', 'weather', 'history', 'news', 'sport', 'hobbies', 'pixel reel', 'other'];

/**
 * The topics somebody may act on to their cost: their health, money or rights. A paper about one is always written by Claude
 * (writer.mjs): tried with 14 made-up papers on 18 Dec 2026 (docs/service.md, "Photos, documents and pasted letters"), another
 * writer got a tablet limit, a pension age and a tenancy's rule on subletting wrong, which Claude did not. And a reel's page
 * says who to ring, and that nothing has checked it yet (official.mjs).
 */
export const CAREFUL = ['health', 'money', 'bills', 'law'];

/** A reel's topic, as one of TOPICS: anything else is "other", and none at all null. */
export const topicOf = (topic) => (topic === undefined || topic === null || topic === '' ? null : TOPICS.includes(String(topic).trim().toLowerCase()) ? String(topic).trim().toLowerCase() : 'other');

/** The drawings a reel was missing, from its line in the day book: what it wished for, drew by hand, or the critic wished for. */
export const gapsOf = (entry) => [...new Set([...entry.wishes, ...entry.own, ...(entry.critic?.wishes ?? [])])];

/** The day a time falls on, as YYYY-MM-DD (UTC). */
export const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);

/** A name as the day book keeps it: lower case, plain letters and spaces, short. Null for anything else. */
export function plainName(text) {
  const name = String(text ?? '').trim().toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ');
  return name && name.length <= 40 && /^[\p{L}\p{N} ']+$/u.test(name) ? name : null;
}

/**
 * The ways a reel is asked for: the website's box (/try), Claude's connector (make_reel), the
 * Pixel Reel button in a browser's toolbar (extension/), the site's own things to try, kept
 * ready (npm run ready -- make, makeKept in server.mjs), and a better one the service makes for itself
 * in place of a weak saved one (makeBetter in server.mjs).
 */
export const WAYS = ['website', 'connector', 'browser button', 'examples', 'saved'];

/** The reel a release makes to check that one can be made (scripts/live-check.mjs), by its title. */
export const CHECK_TITLE = 'Live check';

/**
 * Whether reel `entry` (its line in the day book) is the site's own or its owner's, which nobody else asked for: one the service made for
 * itself, a release's check, or one the owner made signed in (`ours`: Owner.asks, owner.mjs). What the owner is told leaves these out.
 */
export const isOurs = (entry) => entry.ours === true || ['examples', 'saved'].includes(entry.way) || entry.title === CHECK_TITLE;

/**
 * Where a reel was made from, as its status and the day book keep it: { way, place }, and `ours` where the site's owner made it. `way` is
 * one of WAYS, else 'unknown'; `place` the country (GB, US) or UK nation (GB-SCT) the reel
 * answered for (whereOf in try.mjs), else 'unknown', for a visitor who chose Anywhere or whose
 * browser said nothing, and for every reel made through Claude, which is told no place.
 */
export function madeOf(made) {
  const way = WAYS.includes(made?.way) ? made.way : 'unknown';
  const place = typeof made?.place === 'string' && /^[A-Z]{2}(-[A-Z]{3})?$/.test(made.place) ? made.place : 'unknown';
  return { way, place, ...(made?.ours === true ? { ours: true } : {}) };
}

/** What a web search costs at most, in US cents: $10 for 1,000, besides the tokens of what it finds (SEARCHER in writer.mjs). One made for another writer is about half as much, and is in what its reel's writing cost (lookup.mjs). */
export const SEARCH_CENTS = 1;

/**
 * What the day book keeps of a reel (reel.json, parsed): never its words. `searches` is how many web searches its writer made.
 * `kept` is how a typed question was matched to a kept reel, { match: 'same words' or 'same meaning', cents }, where `cents`
 * is what checking its meaning cost: on a reel made because no kept one meant the same, `kept` is { cents } alone. `made` is
 * where it was made from (madeOf): kept as `way` and `place`. `writer` is who wrote it, for the website (writerOf).
 */
export function entryOf(raw, { how = 'connector', wishes = [], topic = null, searches = 0, kept = null, made = null, writer = null } = {}) {
  const kinds = {}, things = new Set(), own = new Set();
  for (const scene of raw.scenes ?? []) {
    const p = scene.picture, kind = p?.type ?? 'card';
    kinds[kind] = (kinds[kind] ?? 0) + 1;
    if (kind !== 'stage') continue;
    for (const th of p.things ?? []) {
      if (Array.isArray(th.rows)) { const n = plainName(th.id); if (n) own.add(n); } else if (typeof th.is === 'string' && !CAST.includes(th.is)) things.add(th.is);
    }
  }
  const title = String(raw.title ?? '').split(/\s+/).slice(0, 6).join(' ').slice(0, 60);
  return {
    title, how, topic: topicOf(topic) ?? 'unknown', scenes: (raw.scenes ?? []).length, kinds, things: [...things].sort(), own: [...own].sort(),
    wishes: [...new Set((Array.isArray(wishes) ? wishes : []).map(plainName).filter(Boolean))].slice(0, 5),
    ...(made ? madeOf(made) : {}),
    ...(searches > 0 ? { searches } : {}),
    ...(keptOf(kept) ? { kept: keptOf(kept) } : {}),
    ...(writerOf(writer) ? { writer: writerOf(writer) } : {})
  };
}

/** Line `entry` with nothing of what its reel is about, only that one was made: all that is kept of somebody's own trouble, or of what nobody has said yet is not (Reels.bookNew), and not why one writer gave it up either, which says that too; a release's own check is still known as one (isOurs). */
export const unnamed = (entry) => ({ ...entry, title: entry.title === CHECK_TITLE ? CHECK_TITLE : '', topic: 'other', things: [], own: [], wishes: [], ...(entry.critic ? { critic: { ...entry.critic, wishes: [] } } : {}), ...(entry.writer?.from ? { writer: { ...entry.writer, from: { ...entry.writer.from, why: '' } } } : {}) });

/** A model's name, as the day book keeps one: its own id, letters, digits and . / - only. Null for anything else. */
const modelOf = (model) => (typeof model === 'string' && /^[a-z0-9][a-z0-9./-]{0,60}$/i.test(model) ? model : null);

/**
 * Who wrote a reel, as the day book keeps it: { model, cents, from }, the model that wrote it, what writing it cost in US
 * cents (every writer's reply for it), and `from` the model that gave it up first and why in a few words (writeChecked in
 * writer.mjs), only if one did. Null if no model is named.
 */
export function writerOf(writer) {
  const model = modelOf(writer?.model);
  if (!model) return null;
  const cents = Number(writer.cents) > 0 ? Number(Number(writer.cents).toFixed(4)) : 0;
  const from = modelOf(writer.from?.model) ? { model: writer.from.model, why: String(writer.from.why ?? '').slice(0, 120) } : null;
  return { model, cents, ...(from ? { from } : {}) };
}

/** A model as the summary calls it: "Claude Sonnet", "Muse Ember"; any other by its own id. */
export const writerName = (model) => ({ 'claude-sonnet-5-6': 'Claude Sonnet', 'claude-sonnet-5-5': 'Claude Sonnet', 'claude-haiku-5-5': 'Claude Haiku', 'claude-opus-5-5': 'Claude Opus', 'claude-fable-5-2': 'Claude Fable', 'meta/muse-ember-1.1': 'Muse Ember' })[model] ?? model;

/**
 * Who wrote the reels of `entries`, for a day's summary: { reels, cents, handed, by }, how many reels say who wrote them,
 * what all their writing cost, how many were given up by one writer and written by another, and `by`, a list of
 * { name, reels, cents } most first.
 */
export function writersOf(entries) {
  const by = new Map();
  let reels = 0, cents = 0, handed = 0;
  for (const e of entries) {
    if (!e.writer) continue;
    reels++;
    cents += e.writer.cents ?? 0;
    if (e.writer.from) handed++;
    const name = writerName(e.writer.model), one = by.get(name) ?? { name, reels: 0, cents: 0 };
    one.reels++;
    one.cents += e.writer.cents ?? 0;
    by.set(name, one);
  }
  return { reels, cents: Number(cents.toFixed(4)), handed, by: [...by.values()].map((w) => ({ ...w, cents: Number(w.cents.toFixed(4)) })).sort((a, b) => b.reels - a.reels || a.name.localeCompare(b.name)) };
}

/** How a reel was matched to a kept one, as the day book keeps it: { match, cents }, each only if known. Null if neither. */
function keptOf(kept) {
  const match = ['same words', 'same meaning'].includes(kept?.match) ? kept.match : null, cents = Number(kept?.cents) > 0 ? Number(Number(kept.cents).toFixed(4)) : 0;
  return match || cents ? { ...(match ? { match } : {}), ...(cents ? { cents } : {}) } : null;
}

/** Whether a reel had the right drawings: nothing wished for, nothing drawn by hand, and nothing the critic found that it could not mend. */
export const hadRight = (entry) => !entry.wishes.length && !entry.own.length && !(entry.critic && entry.critic.faults && !entry.critic.mended);

/** Every entry for `day` in `store`. */
export async function entriesFor(store, day) {
  const keys = await store.list(`${DAYBOOK}/${day}`);
  const entries = await Promise.all(keys.filter((k) => k.endsWith('.json')).map(async (k) => { try { return JSON.parse(await store.get(k)); } catch { return null; } }));
  return entries.filter(Boolean).sort((a, b) => String(a.at).localeCompare(String(b.at)));
}

/** The drawings wished for, most wanted first: from the wishes, the things drawn by hand, and the critic's. */
export function wanted(entries) {
  const count = new Map();
  for (const e of entries) for (const name of gapsOf(e)) count.set(name, (count.get(name) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name, reels]) => ({ name, reels }));
}

/** How many reels were about each topic, most first. An entry from before topics were kept is "unknown". */
export function topicsOf(entries) {
  const count = new Map();
  for (const e of entries) count.set(e.topic ?? 'unknown', (count.get(e.topic ?? 'unknown') ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([topic, reels]) => ({ topic, reels }));
}

/**
 * Where the reels of `entries` were made from (madeOf): { reels, before, places, ways }, `places` and `ways` each a list of
 * { name, reels }, most first. `before` is how many were made before that was kept (16 Dec 2026), which neither counts.
 */
export function whereFrom(entries) {
  const places = new Map(), ways = new Map();
  let before = 0;
  for (const e of entries) {
    if (!e.way) { before++; continue; }
    const { way, place } = madeOf(e);
    places.set(place, (places.get(place) ?? 0) + 1);
    ways.set(way, (ways.get(way) ?? 0) + 1);
  }
  const most = (count) => [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name, reels]) => ({ name, reels }));
  return { reels: entries.length, before, places: most(places), ways: most(ways) };
}

/** A day's summary: how many reels, what about, which had the right drawings, the web searches made for them, and the drawings to make. */
export const daySummary = async (store, day) => summaryOf(await entriesFor(store, day), day);

/** The same of `entries`, whichever they are. */
export function summaryOf(entries, day) {
  return {
    day,
    reels: entries.length,
    right: entries.filter(hadRight).length,
    stages: entries.reduce((n, e) => n + (e.kinds.stage ?? 0), 0),
    scenes: entries.reduce((n, e) => n + e.scenes, 0),
    topics: topicsOf(entries),
    searches: entries.reduce((n, e) => n + (e.searches ?? 0), 0),
    // given a kept reel at once, for the same words or for a question that meant the same; and the checks of meaning, and their cost
    kept: entries.filter((e) => e.kept?.match).length,
    alike: entries.filter((e) => e.kept?.match === 'same meaning').length,
    checks: entries.filter((e) => e.kept?.cents).length,
    checkCents: Number(entries.reduce((n, e) => n + (e.kept?.cents ?? 0), 0).toFixed(4)),
    writers: writersOf(entries),
    each: entries.map((e) => ({ title: e.title, how: e.how, topic: e.topic ?? 'unknown', scenes: e.scenes, stages: e.kinds.stage ?? 0, right: hadRight(e), critic: e.critic ?? null, gaps: gapsOf(e), searches: e.searches ?? 0, ...(e.kept ? { kept: e.kept } : {}), ...(e.writer ? { writer: e.writer } : {}) })),
    wanted: wanted(entries)
  };
}

/** The drawings wanted over the `days` days up to and including `day`, most wanted first. */
export async function wantedOver(store, day, days = 7) {
  const all = [];
  for (let i = 0; i < days; i++) all.push(...(await entriesFor(store, dayOf(Date.parse(day) - i * 86400000))));
  return { from: dayOf(Date.parse(day) - (days - 1) * 86400000), to: day, reels: all.length, wanted: wanted(all) };
}

/** "1 scene" or "3 scenes". */
const many = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** "1 web search" or "2 web searches". */
const searched = (count) => `${count} web ${count === 1 ? 'search' : 'searches'}`;

/** What a day's web searches cost, in words: "about 3 cents". */
const searchCost = (count) => `about ${many(count * SEARCH_CENTS, 'cent')}`;

/** What a day's checks of meaning cost, in words: "about 0.05 cents", or "less than a hundredth of a cent". */
const checkCost = (cents) => (cents < 0.01 ? 'less than a hundredth of a cent' : `about ${cents.toFixed(2)} cents`);

/** A day's reels given from a kept copy, and its checks of meaning, in one line: null if there were none. */
function keptLine(s) {
  if (!s.kept && !s.checks) return null;
  const given = s.kept ? `${many(s.kept, 'reel')} given at once from a kept copy${s.alike ? `, ${s.alike} of them for a question that meant the same` : ''}` : 'No reel given from a kept copy';
  return `${given}. ${s.checks ? `${s.checks} ${s.checks === 1 ? 'check' : 'checks'} of meaning, ${checkCost(s.checkCents)}.` : 'No checks of meaning.'}`;
}

/** What writing cost, in words: "about 0.40 cents", or "less than a hundredth of a cent". */
const writeCost = (cents) => (cents < 0.01 ? 'less than a hundredth of a cent' : `about ${cents.toFixed(2)} cents`);

/** Who wrote a day's reels on the website, in one line: null if none says. */
function writersLine(s) {
  const w = s.writers;
  if (!w?.reels) return null;
  return `Written by ${w.by.map((one) => `${one.name} ${one.reels}`).join(', ')}${w.handed ? ` (${w.handed} handed to another writer)` : ''}; the writing cost ${writeCost(w.cents)}.`;
}

/** Who wrote one reel, for its line: "by Muse Ember, 0.10 cents", and who gave it up. Empty if it does not say. */
const wroteIt = (e) => (e.writer ? `, written by ${writerName(e.writer.model)}${e.writer.from ? ` after ${writerName(e.writer.from.model)} gave up${e.writer.from.why ? ` (${e.writer.from.why})` : ''}` : ''}, ${writeCost(e.writer.cents)}` : '');

/** How a day's reels went, in plain words, a line each, naming none of them. */
export const summaryLines = (s) => (s.reels ? [
  `${s.right} of ${s.reels} had the right drawings.`,
  ...(s.searches ? [`${searched(s.searches)}, ${searchCost(s.searches)}.`] : []),
  ...(keptLine(s) ? [keptLine(s)] : []),
  ...(writersLine(s) ? [writersLine(s)] : [])
] : []);

/** A day's summary in plain words, for an email. */
export function summaryText(s) {
  if (!s.reels) return `Pixel Reel, ${s.day}: no reels were made.`;
  const [right, ...more] = summaryLines(s);
  const lines = [
    `Pixel Reel, ${s.day}: ${many(s.reels, 'reel')} made, ${many(s.scenes, 'scene')}, ${s.stages} of them a stage.`,
    right,
    `About: ${s.topics.map((t) => `${t.topic} ${t.reels}`).join(', ')}.`,
    ...more,
    '',
    ...s.each.map((e) => `- ${e.title} (${e.topic}, ${many(e.scenes, 'scene')}, ${many(e.stages, 'stage')}, by ${e.how}${e.kept?.match ? `, for the ${e.kept.match}` : ''}${e.searches ? `, ${searched(e.searches)}` : ''}${wroteIt(e)}): ${e.right ? 'the right drawings' : `missing ${e.gaps.join(', ') || 'drawings the critic could not mend'}`}${e.critic?.faults ? `; the critic found ${e.critic.faults} fault${e.critic.faults === 1 ? '' : 's'}${e.critic.mended ? ' and mended them' : ''}` : ''}.`)
  ];
  if (s.wanted.length) lines.push('', 'Drawings to make, most wanted first:', ...s.wanted.map((w) => `- ${w.name} (${w.reels} reel${w.reels === 1 ? '' : 's'})`));
  return lines.join('\n');
}

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

/** A day's summary as one plain page: big numbers, one line a reel, and the drawings to make. */
export function summaryHtml(s) {
  return `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Pixel Reel, ${esc(s.day)}</title>
<style>
  body { margin: 0; background: #0d1b2a; color: #ebeac5; font: 18px/1.5 Verdana, 'DejaVu Sans', sans-serif; }
  main { max-width: 760px; margin: 0 auto; padding: 24px 16px 48px; }
  h1 { color: #ffcc4d; font-size: 28px; margin: 0 0 16px; }
  h2 { color: #ffcc4d; font-size: 20px; margin: 28px 0 8px; }
  .big { display: flex; gap: 24px; flex-wrap: wrap; }
  .big div { background: #13203a; border: 2px solid #24476b; border-radius: 6px; padding: 10px 16px; }
  .big b { display: block; font-size: 32px; color: #ffcc4d; }
  ul { padding-left: 20px; } li { margin: 4px 0; }
  .ok { color: #55d6be; } .gap { color: #ff8c2a; }
</style></head><body><main>
<h1>Pixel Reel, ${esc(s.day)}</h1>
<div class="big"><div><b>${s.reels}</b>${s.reels === 1 ? 'reel' : 'reels'}</div><div><b>${s.right}</b>right drawings</div><div><b>${s.stages}</b>${s.stages === 1 ? 'stage' : 'stages'} of ${many(s.scenes, 'scene')}</div>${s.searches ? `<div><b>${s.searches}</b>web ${s.searches === 1 ? 'search' : 'searches'}, ${searchCost(s.searches)}</div>` : ''}${s.kept ? `<div><b>${s.kept}</b>from a kept copy${s.alike ? `, ${s.alike} by meaning` : ''}</div>` : ''}</div>
${s.checks ? `<p>${s.checks} ${s.checks === 1 ? 'check' : 'checks'} of meaning, ${checkCost(s.checkCents)}.</p>` : ''}
${writersLine(s) ? `<p>${esc(writersLine(s))}</p>` : ''}
${s.reels ? `<h2>What about</h2>\n<ul>${s.topics.map((t) => `<li>${esc(t.topic)} <small>(${t.reels} reel${t.reels === 1 ? '' : 's'})</small></li>`).join('')}</ul>\n` : ''}${s.reels ? `<h2>Each reel</h2>\n<ul>${s.each.map((e) => `<li>${esc(e.title)} <small>(${esc(e.topic)}, ${many(e.scenes, 'scene')}, ${many(e.stages, 'stage')}, by ${esc(e.how)}${e.kept?.match ? `, for the ${esc(e.kept.match)}` : ''}${e.searches ? `, ${searched(e.searches)}` : ''}${esc(wroteIt(e))})</small>: ${e.right ? '<span class="ok">the right drawings</span>' : `<span class="gap">missing ${esc(e.gaps.join(', ') || 'drawings the critic could not mend')}</span>`}</li>`).join('')}</ul>` : '<p>No reels were made.</p>'}
${s.wanted.length ? `<h2>Drawings to make</h2>\n<ul>${s.wanted.map((w) => `<li>${esc(w.name)} <small>(${w.reels} reel${w.reels === 1 ? '' : 's'})</small></li>`).join('')}</ul>` : ''}
</main></body></html>
`;
}

/** True when the request carries the admin key as `Authorization: Bearer <key>`; never from the address, which is kept in logs. */
function admitted(req, key) {
  const given = /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1] ?? '';
  if (!key || given.length !== key.length) return false;
  let differ = 0;
  for (let i = 0; i < key.length; i++) differ |= key.charCodeAt(i) ^ given.charCodeAt(i);
  return differ === 0;
}

/** What to set so the summary can be emailed, when it cannot. */
export const NO_MAIL = 'No email can be sent: set PIXELREEL_RESEND_KEY and PIXELREEL_BOTTLE_MAIL_FROM (a Resend account with pixelreel.pro as its sending domain), and PIXELREEL_BOTTLE_REPLY_TO, the address it goes to.';

/** Emails `day`'s summary to `to` with `mail` (resend() from message-in-a-bottle/mail), once: a second time does nothing. */
export async function sendSummary(store, day, { mail, to }) {
  if (!mail || !to) throw new Error(NO_MAIL);
  const sent = `${DAYBOOK}/sent/${day}.json`;
  if (await store.get(sent).catch(() => null)) return { sent: false, already: true };
  const s = await daySummary(store, day);
  await mail({ to, subject: `Pixel Reel today: ${s.reels} reel${s.reels === 1 ? '' : 's'}, ${s.right} with the right drawings`, text: summaryText(s) });
  await store.put(sent, JSON.stringify({ at: new Date().toISOString(), to }));
  return { sent: true };
}

/**
 * The day book's addresses, for whoever holds the admin key (`reader`), sent as a Bearer token:
 *   GET  /day, /day/<YYYY-MM-DD>   that day's summary as a page (or JSON, with .json or Accept)
 *   GET  /day/wanted[?days=7]      the drawings wanted over the last days, for the weekly sheet
 *   POST /day/send[?day=...]       emails the day's summary to the admin, once, if email is set up
 * True if the request was one of them.
 */
export async function handleDaybook(req, res, { store, reader, mail = null, to = '', now = () => Date.now() }) {
  const url = new URL(req.url, 'http://localhost'), path = url.pathname;
  if (!/^\/day(?:\.json)?(?:\/|$)/.test(path)) return false;
  const send = (status, type, body) => res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff' }).end(body);
  const json = (status, body) => send(status, 'application/json; charset=utf-8', JSON.stringify(body));
  if (!reader) { json(404, { error: 'There is no day book here.' }); return true; }
  if (!admitted(req, reader)) { json(401, { error: 'Give the admin key as "Authorization: Bearer <key>".' }); return true; }
  const today = dayOf(now()), asked = url.searchParams.get('day') ?? today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asked)) { json(400, { error: 'A day is YYYY-MM-DD.' }); return true; }
  if (path === '/day/wanted' && req.method === 'GET') {
    json(200, await wantedOver(store, today, Math.min(31, Math.max(1, Number(url.searchParams.get('days')) || 7))));
    return true;
  }
  if (path === '/day/send' && req.method === 'POST') {
    try { json(200, await sendSummary(store, asked, { mail, to })); } catch (err) { json(503, { error: err.message }); }
    return true;
  }
  const m = /^\/day(?:\/(\d{4}-\d{2}-\d{2}))?(\.json)?$/.exec(path);
  if (!m || req.method !== 'GET') { json(404, { error: 'Not a day book address.' }); return true; }
  const summary = await daySummary(store, m[1] ?? today);
  if (m[2] || /application\/json/.test(req.headers.accept ?? '')) json(200, summary);
  else send(200, 'text/html; charset=utf-8', summaryHtml(summary));
  return true;
}
