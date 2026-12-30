// What the service will make, and how often: sizes that keep a reel short enough to watch
// and quick to record, and rate limits so one caller (or a runaway agent) cannot use it all
// up or run up a bill. Local tools have no such limits; these apply only to the service.
import { isIP } from 'node:net';
import { figuresSaid } from '../src/figures.js';
import { sameTwice } from '../src/format.js';
import { clockTime, countWords, GAP_MS, MIN_SCENE_MS } from '../src/timing.js';
import { Rounds } from './db.mjs';
import { allowed, counterOf, DAY, dayStart, HOUR, memoryCounter } from './tally.mjs';
import { dayEnds } from '../site/js/given.js';

export const LIMITS = {
  scenes: 12,          // a reel explains one thing; more scenes means two reels
  sayWords: 70,        // per scene: about 25 seconds of speech
  captionChars: 160,   // per scene: two lines on a phone
  titleChars: 80,
  listItems: 8,        // list, terminal, code and chat pictures
  minutes: 4           // the whole reel, pauses included
};

/** A line with its figures as they are said: "£30,000" is seven letters on the page and twenty-two in the voice. */
const asSaid = (say) => say.replace(/£(\d(?:[\d,]*\d)?(?:\.\d+)?)/g, '$1 pounds').replace(/%/g, ' per cent').replace(/\d(?:[\d,]*\d)?(?:[.:]\d+)*/g, figuresSaid);

/**
 * How long Peter takes to say a line, in ms: a little under a second to begin and end, and
 * about 67 ms a letter, its figures in words (as they stood, a line with one was guessed two and a half seconds short), at the calm pace he is brought to (scripts/pace.mjs). Measured from the site's own recorded reels (test/service.test.js
 * holds it to them), so what the service says a reel will run is close to what it does. The
 * player's own guess (estimateSpeechMs) is for reading along with no recording, which is slower.
 */
export const peterMs = (say) => Math.round(850 + 67 * asSaid(String(say ?? '')).trim().length);

/** About how long a checked reel will run once Peter has recorded it, in ms: each scene at least as long as the player holds one, and the pause after it. */
export const reelMs = (reel) => reel.scenes.reduce((ms, scene) => ms + Math.max(MIN_SCENE_MS, peterMs(scene.say)) + GAP_MS, 0);

/** How far past LIMITS.minutes a reel is turned away: as many words as before each line was read at a calm pace (26 Dec 2026), so that none is turned away for being read slowly. */
const ROOM = 1.25;

/** Whether `scenes` would run past what a reel may, pauses included. */
export const runsTooLong = (scenes) => reelMs({ scenes }) > LIMITS.minutes * 60000 * ROOM;

/** Everything about a checked reel (from reelFromData) and its raw JSON that is past the service's limits. */
export function limitProblems(reel, raw) {
  const problems = [];
  if (reel.scenes.length > LIMITS.scenes) problems.push(`scenes: ${reel.scenes.length} is too many; a reel here has at most ${LIMITS.scenes}. Explain one thing, or make two reels.`);
  if (reel.title.length > LIMITS.titleChars) problems.push(`title: keep it to ${LIMITS.titleChars} characters`);
  if (raw.images && Object.keys(raw.images).length) problems.push('images: a reel made here cannot carry pictures from elsewhere; use the icons, or a sprite of your own');
  reel.scenes.forEach((s, i) => {
    const where = `scene ${i + 1}`;
    if (countWords(s.say) > LIMITS.sayWords) problems.push(`${where}: say has ${countWords(s.say)} words; keep it to ${LIMITS.sayWords}, or split the scene in two`);
    if (s.caption.length > LIMITS.captionChars) problems.push(`${where}: caption has ${s.caption.length} characters; keep it to ${LIMITS.captionChars}`);
    const picture = raw.scenes[i]?.picture;
    for (const key of ['items', 'lines', 'messages']) {
      if (Array.isArray(picture?.[key]) && picture[key].length > LIMITS.listItems) problems.push(`${where}: picture.${key} has ${picture[key].length}; keep it to ${LIMITS.listItems}`);
    }
  });
  if (runsTooLong(reel.scenes)) problems.push(`the reel would run about ${clockTime(reelMs(reel))}; keep it under ${clockTime(LIMITS.minutes * 60000)}, with fewer or shorter scenes`);
  return problems;
}

