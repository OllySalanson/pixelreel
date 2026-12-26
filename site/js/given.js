// Make it right here: working out what someone has given the page to explain (typed,
// pasted, dropped or chosen) and what to send the service for it. Nothing here touches the
// page, so Node can test it, and the service reads its limits from here too (service/try.mjs).
import { asCopied, wordsOfDocument, wordsSaved } from './pagewords.js';

/** The most a visitor may type as a request: a link, or a few words. */
export const ABOUT_MAX = 600;

/** The most writing that may be pasted or dropped in: about 10,000 words, which is a long article. */
export const TEXT_MAX = 60_000;

/** The box beside a reel: the most it takes, in letters (about a minute of speaking), and the most kept of each thing asked. */
export const NOTE_MAX = 600;

/** The most things one reel may be asked with (a link and words are two), and kept beside it for the reels after it. */
export const NOTES_MAX = 12;

/** How many reels back the next reel is told about, the newest first. Older ones are left out, which bounds what one reel costs. */
export const CHAIN_MAX = 8;

/**
 * What the box's line says while nothing is in it: for a first reel (the home page, and beside a
 * reel for whoever was sent it), anything at all; beside a reel for whoever made it, more about it.
 */
export const BOX_ASKS = { first: 'A question, a letter, a link', next: 'A question about it' };

/**
 * What the tick-box under the home page's box says for a few minutes after a reel made on this device was watched, and never which:
 * the next to use the device would read it (moreAbout in notes.js; notesHtml in service/site.mjs).
 */
export const MORE_SAYS = 'Ask more about your last reel';

/** The biggest PDF, in bytes. How much of it Claude will read is counted in the service (service/writer.mjs). A Word document may be as big, and its words are held to TEXT_MAX (service/try.mjs). */
export const PDF_MAX = 10 * 1024 * 1024;

/** What a Word document (.docx) is, as a browser says it. */
export const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/** The biggest picture, in bytes. The page makes a phone's photo smaller than this before sending it. */
export const PICTURE_MAX = 5 * 1024 * 1024;

/** A picture bigger than this, in bytes, is made smaller before it is sent, when the browser can. */
export const SHRINK_OVER = 1024 * 1024;

/** The longest side, in pixels, of a picture made smaller: enough to read the small print of a letter. */
export const PICTURE_SIDE = 2000;

/** How wide a long picture made smaller is kept, at most, and its most pixels: the service cuts it into pieces to be read (service/picture.mjs). */
export const LONG_ACROSS = 1400;
export const LONG_PIXELS = 12_000_000;

/**
 * The size, { width, height }, a picture `width` by `height` is made smaller to: an everyday one to PICTURE_SIDE along its longest
 * side, and a long one (a phone's scroll capture, twice as long as it is wide or more) by its width, to LONG_ACROSS and
 * LONG_PIXELS, never by its length, which made a 1080 by 12,000 recipe 180 pixels wide, and its 275g of flour 225g (18 Dec 2026).
 */