/**
 * Slips in a reel's pictures that are worth sending back before anything is recorded:
 * a sprite whose rows are not all one length, where a stray letter or space has pushed the
 * rest of that row sideways, and a compare with one picture on both its cards (sameTwice). The player draws each as it is
 * given, so this is not part of the format: it is asked only where whoever wrote the reel is at hand to mend it
 * and a second go costs nothing (Claude in a chat, through make_reel).
 */
export function slipProblems(raw) {
  const problems = sameTwice(raw);
  (Array.isArray(raw?.scenes) ? raw.scenes : []).forEach((scene, i) => {
    const rows = scene?.picture?.type === 'sprite' && Array.isArray(scene.picture.rows) ? scene.picture.rows.map((row) => [...String(row)].length) : [];
    const counts = new Map();
    for (const length of rows) counts.set(length, (counts.get(length) ?? 0) + 1);
    if (counts.size < 2) return;
    const [usual, times] = [...counts].sort((a, b) => b[1] - a[1])[0];
    const odd = rows.map((length, at) => [at, length]).filter(([, length]) => length !== usual);
    const which = times * 2 > rows.length && odd.length <= 4
      ? `${odd.map(([at, length]) => `rows[${at}] has ${length}`).join(', ')}, where the others have ${usual}`
      : `they run from ${Math.min(...rows)} to ${Math.max(...rows)}`;
    problems.push(`scene ${i + 1}: picture.rows must all be the same length, or the drawing breaks where one is not: ${which}. A space counts as a pixel. Mend each row where it went wrong, so the drawing lines up: adding "." to its end only hides it.`);
  });
  return problems;
}

/**
 * A limit as the owner set it in `env`: how many, 0 for none, or `usual` where it is not set. Read as `Number(set) || usual`, a 0
 * set to stop new reels in a hurry was the usual 30 a day (launch day F4, 23 Dec 2026). One that is no number is the usual
 * too, and `log` is told, so that a slip is seen.
 */
export function limitSet(env, name, usual, log = () => {}) {
  const said = String(env[name] ?? '').trim();
  if (!said) return usual;
  const many = Number(said);
  if (!Number.isNaN(many)) return Math.max(0, Math.floor(many));
  log(`${name} must be a whole number, not "${said}": it stays ${Number.isFinite(usual) ? usual : 'unset'}`);
  return usual;
}

/**
 * How many reels each visitor (by address) may be given in an hour from ones kept ready
 * (saved.mjs). They cost nothing, so they are not counted with the reels Claude writes; but
 * each is a copy in the store, so a script may not make them without end. Enough for a whole
 * school behind one address: at 60, forty of a hundred children who tapped a ready reel were
 * turned away (launch day F6, 23 Dec 2026). What costs money, one read afresh in another
 * voice, has a day's number of its own for everyone together (READ_PER_DAY, saved.mjs).
 */
export const KEPT_PER_HOUR = 600;

/** How many looks for a connector reel's pictures may come to nothing, as the reel was sent back, from one connection in an hour and from everybody in a day. Past them a reel has to be right as it stands before any is made (mcp.mjs). */
export const LOOKS_PER_HOUR = 10, LOOKS_PER_DAY = 100;

/** How many lines with no recording to play one visitor's pages may tell the log of in an hour (POST /r/<id>/unheard): more than a page with a real fault says, and too few to fill the log. */
export const UNHEARD_PER_HOUR = 30;

/**
 * How many reels Make it right here writes in a day for everyone together, unless PIXELREEL_TRIES_PER_DAY says: 30, which is
 * all that holds what they cost. Where the front door is on with a safety stop (`stop`, in pence; null for none), that holds
 * what is spent, whoever asks, so no count does: left on behind it, the 30 turned away the 31st person of the day, a paying
 * member too, with 98% of the day's money unspent (launch day F5, 23 Dec 2026).
 */
export const triesPerDay = (stop) => (stop === null ? 30 : Infinity);

/**
 * How many times a day Claude Haiku may be asked, for each connection, whether a question means the same as one kept
 * (Saved.alike) while its visitor is turned away: their allowance, the free pot or the day used up (server.mjs). Then a kept
 * reel is the one thing that still plays, and "can you tell me why the sky is blue" was told the day was over with "why is the
 * sky blue" kept (bug hunt, 18 Dec 2026). At about 0.009 US cents a check, ten cost under a tenth of a cent, and one person
 * cannot use up the judge's 1,000 a day (alike.mjs) by being turned away.
 */
export const REFUSED_CHECKS = 10;

/**
 * The addresses Claude calls a connector from: Anthropic's published outbound ranges
 * (platform.claude.com/docs/en/api/ip-addresses). Everyone who uses Pixel Reel from Claude
 * reaches the service from one of these, so they cannot be told apart, and are counted together.
 */
export const CLAUDE_ADDRESSES = ['160.79.104.0/21', '153.61.208.0/20'];

/** An IPv4 address (alone, or as IPv6 writes one: ::ffff:192.0.2.1) as a number, or null for anything else. */
function ipv4Number(address) {
  const parts = /^(?:::ffff:)?(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/i.exec(String(address).trim())?.slice(1).map(Number);
  return parts && parts.every((n) => n <= 255) ? parts.reduce((sum, n) => sum * 256 + n, 0) : null;
}

/** An internet connection as it is counted: an IPv4 address, or an IPv6 one's first half (its /64, which a home or a phone is given whole). */
export function connectionOf(address) {
  const text = String(address ?? '').trim().toLowerCase();
  const v4 = /^(?:::ffff:)?(\d{1,3}(?:\.\d{1,3}){3})$/.exec(text);
  if (v4) return v4[1];
  if (!text.includes(':')) return text || 'unknown';
  const [head, tail = ''] = text.split('::');
  const left = head ? head.split(':') : [], right = tail ? tail.split(':') : [];
  const whole = text.includes('::') ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right] : left;
  return `${whole.slice(0, 4).map((part) => part.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

/** A connection as what is sent to it is counted: as connectionOf, but an IPv6 one's first three parts (its /48), as a home may be given many a /64. A copy, as a part of a header kept keeps all of it. */
const lineOf = (address) => String(Buffer.from(connectionOf(address).replace(/^([^:]*:[^:]*:[^:]*):.*::\/64$/, '$1::/48')));

const GIB = 2 ** 30;

/** True if `address` is in one of `ranges`, each written like 192.0.2.0/24 (or one address). */
export function inRanges(address, ranges) {
  const ip = ipv4Number(address);
  if (ip === null) return false;
  return ranges.some((range) => {
    const [base, bits = '32'] = String(range).split('/'), start = ipv4Number(base), size = 2 ** (32 - Number(bits));
    return start !== null && size >= 1 && Math.floor(ip / size) === Math.floor(start / size);
  });
}

/** A day as YYYY-MM-DD, in UTC, as the day book's days are (daybook.mjs). */
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
/** True for a real day written YYYY-MM-DD. */
const isDay = (day) => /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && dayOf(Date.parse(day)) === day;

/**
 * Campaign days: days on which everyone together may make another number of reels than on
 * any other (an advert sends many people at once). `days` is what is set: one day
 * ("2026-12-20"), days from one to another ("2026-12-20..2026-12-22"), or several of either
 * with commas between; each a day in UTC, as the day book's. `perDay` is the number for them.
 * Gives { perDay, on(ms), days }, or null where nothing is set. Throws an Error that says what
 * is wrong with what was set, for the service to say in its log.
 */
export function campaignDays(days, perDay) {
  const said = String(days ?? '').trim(), most = String(perDay ?? '').trim();
  if (!said && !most) return null;
  if (!said) throw new Error('PIXELREEL_CAMPAIGN_TRIES_PER_DAY is set, but PIXELREEL_CAMPAIGN_DAYS (the days it is for) is not');
  if (!/^\d+$/.test(most) || Number(most) < 1) throw new Error(`PIXELREEL_CAMPAIGN_TRIES_PER_DAY must be a whole number of reels, not "${most}"`);
  const spans = said.split(',').map((one) => one.trim()).filter(Boolean).map((one) => {
    const [from, to = from, ...more] = one.split('..').map((day) => day.trim());
    if (more.length || !isDay(from) || !isDay(to) || to < from) throw new Error(`PIXELREEL_CAMPAIGN_DAYS: "${one}" is not a day (2026-12-20) or days (2026-12-20..2026-12-22)`);
    return [from, to];
  });
  if (!spans.length) throw new Error('PIXELREEL_CAMPAIGN_DAYS names no days');
  return {
    perDay: Number(most),
    days: spans.map(([from, to]) => (from === to ? from : `${from} to ${to}`)).join(', '),
    on: (ms) => { const day = dayOf(ms); return spans.some(([from, to]) => from <= day && day <= to); }
  };
}

/**
 * How many web searches the website's writer may make, everyone together, in a day: each is
 * paid for (about a cent), whoever asked. Counted as RateLimit counts a day, the calendar day
 * in UTC (dayStart). A reel takes() what it may use before it asks Claude, so that reels written at once
 * can never use more between them than is left, and spent() says how many it used, giving
 * back the rest. Counted in `counter` (a Tally's, tally.mjs, which outlasts a restart), or in
 * memory; what reels still being written hold is in memory, as they are.
 */
export class SearchAllowance {
  constructor({ perDay, now = () => Date.now(), counter = null }) {
    Object.assign(this, { perDay, now });
    this.used = counter ?? memoryCounter(DAY, now);   // when each search was made
    this.held = 0;                                     // taken by reels still being written
  }

  /** How many searches are left today, for reels not yet begun. */
  left() {
    return Math.max(0, allowed(this.perDay, this.used) - this.used.since(dayStart(this.now()) - 1) - this.held);
  }

  /** Holds up to `most` searches for one reel: how many it may make, which may be none. */
  take(most) {
    const given = Math.max(0, Math.min(most, this.left()));
    this.held += given;
    return given;
  }

  /** A reel that was given `taken` searches made `made` of them: they are counted, and the rest go back. */
  spent(taken, made) {
    this.held = Math.max(0, this.held - taken);
    const at = this.now();
    for (let i = 0; i < made; i++) this.used.add('', at);
  }
}

/**
 * How many of something that costs money may be done in a UTC day (the critic's looks, the fact check's checks, the
 * matcher's, the picker's, the drawer's, the judge's): take() is true, and counts one, while fewer than `perDay` are
 * done today. Counted in `counter` (a Tally's, tally.mjs, which outlasts a restart), or in memory.
 */
export class DayCap {
  constructor({ perDay, counter = null, now = () => Date.now() }) {
    Object.assign(this, { perDay, now });
    this.counter = counter ?? memoryCounter(DAY, now);
  }

  take() {
    const at = this.now();
    if (this.counter.since(dayStart(at) - 1) >= allowed(this.perDay, this.counter)) return false;
    this.counter.add('', at);
    return true;
  }
}

/**
 * How many of something each caller may have in a UTC day (dayStart): take(caller) is true, and counts one, while fewer than
 * `perDay` are counted today for the caller, an address counted as its connection (connectionOf), as RateLimit counts one.
 * Counted in `counter` (a Tally's, tally.mjs, which outlasts a restart and keeps only a shared number for each), or in memory.
 */
export class EachDay {
  constructor({ perDay, counter = null, now = () => Date.now() }) {
    Object.assign(this, { perDay, now });
    this.counter = counter ?? memoryCounter(DAY, now);
  }

  take(caller) {
    if (!this.room(caller)) return false;
    this.counter.add(this.#key(caller), this.now());
    return true;
  }

  /** Whether take(caller) would be true, counting nothing. */
  room(caller) {
    return this.counter.since(dayStart(this.now()) - 1, this.#key(caller)) < allowed(this.perDay, this.counter);
  }

  #key(caller) {
    return isIP(String(caller ?? '')) ? connectionOf(caller) : String(caller ?? '');
  }
}

/**
 * How many GiB may be sent to one internet connection in a UTC day: some 8,000 whole visits, where a school of a thousand has two or three GiB. And how many
 * to everybody before the site's owner is told: ten times an ordinary day (25 Dec 2026).
 */
export const SENT_PER_DAY = 20, SENT_TELLS = 30;

/** The largest things here, which a visit needs least: films, the press pack and what reads a PDF. */
const LARGE = /\.(?:mp4|webm|mov|zip)$|^\/site\/pdf\//;

/** A connection's day is kept in so many parts, each counted once it is all sent: no visitor fills one, so nothing is written down for them. */
const PARTS = 80;

/** Addresses that are nobody's on the internet: a computer's own, a private network's, and what a proxy that says nothing leaves. */
const NOBODYS = ['0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12', '192.168.0.0/16'];
const isSomebodys = (address) => isIP(address) > 0 && !inRanges(address, NOBODYS) && !/^(?:::1?$|f[cd]|fe[89ab])/i.test(address);

/**
 * What has been sent to each connection in a UTC day, and whether one has had its share: room(caller, path), and sent(caller, path, bytes) once an answer has gone.
 * Google charges for what is sent, so nothing here is sent to one connection without end. The largest things (LARGE) stop at half its share: a whole mobile
 * network may share an address, and where one phone in it asks for a film all day, everybody else's pages and reels still come. Nobody who asks through Claude
 * (/mcp, from `ranges`) is refused, as they all share a few addresses, nor anybody whose address is not one of the internet's, as then everybody would seem one.
 *
 * Counted in `tally`, so that a release does not clear it, though a changed setting begins again, or in memory. `perDay` is in GiB, 0 for no limit. `tell` is called with what its owner should know, once
 * a day for each: { many } GiB sent to everybody, once it is `tells`, or { one } true, where a connection has had all of its share.
 */
export class Sent {
  constructor({ perDay = SENT_PER_DAY, ranges = CLAUDE_ADDRESSES, tells = SENT_TELLS, tally = null, tell = () => {}, log = () => {}, now = () => Date.now() } = {}) {
    Object.assign(this, { perDay, part: (perDay || SENT_PER_DAY) * GIB / PARTS, ranges, tells, tell, log, now, day: 0, over: 0, left: new Map() });
    Object.assign(this, { each: counterOf(tally, `sent-${perDay}`, DAY, now), all: counterOf(tally, 'sent-all', DAY, now), told: counterOf(tally, 'sent-told', DAY, now) });
  }

  room(caller, path = '') {
    return !this.perDay || !this.#counted(caller, path) || this.each.since(this.#today(), lineOf(caller)) < (LARGE.test(path) ? PARTS / 2 : PARTS);
  }

  sent(caller, path, bytes) {
    const today = this.#today();
    for (this.over += bytes; this.over >= GIB; this.over -= GIB) this.all.add();
    const many = this.all.since(today);
    if (many >= this.tells) this.#once('all', { many }, `${many} GiB to everybody today`);
    if (!this.#counted(caller, path)) return;
    const line = lineOf(caller), had = this.each.since(today, line);
    let left = (this.left.get(line) ?? 0) + bytes, parts = had;
    for (; left >= this.part; left -= this.part, parts++) this.each.add(line);
    this.left.set(line, left);
    if (!this.perDay) return;
    if (had < PARTS / 2 && parts >= PARTS / 2) this.log(`sent: one connection has been sent ${this.perDay / 2} GiB today, and is sent no more films until tomorrow`);
    if (had < PARTS && parts >= PARTS) this.log(`sent: one connection has been sent ${this.perDay} GiB today, and is sent nothing more until tomorrow`);
    if (parts >= PARTS) this.#once('one', { one: true });   // however it was filled: by two copies between them, as one takes the other's place
  }

  #counted(caller, path) {
    return isSomebodys(String(caller ?? '')) && !(path === '/mcp' && inRanges(caller, this.ranges));
  }

  #once(what, says, line = null) {
    if (this.told.since(this.#today(), what)) return;
    this.told.add(what);
    if (line) this.log(`sent: ${line}`);
    this.tell(says);
  }

  /** What to count from: the last moment of yesterday. */
  #today() {
    const day = dayStart(this.now());
    if (day !== this.day) { this.day = day; this.over = 0; this.left.clear(); }
    return day - 1;
  }
}

/**
 * Whether Make it right here is paused: the Claude API turned the service itself away (its account out of credit, its
 * key refused: turnedAway in writer.mjs), which no visitor can mend and trying again does not. Once hold() is called,
 * held() is true for `ms`, and /try says so at once (PAUSED_SAYS), asking Claude nothing, so nobody is sent to a reel's
 * page that can only fail; after that the next reel asks Claude again, and either goes through or holds it again. So
 * once the account is put right, reels are made again within `ms`, with nothing to restart. Kept in memory. Where another
 * writer writes first, only a reel that needs Claude fails meanwhile, and this holds only while that writer cannot write
 * either (eitherWriter in writer.mjs).
 */
export class Pause {
  constructor({ ms = 10 * 60_000, now = () => Date.now() } = {}) {
    Object.assign(this, { ms, now });
    this.until = 0;
  }

  /** Pauses for `ms` from now; true if it was not paused already (for the log to say it once). */
  hold() {
    const was = this.held();
    this.until = this.now() + this.ms;
    return !was;
  }

  held() {
    return this.now() < this.until;
  }
}

/**
 * What Claude's connector is told when the day's reels are all made, at `at`: when they come back, in hours from now, as
 * a chat knows nothing of the visitor's clock, and the UTC midnight that is (dayEnds in site/js/given.js).
 */
export const dayFullSays = (at) => `Pixel Reel has made as many reels as it can today. ${tomorrowSays(at)}`;

/** When a new day begins, to whoever asks at `at`: "Try again in 5 hours, after midnight UTC." */
function tomorrowSays(at) {
  const minutes = Math.max(1, Math.ceil((dayEnds(at) - at) / 60_000));
  const wait = minutes < 60 ? (minutes === 1 ? 'a minute' : `${minutes} minutes`) : Math.round(minutes / 60) === 1 ? 'an hour' : `${Math.round(minutes / 60)} hours`;
  return `Try again in ${wait}, after midnight UTC.`;
}

/**
 * How many reels one connection may have made through /mcp in a UTC day: a few people's work, and a tenth of everybody's day. By the hour alone it might
 * have ten an hour all day, 240 of the day's 300, each with a voice that is paid for, and one script left nothing for anybody else (30 Dec 2026).
 */
export const REELS_EACH_PER_DAY = 30;

/**
 * Counts what each caller does in a sliding hour, and what everyone does in a day. check()
 * says why not, or null; count() counts one, and gives what undo() takes back; hit() checks
 * and counts; full() says whether the day's are all made. Callers in `shared.ranges` (many people
 * behind a few addresses, as with Claude) are counted together, against `shared.perHour`.
 * With `daily: false` only the caller's hour is checked and counted: for something that costs
 * nothing (a reel kept ready, saved.mjs). With `hourly: false` the caller's hour refuses nothing:
 * for a paying member, whose plan says how many they may have (door.mjs). On a `campaign` day (campaignDays) the day's number
 * is the campaign's; what was made on a campaign day never counts against a day that is not
 * one, nor the other way about, so the day after an advert starts afresh. With `eachDay`, a caller has no more than that of
 * the day's number for themselves; those in `shared.ranges` have the day between them, as they cannot be told apart. Counted in `tally`'s
 * counters `<name>-hour`, `<name>-day` and `<name>-each` (tally.mjs), which outlast a restart, or in memory.
 */
export class RateLimit {
  constructor({ perHour, perDay, eachDay = Infinity, campaign = null, shared = null, now = () => Date.now(), tally = null, name = 'limit', db = null, log = () => {} }) {
    Object.assign(this, { perHour, perDay, eachDay, campaign, shared, now, name, db, log });
    this.hours = counterOf(tally, `${name}-hour`, HOUR, now);
    this.days = counterOf(tally, `${name}-day`, DAY, now);
    this.each = Number.isFinite(eachDay) ? counterOf(tally, `${name}-each`, DAY, now) : null;
    this.claims = null;      // this copy's claims, decided in rounds (claim)
  }

  /**
   * Who a caller is counted as, and how many they may make in an hour. An address is counted as its connection
   * (connectionOf): a home or a phone on IPv6 is given a whole /64 and may write any address in it, so counting each
   * address on its own gave one person a fresh hour for each. Anything else (an account, 'local') is counted as it is.
   */
  bucket(caller) {
    if (this.shared && inRanges(caller, this.shared.ranges)) return { key: 'shared', most: this.shared.perHour, together: true };
    return { key: isIP(String(caller ?? '')) ? connectionOf(caller) : caller, most: this.perHour, together: false };
  }

  /** The number set for the day it is at `at`: the campaign's on a campaign day. */
  #set(at) {
    return this.campaign?.on(at) ? this.campaign.perDay : this.perDay;
  }

  /** How many everyone may make in the day it is at `at`. */
  allowance(at = this.now()) {
    return allowed(this.#set(at), this.days);
  }

  /** True while nobody is to have any (a number of 0): no midnight changes that, so none is promised. */
  off() {
    return this.#set(this.now()) <= 0;
  }

  /**
   * Why nobody can have one just now, for a page that is about to ask somebody to pay or to sign in for one: 'paused' (off), 'stop' with
   * the day's all made, by this copy or another (claim), or null. It counts nothing.
   */
  async none() {
    const at = this.now(), most = this.allowance(at);
    if (this.off()) return 'paused';
    if (this.full()) return 'stop';
    if (!this.db || !Number.isFinite(most)) return null;
    const day = await this.db.get(`days/${new Date(dayStart(at)).toISOString().slice(0, 10)}`).catch(() => null);
    return (Number(day?.data?.[this.name]) || 0) >= most ? 'stop' : null;
  }

  /**
   * How many have been made in the day it is at `at`: the calendar day in UTC (dayStart), never the last 24 hours, which
   * kept a day filled in the evening shut all the next day (time hunt, 18 Dec 2026); and only on days of the same kind, so
   * that a campaign and the days either side of it never count against each other, whatever a day is counted as.
   */
  made(at = this.now()) {
    const today = this.days.times(dayStart(at) - 1);
    if (!this.campaign) return today.length;
    const raised = this.campaign.on(at);
    return today.filter((t) => this.campaign.on(t) === raised).length;
  }

  /** True if everyone together has made as many as they may today. */
  full() {
    const at = this.now();
    return this.made(at) >= this.allowance(at);
  }

  check(caller, { daily = true, hourly = true } = {}) {
    const at = this.now(), { key, most, together } = this.bucket(caller);
    const mine = this.hours.times(at - HOUR, key);
    if (hourly && most <= 0) return dayFullSays(at);   // set to none: no hour from now is any better
    if (hourly && mine.length >= most) {
      const minutes = Math.ceil((mine.at(-most) + HOUR - at) / 60000);   // more than `most` may be in it, as those whom the hour does not hold are counted too
      const wait = `Try again in ${minutes === 1 ? 'a minute' : `${minutes} minutes`}.`;
      return together ? `People using Claude have made ${most} in the last hour between them, which is as many as Pixel Reel can make. ${wait}`
        : `That is ${most} in the last hour from here. ${wait}`;
    }
    if (daily && this.full()) return dayFullSays(at);
    if (daily && this.each && !together) {
      const had = this.each.since(dayStart(at) - 1, key);
      if (had >= allowed(this.eachDay, this.each)) return had ? `That is ${had} today from here. ${tomorrowSays(at)}` : dayFullSays(at);
    }
    return null;
  }

  /** Counts one for the caller: what to give claim() and undo(). */
  count(caller, { daily = true } = {}) {
    const at = this.now(), { key, together } = this.bucket(caller);
    return { hour: this.hours.add(key, at), day: daily ? this.days.add('', at) : null, each: daily && !together ? this.each?.add(key, at) : null, claimed: null };
  }

  hit(caller, how) {
    const refused = this.check(caller, how);
    if (!refused) this.count(caller, how);
    return refused;
  }

  /**
   * Takes back what count() counted, and only it, for something that was counted and then cost nothing: its hour, and,
   * but with `daily: false`, its day too. Taking back the caller's newest count instead gave a reel begun before midnight,
   * failed after it, the new day's count (test hunt, 18 Dec 2026), as it did the front door's (ByConnection, door.mjs).
   * What is taken back once is not taken back again.
   */
  undo(counted, { daily = true } = {}) {
    if (!counted) return;
    if (counted.hour) this.hours.remove(counted.hour);
    counted.hour = null;
    if (!daily || !counted.day) return;
    this.days.remove(counted.day);
    counted.day = null;
    this.each?.remove(counted.each);
    counted.each = null;
    if (counted.claimed) this.#giveBack(counted.claimed, 1);
    counted.claimed = null;
  }

  /**
   * Counts what count() counted (`counted`) in the day's record in `db` too, the one place every copy of the
   * service counts against, as the day's money is (money.mjs): true if the day still had room for it there. The counts
   * in `tally` reach other copies only every minute (LOOK_MS, tally.mjs), so two copies running at once (a new one starts
   * before the old one stops, at every deploy) could each let in the whole day's reels (crowd hunt, 18 Dec 2026). False
   * means the day is full: the caller takes its count back with undo(). With no `db`, or while it cannot be reached, the
   * tally's count alone decides, as before (a quarter of the day while that is unread too: allowed). undo() takes it back.
   * With no number for the day (triesPerDay) nothing is claimed, so the record is left to the day's money.
   */
  claim(counted) {
    if (!this.db || !counted?.day || !Number.isFinite(this.allowance(counted.day.at))) return Promise.resolve(true);
    // this copy's claims in rounds, as its money holds are (Rounds, db.mjs): those made together are read and written in one,
    // so a crowd waits two rounds, not for each other
    this.claims ??= new Rounds((all) => this.#claimAll(all));
    return this.claims.ask(counted);
  }

  /** Claims each of `all` (counts, in the order made) in its day's record: a list of true or false. */
  async #claimAll(all) {
    const days = new Map();
    for (const counted of all) {
      const day = new Date(dayStart(counted.day.at)).toISOString().slice(0, 10);
      if (!days.has(day)) days.set(day, []);
      days.get(day).push(counted);
    }
    const came = new Map();
    for (const [day, those] of days) for (const [i, ok] of (await this.#claimDay(day, those)).entries()) came.set(those[i], ok);
    return all.map((counted) => came.get(counted));
  }

  /**
   * The database adds them itself and says what the count came to, so nothing written to the record meanwhile can stand in
   * the way: it also holds the day's money, which every reel under way writes to, and a claim that read it and wrote it back
   * only if nobody else had was beaten eight times running in a rush, and people were told the day's reels were all made
   * with 63 of 9,000 made (launch day F7, 23 Dec 2026). So false is only ever a full day.
   */
  async #claimDay(day, those) {
    const doc = `days/${day}`, most = this.allowance(those[0].day.at);
    try {
      const room = most - (Number((await this.db.get(doc))?.data?.[this.name]) || 0), asked = Math.min(those.length, room);
      if (!(asked > 0)) return those.map(() => false);   // full: nothing to write
      const { [this.name]: made } = await this.db.add(doc, { [this.name]: asked });
      if (!Number.isFinite(made)) throw new Error('it did not say what the count came to');
      // another copy's may have come between: only those the day still had room for are in, and the rest are given back
      const over = Math.min(asked, Math.max(0, made - most)), letIn = asked - over;
      if (over) this.#giveBack(day, over);
      return those.map((counted, i) => {
        if (i < letIn) counted.claimed = day;
        return i < letIn;
      });
    } catch (err) {
      this.log(`limits: the day's count could not be read from the database, so this copy's count decides: ${err.message}`);
      return those.map(() => true);
    }
  }

  /** Takes `count` back off a day's record: reels counted there that were not made, or that it had no room for. */
  #giveBack(day, count) {
    this.db.add(`days/${day}`, { [this.name]: -count }).catch((err) => this.log(`limits: ${count === 1 ? 'a reel' : `${count} reels`} could not be given back to the day's count in the database: ${err.message}`));
  }
}