export function shrunkSize(width, height) {
  const long = Math.max(width, height), short = Math.min(width, height);
  const scale = long >= 2 * short ? Math.min(1, LONG_ACROSS / short, Math.sqrt(LONG_PIXELS / (width * height))) : Math.min(1, PICTURE_SIDE / long);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** The most photos read as one: the pages of a letter, both sides of two sheets. */
export const PHOTOS_MOST = 4;

/**
 * How photos `sizes`, [{ width, height }], are laid one under the other to be read as one long picture (joinPictures in maker.js):
 * { width, height, pages: [{ at, height }] }, every one as wide as the rest, no wider than a long picture is kept and no more
 * pixels in all (LONG_ACROSS, LONG_PIXELS). The service cuts it into pieces to be read, as it does a phone's scroll capture.
 */
export function joinedSize(sizes) {
  const across = Math.min(LONG_ACROSS, Math.max(...sizes.map((one) => one.width)));
  const tall = sizes.reduce((sum, one) => sum + (one.height * across) / one.width, 0);
  const width = Math.max(1, Math.floor(across * Math.min(1, Math.sqrt(LONG_PIXELS / (across * tall)))));
  let at = 0;
  const pages = sizes.map((one) => {
    const page = { at, height: Math.max(1, Math.floor((one.height * width) / one.width)) };
    at += page.height;
    return page;
  });
  return { width, height: at, pages };
}

/** What is said of a box with nothing in it to explain: empty, or only marks with no letter, number or emoji in them ("???"). */
export const NOTHING_SAYS = 'Say what you want explained.';

/**
 * True if `words` hold something to explain: a letter, a number or an emoji ("🌋🔥❓" makes a volcano reel), in any language.
 * Only marks ("???!!...") are nothing, and turned away for free, by the page and by the service: sent, they cost two paid
 * writers' calls and one of the visitor's reels, each saying there was nothing to explain (time hunt F4, 18 Dec 2026).
 */
export const saysSomething = (words) => /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(String(words ?? ''));

/** What is said of a picture too big to be sent, or to be opened to be read (service/picture.mjs). */
export const BIG_PICTURE_SAYS = 'That picture is too big. Try a smaller one, or a screenshot.';

/** What is said of a picture too long to read even cut into pieces, or by Claude (service/picture.mjs, writer.mjs): a scroll capture of many pages. */
export const LONG_PICTURE_SAYS = 'That picture is too long to read. Give the part that matters, in two or three screenshots, or as a PDF.';

/** What is said of a file with nothing in it: a download that failed, or one still in the cloud and not yet on the device. */
export const EMPTY_FILE_SAYS = 'That file is empty. Download it again, then give it here.';

/** What is said of a PDF locked with a password, which no writer can open: said by the service (writer.mjs), as only reading it shows it. */
export const LOCKED_PDF_SAYS = 'That PDF is locked with a password. Open it, save a copy without the password (or print it to PDF), then give it again.';

/** What is said of a PDF nobody can open, by the service too: one that is damaged, or half of a download that stopped. */
export const BROKEN_PDF_SAYS = 'Pixel Reel cannot open that PDF. It may be damaged, or only part of it was downloaded. Download it again, or give a photo or a screenshot of the page that matters.';

/** What is said of a PDF of more pages than one reel can be made from, by the service, which counts them. */
export const LONG_PDF_SAYS = 'That is too long for one reel. Give it a shorter one, or only the pages that matter.';

const SAYS = {
  nothing: NOTHING_SAYS,
  long: 'That is too much for one reel. Give it less: a few pages at most.',
  other: 'Pixel Reel can read a PDF, a Word document, a photo, or plain writing. Save that as a PDF, then give it again.',
  sound: 'Pixel Reel cannot listen to a recording. If it has a transcript, paste that here.',
  word: 'Pixel Reel cannot open this kind of Word file (an old .doc, or one with a password). Save it as .docx or a PDF, or paste its words here.',
  sheet: 'Pixel Reel cannot open a spreadsheet. Copy the part that matters and paste it here.',
  video: 'Pixel Reel cannot watch a video. If it has a transcript, copy that and paste it here.',
  closed: 'That site does not let Pixel Reel read it. Paste its words here instead.',
  pdfLink: 'That is a link to a PDF. Download it and add it here, or paste its words.',
  bigPdf: 'That PDF is too big. Give it a shorter one, or only the pages that matter.',
  bigWord: 'That Word document is too big. Give it a shorter one, or only the pages that matter.',
  bigPicture: BIG_PICTURE_SAYS,
  heic: 'That kind of photo (HEIC) cannot be read here. Take a screenshot of it, or save it as a JPEG.',
  page: 'Pixel Reel found no words in that page. Copy its words and paste them here.'
};

/** Something the person can be told, in plain words: what they gave cannot be made into a reel. */
export class GivenError extends Error {}

/**
 * True for words that are the address of a YouTube video and nothing else. Claude's page
 * reader cannot load one (tried, on the live site: it cost 5 cents and came to nothing), so
 * such a link is turned away before it costs anything, with what to do instead.
 */
export const isVideoLink = (words) => /^(https?:\/\/)?((www|m|music)\.)?(youtube\.com\/(watch|shorts|live|embed)|youtu\.be\/)\S*$/i.test(words.trim());

/**
 * Websites whose pages Claude's page reader is turned away from, each with the places under it
 * (www.bbc.co.uk is bbc.co.uk's): tried live on 12 Dec 2026 (the BBC), or barred by the site's
 * own robots.txt or challenge page that day. Each try cost 3.6 cents and came to nothing, so a
 * link to one is turned away before Claude is asked, with what to do instead.
 */
export const CLOSED_SITES = [
  'bbc.co.uk', 'bbc.com', 'theguardian.com', 'guardian.co.uk', 'dailymail.co.uk', 'dailymail.com', 'telegraph.co.uk',
  'thetimes.co.uk', 'thetimes.com', 'nytimes.com', 'reuters.com', 'reddit.com', 'redd.it', 'x.com', 'twitter.com',
  'facebook.com', 'fb.com', 'instagram.com', 'linkedin.com', 'lnkd.in', 'threads.net', 'threads.com', 'quora.com',
  'amazon.co.uk', 'amazon.com', 'imdb.com'
];

/** Websites that are videos, which Claude cannot watch, besides YouTube (isVideoLink). */
export const VIDEO_SITES = ['vimeo.com', 'tiktok.com', 'fb.watch'];

/** True if `host` is `site` or a place under it. */
const isOn = (host, site) => host === site || host.endsWith(`.${site}`);

/**
 * What to say of a web address (with or without its "https://") that Pixel Reel cannot read,
 * said before Claude is asked, so that it costs nothing: a video, a site that turns Claude's
 * reader away, or a PDF, whose size the reader does not limit (a PDF clipped on is counted
 * first: service/writer.mjs). Null for one it may read, and for anything that is not a link.
 */
export function linkSays(link) {
  const words = String(link ?? '').trim();
  if (isVideoLink(words)) return SAYS.video;   // a YouTube address is known without its "https://"
  if (!isLink(words)) return null;
  let page;
  try { page = new URL(/^https?:\/\//i.test(words) ? words : `https://${words}`); } catch { return null; }
  const host = page.hostname.toLowerCase().replace(/\.$/, '');
  if (VIDEO_SITES.some((site) => isOn(host, site))) return SAYS.video;
  if (CLOSED_SITES.some((site) => isOn(host, site))) return SAYS.closed;
  if (/\.pdf$/i.test(page.pathname)) return SAYS.pdfLink;
  return null;
}

/** Every line linkSays may say, for a page to know one of them when it is showing. */
export const UNREAD_SAYS = [SAYS.video, SAYS.closed, SAYS.pdfLink];

/**
 * True for words that are a few words, not a piece of writing: one line, of no more than
 * ABOUT_MAX letters. Every web address in a few words is a page to read (service/writer.mjs);
 * one in a piece of writing, such as a meeting's transcript, is part of the writing.
 */
export const fewWords = (words) => String(words ?? '').trim().length <= ABOUT_MAX && !String(words ?? '').trim().includes('\n');

/**
 * Some words as the notes they are: a question, or a few words, with links on lines of their own beside it is that line and each link, as the box sends a link
 * it was given and what is asked of it; anything else is one note, as it came. With Shift and Enter before the link, "What does this page want from me?" was
 * taken for a piece of writing, no page was opened, and nobody was told (24 Dec 2026). Two lines or more beside the links are writing: a pasted message,
 * whose links are part of it.
 */
export function apartFromLinks(words) {
  const lines = String(words ?? '').split('\n').map((line) => line.trim()).filter(Boolean), said = lines.filter((line) => !isLink(line));
  return said.length < 2 && said.length < lines.length && fewWords(said[0]) ? lines : [words];
}

/**
 * `link` as it stood in a sentence, without the full stop, comma or bracket that is the sentence's own. A closing bracket the link opened itself
 * stays: shared from a phone, Wikipedia's Mercury_(planet) lost its last letter, and its page would not load (24 Dec 2026).
 */
function linkAlone(link) {
  const many = (one) => link.split(one).length - 1, over = { ')': many(')') - many('('), ']': many(']') - many('[') };   // how many close that never opened
  let end = link.length;
  for (; end > 0; end -= 1) {
    const last = link[end - 1];
    if (last in over ? (over[last] -= 1) < 0 : !/[.,;:!?'"]/.test(last)) break;
  }
  return link.slice(0, end);
}

const LINKS = /(https?:\/\/|\bwww\.)[^\s<>"]+/gi;

/** The web addresses in some words, in the order they come. */
export const linksAmong = (words) => (String(words ?? '').match(LINKS) ?? []).map(linkAlone);

/** What is left of some words with the web addresses in them, and what stood round those, taken out. */
export const besideLinks = (words) => String(words ?? '').replace(LINKS, (link) => ` ${link.slice(linkAlone(link).length)}`).replace(/\s+/g, ' ').trim();

/**
 * What to say of the first web address in some words that Pixel Reel cannot read (linkSays),
 * or null: for a few words, every address in which is read.
 */
export const linksSay = (words) => linkSays(words) ?? linksAmong(words).map((link) => linkSays(link)).find(Boolean) ?? null;

/**
 * What the box says when everyone together has made as many reels as they may today (PIXELREEL_TRIES_PER_DAY, or a
 * campaign's number: docs/service.md, "Campaign days"). One line: the things to try, kept ready, are offered under it,
 * and still play, as they cost nothing (notes.js, service/server.mjs).
 */
export const FULL_SAYS = 'That is all the new reels for today.';

const DAY_MS = 86_400_000;

/**
 * When the day that `at` is in ends, and the day's allowances start again: the next midnight in UTC. Every day the service
 * counts (everyone's reels, the web searches, an account's, a connection's, the money's) is a calendar day in UTC
 * (dayStart, service/tally.mjs), never the last 24 hours, which kept a day filled in the evening shut until the same
 * hour the next (time hunt, 18 Dec 2026). This and dayStart are the one switch to count the visitor's own day instead.
 */
export const dayEnds = (at) => Math.floor(at / DAY_MS) * DAY_MS + DAY_MS;

/**
 * When the month that `at` is in ends, and an account's month of new reels starts again (periodOf, service/accounts.mjs):
 * the first midnight of the next month in UTC, as dayEnds is of the day.
 */
export const monthEnds = (at) => {
  const day = new Date(at);
  return Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 1);
};

/** When a `period` ('day' or 'month', as an allowance counts: service/door.mjs) that `at` is in ends. */
export const periodEnds = (period, at) => (period === 'month' ? monthEnds(at) : dayEnds(at));

/** `zone`, or undefined, which is the visitor's own, for none, or one this browser has no name for. */
export const zoneHere = (zone) => {
  try { return zone ? new Intl.DateTimeFormat('en', { timeZone: zone }).resolvedOptions() && zone : undefined; } catch { return undefined; }
};

/**
 * When new reels come back, in words, for a line that says the day's (or the month's) are all made: `back` (dayEnds,
 * monthEnds) as a time on the visitor's own clock (`zone`, their browser's unless given), "midnight", "4 pm", "11 am
 * tomorrow" or "on 1 January", so that "for today" never seems to mean a day that is not theirs. Empty for no `back`.
 */
export function backSays(back, at = {}) {
  const when = backWhen(back, at);
  return when && `More ${when}.`;
}

/** The hour it is `at`, "4 pm", "10:13 am", "midnight" or "midday" (to some "12 pm" is midnight), in `zone`, their browser's unless given. */
export function hourSays(at, zone = undefined) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at).map((part) => [part.type, part.value]));
  const hour = Number(parts.hour), minute = Number(parts.minute);
  return minute === 0 && hour % 12 === 0 ? (hour ? 'midday' : 'midnight') : `${hour % 12 || 12}${minute ? `:${parts.minute}` : ''} ${hour < 12 ? 'am' : 'pm'}`;
}

/**
 * When that is, alone: "on 1 January", "from midnight", "from 11 am tomorrow". Empty for no `back`. An hour is said on the clock in
 * front of them, and a day in `kept`, the time zone a month that is paid for was bought in, as everything else says it (daySays, till.js).
 */
export function backWhen(back, { now = Date.now(), zone = undefined, kept = undefined } = {}) {
  if (!Number.isFinite(back)) return '';
  const day = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms);
  const time = hourSays(back, zone), midnight = time === 'midnight';
  // midnight is the start of the day after the one it ends, and needs no word for it tonight; any other time on the
  // visitor's next day says tomorrow; past that (a month's end) the date alone, its hour said once it is near: a month paid for
  // at 10:13 pm said "from 10:13 pm on 23 January" for all of that month
  const ends = midnight ? day(back - 60_000) : day(back);
  if (ends === day(now) || (!midnight && ends === day(now + DAY_MS))) return `from ${time}${ends === day(now) ? '' : ' tomorrow'}`;
  return `on ${new Intl.DateTimeFormat('en-GB', { timeZone: zoneHere(kept) ?? zone, day: 'numeric', month: 'long' }).format(back)}`;
}

/**
 * Until when what they have lasts, always to its hour: "10:13 am", "10:13 am tomorrow", "10:13 am on 8 March". "Until 5 February" was read on that morning
 * as all of that day, and it was over at 10:13; somebody who had read "until 8 March" weeks before kept two reels for that evening, and lost them (25 Dec 2026).
 */
export function untilWhen(until, at = {}) {
  const when = backWhen(until, at);
  if (!when.startsWith('on ')) return when.replace(/^from /, '');
  const hour = hourSays(until, zoneHere(at.kept) ?? at.zone);
  if (hour !== hourSays(until, at.zone)) return when.slice(3);   // bought by another clock than the one in front of them: an hour with no place named would be hours out, so the day alone
  if (hour !== 'midnight') return `${hour} ${when}`;
  // its day by its date, the day before too: the line is kept and drawn from here the next morning, when "tomorrow" is a day late (leftHere, door.js)
  return `the end of ${new Intl.DateTimeFormat('en-GB', { timeZone: zoneHere(at.kept) ?? at.zone, day: 'numeric', month: 'long' }).format(until - 60_000)}`;
}

/** What a refusal from the service says (its `error`), with when new reels come back where it says (`back`), or `fallback`. */
export const refusalSays = (answer, fallback, { now = Date.now(), zone = undefined } = {}) => {
  const error = answer?.error || fallback;
  return Number.isFinite(answer?.back) ? `${error} ${backSays(answer.back, { now, zone })}` : error;
};

/**
 * What the box says when the day's money (or the free pot) has room left, but reels being made just now hold it: once
 * they end, what they did not spend is free again (service/money.mjs). It never says the day's reels are all made, as
 * it did while a third of the day's money was unspent (money hunt, 18 Dec 2026).
 */
export const BUSY_SAYS = 'Pixel Reel is busy. Try again in a minute.';

/**
 * What the box, and the page of a reel that could not be made, say when the Claude API turns the service itself away
 * (its account has no credit left, or its key is refused): Pixel Reel's own fault, which no visitor can mend and trying
 * again does not, so it never says "Try again in a minute" (it did, on 15 Dec 2026, every time). One line, with the
 * reels that are ready offered under it, as for a full day (service/server.mjs, "paused"). It says sorry itself, as it is
 * Pixel Reel's fault and a reel's page says it alone: a plain bold line read as cold (flow round of 16 Dec 2026).
 */
export const PAUSED_SAYS = 'Sorry, Pixel Reel cannot make new reels just now.';

/**
 * How the box begins when the visitor has made as many reels as they may in an hour: the service says how many and when
 * to try again after it, and the home page's box says it alone as it offers the reels that are ready, come to from a page
 * that has none (notes.js, HOUR_HREF): from there it said the day's were all made (15 Dec 2026), just after "Try again in
 * 60 minutes".
 */
export const HOUR_SAYS = 'No more reels just now.';

/**
 * What the service says to a page of the website that asks for a reel without saying where its visitor is (x-reel-place,
 * placeHeaders in place.js): a page opened before Your country, still running its old scripts, which the box shows as it
 * shows any answer that is not a reel. Guessed instead, a reel answered for the UK after its visitor had chosen Spain in
 * another page (16 Dec 2026). Reloaded, the page sends the country chosen (service/server.mjs).
 */
export const RELOAD_SAYS = 'Pixel Reel has changed since this page was opened. Reload the page, then ask again.';

/** True for words that are a web address and nothing else. */
export const isLink = (words) => /^(https?:\/\/|www\.)\S+$/i.test(words.trim());

/** The most letters a link may be, given beside a reel: one out of a shop's or a newsletter's email has its tracking on the end, and stands in the box as one short line. */
export const LINK_MAX = 2000;

/** Whether `note` is no longer than one beside a reel may be: NOTE_MAX letters, or LINK_MAX for a link alone, which "600 letters at most" was said of with nothing there to shorten (24 Dec 2026). */
export const noteFits = (note) => note.length <= NOTE_MAX || (note.length <= LINK_MAX && isLink(note));

/** The most a headline may run to, for a link copied with its headline to be taken as the link alone. */
export const TITLE_MAX = 200;

/**
 * The link in words that are a link with its headline: what many apps copy when someone
 * presses Share, then Copy ("Council Tax: how it works" on one line, the address on the
 * next). The page is what was meant, so the link alone is asked about: sent as it came, it
 * would be taken for a few lines of writing, and the reel would explain the headline.
 * Null for anything else: one line, more than one link, or more than a headline round it.
 */
export function linkWithTitle(words) {
  const lines = words.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const links = lines.filter(isLink), rest = lines.filter((line) => !isLink(line));
  if (lines.length < 2 || links.length !== 1 || rest.length > 3 || rest.join(' ').length > TITLE_MAX) return null;
  return /(https?:\/\/|\bwww\.)\S/i.test(rest.join(' ')) ? null : links[0];   // a second address in among the words makes it writing, not a headline
}

/**
 * The page of a reel that is made already, in words that are a link to it at the site's own address (`host`), with or without
 * its "https://" or a "www.", and no more than a message round it ("Look at this", or what Send it says): it is to be
 * opened, as it is what was meant, and there is nothing to make. Somebody of 74 who put the link they had been sent in the box
 * was made another reel of it, which was the one free reel they had (24 December 2026). Null for anything else: a piece
 * of writing, or words with another link in them, or two reels'.
 */
export function reelLinkIn(words, host) {
  const text = String(words ?? '').trim();
  if (!host || text.length > TITLE_MAX * 3) return null;
  const own = new RegExp(`(^|[^\\w./@-])(?:https?://)?(?:www\\.)?${host.replace(/\./g, '\\.')}(/r/[A-Za-z0-9_-]{22}|/watch/[a-z0-9-]+)(?![\\w-])\\S*`, 'gi');
  const pages = new Set(), rest = text.replace(own, (_, before, page) => { pages.add(page); return before; });
  return pages.size === 1 && rest.trim().length <= TITLE_MAX && !/(https?:\/\/|\bwww\.)\S/i.test(rest) ? [...pages][0] : null;
}

const starts = (bytes, ...codes) => codes.every((code, i) => bytes[i] === code);

/**
 * What kind of file these bytes are, from how they begin and never from a name: 'application/pdf',
 * one of the pictures Claude can look at, or null for anything else.
 */
export function fileKind(bytes) {
  if (starts(bytes, 0x25, 0x50, 0x44, 0x46, 0x2d)) return 'application/pdf';   // %PDF-
  if (starts(bytes, 0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (starts(bytes, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png';
  if (starts(bytes, 0x47, 0x49, 0x46, 0x38)) return 'image/gif';   // GIF8
  if (starts(bytes, 0x52, 0x49, 0x46, 0x46) && starts(bytes.subarray(8), 0x57, 0x45, 0x42, 0x50)) return 'image/webp';   // RIFF....WEBP
  return null;
}

/**
 * True for a HEIC or HEIF photo (what an iPhone, and some Android phones, save), going by what the
 * browser says it is, its name, or its first bytes (`head`: "ftyp" and a HEIF brand). Safari turns
 * one into a JPEG when it is chosen; other browsers cannot open one to make it smaller, and Claude
 * cannot read one, so it is told how to give it as a picture that can be read.
 */
const isHeic = (file, head) => /^image\/hei[cf]/.test(file.type ?? '') || /\.hei[cf]$/i.test(file.name ?? '')
  || (starts(head.subarray(4), 0x66, 0x74, 0x79, 0x70) && /^(heic|heix|heim|heis|hevc|hevx|hevm|hevs)$/.test(String.fromCharCode(...head.subarray(8, 12))));

/**
 * What to say of a file that is not a PDF, a Word document (.docx), a picture or plain
 * writing, going by what the browser says it is, or its name: a HEIC photo, a recording, a video, a Word file
 * that cannot be opened (an old .doc, or one locked with a password) and a spreadsheet each
 * have their own way in, and anything else can be saved as a PDF.
 */
function otherSays(file, head) {
  const type = file.type ?? '', name = file.name ?? '';
  if (isHeic(file, head)) return SAYS.heic;
  if (/^audio\//.test(type) || /\.(mp3|m4a|wav|aac|ogg|oga|opus|flac|wma|amr|aiff?|caf)$/i.test(name)) return SAYS.sound;
  if (/^video\//.test(type) || /\.(mp4|mov|m4v|avi|mkv|webm|wmv|3gp|mpe?g)$/i.test(name)) return SAYS.video;
  if (/wordprocessingml|msword|opendocument\.text/.test(type) || /\.(docx?|docm|odt)$/i.test(name)) return SAYS.word;
  if (/spreadsheetml|ms-excel|opendocument\.spreadsheet/.test(type) || /\.(xlsx?|xlsm|ods|numbers)$/i.test(name)) return SAYS.sheet;
  return SAYS.other;
}

/**
 * True for a file that is a Word document (.docx): it begins as a zip does (`head`, its first
 * bytes), and the browser says it is one, or its name does. A spreadsheet or slides are zips
 * too, so those are told apart here, before they are sent; the service reads the document's
 * words, and makes sure of what it is (service/docx.mjs).
 */
export const isDocx = (file, head) => starts(head, 0x50, 0x4b, 0x03, 0x04) && (file.type === DOCX_TYPE || /\.docx$/i.test(file.name ?? ''));

/** True for a web page saved as a file, going by what the browser says it is, or its name. */
const isPage = (file) => /^(text\/html|application\/xhtml\+xml)$/.test(file.type) || /\.(html?|xhtml)$/i.test(file.name ?? '');

/**
 * True for a file that is plain writing, going by what the browser says it is, or its name. A web page is not (isPage),
 * nor is a .rtf, whose words are wrapped in codes: either went into the box as its raw code (odd-data hunt F6, 18 Dec 2026).
 */
const isWriting = (file) => (/^text\//.test(file.type) && !/^text\/(rtf|richtext)$/.test(file.type)) || /\.(txt|text|md|markdown|csv|json)$/i.test(file.name ?? '');

/**
 * The words of a web page saved as a file (`html`), as the box shows them: its article's, read by the browser's own
 * parser (`parse`, a DOMParser's) by the rules a link's page is read by (site/js/pagewords.js), never its styles,
 * scripts or menus. Its title goes first where its words do not hold it. Throws a GivenError for a page with no words.
 */
export function pageWords(html, parse = (page) => new DOMParser().parseFromString(page, 'text/html')) {
  let read;
  try {
    read = wordsOfDocument(parse(html));
  } catch {
    throw new GivenError(SAYS.page);
  }
  const text = read.text.replace(/^# /gm, '');   // a heading is its own line, which is enough in the box
  const words = read.title && !text.includes(read.title) ? `${read.title}\n${text}` : text;
  if (!/[\p{L}\p{N}]/u.test(words)) throw new GivenError(SAYS.page);
  return words;
}

/** True for a file that says it is a picture. */
export const isPhoto = (file) => /^image\//.test(file?.type ?? '');

/**
 * What was dropped or pasted, from the browser's DataTransfer: { file }, { words } or null.
 * A file wins over words (a dragged picture brings both), unless `words` says otherwise: a
 * spreadsheet or a letter copied from its own program brings a picture of itself along with
 * its words, and the words are what was meant. A link wins over the words round it. Photos given together are the pages of
 * one thing (a letter's two sides): the first is `file`, and those after it `more`, up to PHOTOS_MOST in all. A reel takes
 * one document, or those photos: the names of the rest are in `left`, to say they did not go in (odd-data hunt F4, 18 Dec 2026).
 */
export function givenFrom(transfer, { words: wordsFirst = false } = {}) {
  const [file, ...rest] = transfer?.files ?? [], photos = Boolean(file) && [file, ...rest].every(isPhoto);
  const link = (transfer?.getData('text/uri-list') ?? '').split(/\r?\n/).find((line) => line && !line.startsWith('#'));
  const words = link ? link.trim() : asCopied((transfer?.getData('text/plain') ?? '').trim(), transfer?.getData('text/html') ?? '');
  if (file && !(wordsFirst && words)) {
    const more = photos ? rest.slice(0, PHOTOS_MOST - 1) : [], left = rest.slice(more.length).map((one) => one.name ?? '');
    return { file, ...(more.length ? { more } : {}), ...(left.length ? { left } : {}) };
  }
  return words ? { words } : null;
}

/**
 * What is on the clipboard, for a button that pastes: { words }, { file } for a copied
 * picture, or null when there is nothing there to use. `clipboard` is the browser's
 * navigator.clipboard, read on a press. A link wins over words, as it does for a drop (a
 * browser may hand over a copied link as a link alone, with no words at all), and words win
 * over a picture, as they do for a paste from the keyboard. Throws when the browser, or the
 * person, will not let the page read it.
 */
export async function givenFromClipboard(clipboard) {
  if (clipboard.read) {
    let items = null;
    try {
      items = await clipboard.read();
    } catch (err) {
      // refused: asking again another way would only ask the person twice. Anything else (some browsers say so of an empty clipboard) is worth one go as plain words.
      if (err?.name === 'NotAllowedError' || !clipboard.readText) throw err;
    }
    if (items) {
      // one kind that cannot be read is passed over, so that it does not cost the kinds that can
      const held = async (item, kind) => (item.types.includes(kind) ? item.getType(kind).catch(() => null) : null);
      const said = async (item, kind) => (await (await held(item, kind))?.text().catch(() => '') ?? '').trim();
      for (const item of items) {
        const link = (await said(item, 'text/uri-list')).split(/\r?\n/).find((line) => line && !line.startsWith('#'));
        if (link) return { words: link.trim() };
      }
      for (const item of items) {
        const words = await said(item, 'text/plain');
        if (words) return { words };
      }
      for (const item of items) {
        const type = item.types.find((kind) => /^image\//.test(kind)), picture = type ? await held(item, type) : null;
        if (picture) return { file: new File([picture], 'A copied picture', { type }) };
      }
      return null;
    }
  }
  const words = (await clipboard.readText()).trim();
  return words ? { words } : null;
}

/** True while something that could be dropped is being dragged over the page: a file, a link or some writing. */
export const canTake = (transfer) => [...(transfer?.types ?? [])].some((type) => type === 'Files' || type === 'text/uri-list' || type === 'text/plain');

/** A few words to show for what was given, so the person can see it arrived: a file's name, or how the words begin. */
export function nameOf(given) {
  if (given.file) return given.file.name || 'your file';
  const line = given.words.replace(/\s+/g, ' ').trim();
  return line.length > 60 ? `${line.slice(0, 57).trimEnd()}...` : line;
}

const json = (value) => ({ headers: { 'content-type': 'application/json' }, body: JSON.stringify(value) });

/** What to send for words: a short line is a request (a link, or a few words); anything longer is writing to explain. */
function wordsRequest(words, language, narrator) {
  const whole = words.replace(/\r\n?/g, '\n').trim();
  if (!saysSomething(whole)) throw new GivenError(SAYS.nothing);
  const tidy = linkWithTitle(whole) ?? whole;   // a link copied with its headline is asked about as the link
  if (tidy.length > TEXT_MAX) throw new GivenError(SAYS.long);
  const more = { ...(language ? { language } : {}), ...(narrator ? { narrator } : {}) };
  if (!fewWords(tidy)) return json({ text: tidy, ...more });
  // a few words are asked about, and every web address in them read: one that cannot be is said now, for nothing
  const refused = linksSay(tidy);
  if (refused) throw new GivenError(refused);
  return json({ about: tidy, ...more });
}

/**
 * Which of the languages on offer suits a browser: the first of the languages it says its
 * reader prefers (`preferred`, such as ['fr-FR', 'en']) that is among `offered` (such as
 * ['french']), or English, which is always on offer: so a reader who puts English first and
 * French after it gets English.
 */
export function languageFor(preferred = [], offered = []) {
  const codes = { en: 'english', fr: 'french', de: 'german', es: 'spanish', it: 'italian', pt: 'portuguese', nl: 'dutch' };
  for (const tag of preferred) {
    const language = codes[String(tag).toLowerCase().split('-')[0]];
    if (language === 'english' || (language && offered.includes(language))) return language;
  }
  return 'english';
}

/**
 * A file someone chose, dropped, pasted or shared, as it will be sent: { type, file } for a
 * PDF, a Word document or a picture, the picture made smaller first by `shrink` (a browser's job: see
 * maker.js) when it is a big one; or { words } for a file of plain writing, or for a web page
 * saved as a file, whose words are read by `parse` (pageWords). Throws a
 * GivenError, to show the person, for anything else, or for one that is too big.
 */
export async function fileGiven(file, { shrink = null, parse = undefined } = {}) {
  // an empty file has no first bytes to say what it is: it is told it is empty, never to save a PDF as a PDF (odd-data hunt F7, 18 Dec 2026)
  if (!file.size) throw new GivenError(EMPTY_FILE_SAYS);
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer()), kind = fileKind(head), saved = async (page) => wordsSaved(new Uint8Array(await file.arrayBuffer()), { page });
  if (kind === 'application/pdf') {
    if (file.size > PDF_MAX) throw new GivenError(SAYS.bigPdf);
    return { type: kind, file };
  }
  if (isDocx(file, head)) {
    // its words are read by the service, which says if there are too many of them
    if (file.size > PDF_MAX) throw new GivenError(SAYS.bigWord);
    return { type: DOCX_TYPE, file };
  }
  if (kind || /^image\//.test(file.type)) {
    // a phone's photo is several megabytes: a smaller copy uploads faster and reads just as well
    const sent = shrink && (!kind || file.size > SHRINK_OVER) ? (await shrink(file).catch(() => null)) ?? file : file;
    const now = sent === file ? kind : 'image/jpeg';
    if (!now) throw new GivenError(otherSays(file, head));   // a kind of picture this browser cannot open, and Claude cannot either
    if (sent.size > PICTURE_MAX) throw new GivenError(SAYS.bigPicture);
    return { type: now, file: sent };
  }
  if (isPage(file)) {
    // a page saved whole is mostly its styles and scripts: as big as a PDF may be, for the words in it
    if (file.size > PDF_MAX) throw new GivenError(SAYS.long);
    return { words: pageWords(await saved(true), parse) };
  }
  if (!isWriting(file)) throw new GivenError(otherSays(file, head));
  if (file.size > TEXT_MAX * 4) throw new GivenError(SAYS.long);
  return { words: await saved() };
}

/** A file's bytes written as base64, which is how a file goes inside JSON (with the notes it is clipped to). */
export async function base64Of(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let letters = '';
  for (let at = 0; at < bytes.length; at += 0x8000) letters += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  return btoa(letters);
}

/**
 * What to send the service (the headers and body of a POST to /try) for what was given:
 * { words } or { file }. A PDF, a Word document or a picture goes as it is, the picture made smaller first by
 * `shrink` (a browser's job: see maker.js) when it is a big one; a file of plain writing
 * goes as its words. `language` is the language the reel is asked for in, if not English,
 * and `narrator` who is asked to read it, by first name, if not Peter.
 * Throws a GivenError, to show the person, for anything else.
 */
export async function requestFor(given, { shrink = null, language = null, narrator = null } = {}) {
  if (!given.file) return wordsRequest(given.words ?? '', language, narrator);
  // a file goes as its own bytes, so the language and the narrator asked for go beside it
  const beside = { ...(language ? { 'x-reel-language': language } : {}), ...(narrator ? { 'x-reel-narrator': narrator } : {}) };
  const held = await fileGiven(given.file, { shrink });
  return held.file ? { headers: { 'content-type': held.type, ...beside }, body: held.file } : wordsRequest(held.words, language, narrator);
}
