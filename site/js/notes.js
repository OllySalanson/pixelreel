// The box: one place to put what a reel is to explain, on the home page and beside every shared reel, as the chat
// boxes people know are. A line to write in, which grows as it fills; a link pasted in shows as one short line of its
// own, the site and its page, never the address in full; a photo or a PDF (the paperclip) the same; a microphone; and
// one button, Make it, which Enter presses too. Beside a reel, the service tells Claude the whole chain of reels that
// led here, with what each was made from (service/writer.mjs), so the next reel answers it in context. What is in the
// box is kept on this device until its reel is made, for a day at most (unsent.js). Its markup is notesHtml in service/site.mjs.
import { calm } from './calm.js';
import { count } from './count.js';
import { askToPlay, endAtWord } from './reels.js';
import { leftMeanwhile } from './leave.js';
import { awayMine, calledMine, keyHeaders, mineStorage, readMine, rememberMine, MINE_LEARNT, unreached, WRITING_TITLE } from './mine.js';
import { ABOUT_MAX, backSays, base64Of, BOX_ASKS, BUSY_SAYS, dayEnds, DOCX_TYPE, fewWords, fileGiven, FULL_SAYS, GivenError, givenFrom, HOUR_SAYS, isLink, linksAmong, linkSays, linkWithTitle, NOTE_MAX, noteFits, NOTES_MAX, NOTHING_SAYS, PAUSED_SAYS, PHOTOS_MOST, PICTURE_MAX, reelLinkIn, refusalSays, saysSomething, TEXT_MAX, UNREAD_SAYS } from './given.js';
import { isBlurred } from './blur.js';
import { hears, wakes } from './onepress.js';
import { joinPictures, shrinkPicture } from './maker.js';
import { asCopied } from './pagewords.js';
import { pagesOf } from './pages.js';
import { blackOut, penKey, penReady, spotsOn } from './pen.js';
import { ACCOUNT_FULL_SAYS, COMPANIES, ELSEWHERE_SAYS, FOUND, keepLast, sayJoined, sayPlans, SIGN_UP_SAYS, startDoor, STILL_SAYS, throughDoor, TICK_SAYS } from './door.js';
import { canRecord, recordForService, wakeHearing } from './hearing.js';
import { reach, submit } from './older.js';
import { currentPlace, placeHeaders } from './place.js';
import { addTalker, hush } from './player.js';
import { saidAs, saidIn, sayIn } from './says.js';
import { deviceStorage, tabStorage } from './stored.js';
import { keepWords, onForgotten, SIGN_IN_KEEP_MS, tabWord, TAB_WORDS_AT, WALL_ASKED, WANTED, wordsAt } from './unsent.js';
import { callsNow } from './official.js';
import { alsoIn, goesUnder, goesAway, grownUpTells, KINDS as TROUBLES, ownWords, PROMISED, readEmergency, readPromise, readTrouble } from './trouble.js';
import { sayAgain, sayMaybe, sayTrouble, sayUrgentToo } from './trouble-lines.js';
import { noteUrgent } from './urgent.js';
import { readerHere, readNarrator } from './voice.js';

/** Where a tab keeps what is in a reel's box (`make` for the home page's), for a day at most (unsent.js). */
const keyOf = (id) => `${TAB_WORDS_AT.box}${id}`;

/** How tall the box's line is, holding words `tall` pixels high (its scrollHeight, with its padding): its lines, up to
 * MOST_LINES of them, what the last line's letters reach under it past its padding, its padding and its border. Counted in
 * lines, so that grown to its most and scrolled to its end it shows whole lines, the first not cut by its top edge. */
export const MOST_LINES = 8;
export function grownTo(tall, { lineHeight, paddingTop, paddingBottom, borderTopWidth, borderBottomWidth }) {
  const line = parseFloat(lineHeight), padding = parseFloat(paddingTop) + parseFloat(paddingBottom);
  const edges = padding + parseFloat(borderTopWidth) + parseFloat(borderBottomWidth);
  if (!(line > 0)) return tall - padding + edges;
  const words = tall - padding, lines = Math.max(1, Math.round(words / line)), under = Math.max(0, words - lines * line);
  return Math.min(lines, MOST_LINES) * line + under + edges;
}

/** How many letters are sure to be more than the line shows, on the widest screen and in the smallest letters: about 100 stand in a line of it, and it shows eight. */
const MANY = 2000;
/** How large what is typed may be, beside the big words whose place it takes. */
const FITS = [1, 0.8, 0.64, 0.5];
/** The largest of them at which it stands in `room` pixels, `tallAt` a size being how tall it is; null when it does at none. */
export const fitIn = (room, tallAt) => FITS.find((fit) => tallAt(fit) <= room) ?? null;

/** What is kept in reel `id`'s box: a list of strings (a link first, if one was given, then the words). Nothing kept, or nowhere to keep it, is an empty list. */
export const readNotes = (tab, id) => wordsAt(tab, keyOf(id)).slice(0, NOTES_MAX);

/** Keeps `notes` for reel `id`. False if they could not be kept (they still show until the page is left). */
export const writeNotes = (tab, id, notes) => keepWords(tab, keyOf(id), notes);

/** Which things to try on the home page this device has made a reel of, oldest first: boot.js puts them last there. */
const TRIED = 'pixelreel-tried';
/** Which of them the arrow round has put away on this device, oldest first: boot.js puts them after the rest, so it goes on from where it was left. */
const PASSED = 'pixelreel-passed';

/** Notes that of `offered` (the home page's things to try) a reel has been made from `made`. Only the site's own words are kept. */
export const rememberTried = (storage, made, offered) => rememberOf(TRIED, storage, made, offered);

/** The things to try this device has had a reel of, oldest first. */
export function triedHere(storage) {
  try {
    const kept = JSON.parse(storage?.getItem(TRIED) ?? '[]');
    return Array.isArray(kept) ? kept.filter((one) => typeof one === 'string') : [];
  } catch {
    return [];
  }
}

/** Notes that of `offered` those `shown` were on the screen when the arrow round was pressed. */
export const rememberPassed = (storage, shown, offered) => rememberOf(PASSED, storage, shown, offered);

/** Puts those of `words` that are among `offered` at the end of the list kept under `key`. */
function rememberOf(key, storage, words, offered) {
  const fresh = words.filter((one) => offered.includes(one));
  if (!fresh.length) return;
  let kept;
  try { kept = JSON.parse(storage.getItem(key) ?? '[]'); } catch { kept = []; }
  const before = Array.isArray(kept) ? kept.filter((one) => offered.includes(one) && !fresh.includes(one)) : [];
  try {
    storage.setItem(key, JSON.stringify([...before, ...fresh]));
  } catch {
    // nowhere to keep it: the same things to try come up next time
  }
}

/**
 * The things to try in the order the arrow round beside Try one leaves them (`order`, those of them on the screen `shown`):
 * those shown go to the end, as they were, and the next come up in their place. So no press shows the same ones again,
 * and every one comes up, four at a time (two on a phone), before any comes back. Each is a part of the page, or its words.
 */
export function othersFirst(order, shown) {
  return [...order.filter((one) => !shown.includes(one)), ...order.filter((one) => shown.includes(one))];
}

/** Where what the home page's box held waits, once its reel is asked for, until it is made; and what kind of file was with it, which is kept nowhere. */
const askedKey = (id) => `${TAB_WORDS_AT.asked}${id}`, askedFileKey = (id) => `${askedKey(id)}:file`;

/**
 * The home page's box is for one reel: once it is asked for (`id`), what it was made from
 * (`sent`) leaves the box, so the next reel made there is not about the last one too. It
 * waits to one side until the reel's page knows how it went (see settleAsked). Anything it
 * was not made from (`left`: something was shared from a phone into a box with words in it)
 * stays where it was. With a file (`file`, its kind) come the words that are about it: put back alone, "what does this want from me?" made a reel about
 * nothing, and spent one (25 Dec 2026), so the box says that the file is gone (droppedFile).
 */
export function sentFirst(tab, id, sent, left = [], file = null) {
  keepWords(tab, askedKey(id), sent);
  keepWords(tab, askedFileKey(id), file ? [file] : []);
  writeNotes(tab, 'make', left);
}

/** Where a tab keeps which reel `id` was asked for beside: under its own words' key, so that it goes whenever they do. */
const besideKey = (id) => `${askedKey(id)}:beside`;

/**
 * The same for a reel asked for in the box beside reel `beside`: what it was made from waits to one side, to go back in that box and not the home page's, as
 * it is about that reel. Thrown away as it was asked for, a question of 600 letters whose reel could not be made had to be written again from memory, and
 * there was no Stop under its wait (24 Dec 2026).
 */
export function sentBeside(tab, id, sent, beside, left = [], file = null) {
  keepWords(tab, askedKey(id), sent);
  keepWords(tab, askedFileKey(id), file ? [file] : []);
  keepWords(tab, besideKey(id), [beside]);
  writeNotes(tab, beside, left);
}

/** The reel whose box reel `id` was asked for in (sentBeside), or null for the home page's, or for one not asked for in this tab. */
export const askedBeside = (tab, id) => wordsAt(tab, besideKey(id))[0] ?? null;

/** The longest name that what was asked for is shown by, while its reel is written. */
export const ASKED_MAX = 60;

/** Parts of an address that say only what kind of page it is, not what it is about: "news" in bbc.co.uk/news/articles/c4g0z1. */
const KINDS = new Set(['news', 'article', 'articles', 'blog', 'post', 'posts', 'story', 'stories', 'wiki', 'page', 'pages', 'index', 'home', 'default', 'amp']);
/** Words of a link's address that read as words: some letters, not an id ("c4g0z1y2x3"), a number or a kind of page. */
const wordy = (part) => /[a-z]{3}/i.test(part) && (part.match(/\d/g) ?? []).length * 3 < part.length && !KINDS.has(part.toLowerCase());

/**
 * A link as the box shows it, on one line each: its site, without "www.", and its page, from the part of its address
 * that says most in words, with its dashes as spaces ("check if you need to pay tax"), the later of two that say as
 * much. Never the address in full: a long one, pasted in, broke over eight lines of letters and slashes ("it
 * comes out all weird"). What comes after "?" or "#" is left out: it is the page's own bookkeeping (tracking codes),
 * or a place on it. `page` is '' for a site's front page, or an address with no words in it.
 */
export function linkLook(link) {
  const words = String(link ?? '').trim();
  let url;
  try { url = new URL(/^https?:\/\//i.test(words) ? words : `https://${words}`); } catch { return { site: words, page: '' }; }
  const parts = url.pathname.split('/').filter(Boolean).map((part) => {
    try { return decodeURIComponent(part); } catch { return part; }
  }).map((part) => part.replace(/\.(s?html?|php|aspx?|jsp|cfm)$/i, '').replace(/[-_+]+/g, ' ').replace(/\s+/g, ' ').trim());
  const page = parts.filter(wordy).reduce((best, part) => (part.split(' ').length >= best.split(' ').length ? part : best), '');
  return { site: url.hostname.replace(/^www\./i, ''), page };
}

/** What a reel asked for with a link alone is called while it is written: its page, on its site ("Check if you need to pay tax, on gov.uk"), or its site. */
export function linkName(link) {
  const { site, page } = linkLook(link);
  return page ? `${page[0].toUpperCase()}${page.slice(1)}, on ${site}` : site;
}

/**
 * What reel `id` was asked for on the home page, on this device, while its page waits for it:
 * the first thing it was asked with, on one line and cut at a word to no more than ASKED_MAX
 * letters; a link by its page and site (linkName), never its address; or '' (asked for with a
 * photo or a PDF alone, elsewhere, or already settled).
 *
 * Also '' where that is writing pasted in to explain, not a request: of more than one line
 * or longer than a request may be, as given.js tells them apart. Its first words are no name:
 * a letter's are its greeting and the account number under it, and they stood over the reel
 * and in the tab, "Dear Customer, Account number…" (round 150, Lee), as a PDF's never do.
 */
export const askedFor = (tab, id) => inWords(wordsAt(tab, askedKey(id)), ASKED_MAX);

/** The first of `notes` that says something, on one line and cut at a word to no more than `most` letters, as askedFor says it; or ''. */
function inWords(notes, most) {
  const note = Array.isArray(notes) ? notes.find((one) => typeof one === 'string' && one.trim()) : null;
  if (!note || note.trim().includes('\n') || note.trim().length > ABOUT_MAX) return '';
  const line = isLink(note) ? linkName(note) : note.replace(/\s+/g, ' ').trim();
  if (line.length <= most) return line;
  const room = line.slice(0, most), space = room.lastIndexOf(' ');
  return endAtWord(space > most / 2 ? room.slice(0, space) : room);
}

/** Where the tab keeps what the reel it is opening was asked with, for the panel beside it while it is made (saidFor). */
const SAID = TAB_WORDS_AT.said;
/** The longest a question is shown there: more of it than a name has room for (ASKED_MAX), in about five lines. */
export const SAID_MAX = 140;

/** Reel `id` was asked for in this tab with `notes`, on the home page or beside another reel. */
export function keepSaid(tab, id, notes) {
  try { tab.setItem(SAID, JSON.stringify({ id, notes })); } catch { /* a browser that keeps nothing: the panel says it without them */ }
}

/** And who to ring about it, as the service answered the press (`help`, helpOf in service/official.mjs; or none): its page says so from its first moment. */
export function keepHelp(tab, id, help) {
  try { if (help) tab.setItem(TAB_WORDS_AT.help, JSON.stringify({ id, help })); else tab.removeItem(TAB_WORDS_AT.help); } catch { /* the page is told in a moment */ }
}

/** What keepHelp kept for reel `id` in this tab, or null. */
export function helpHere(tab, id) {
  try {
    const kept = JSON.parse(tab?.getItem(TAB_WORDS_AT.help) ?? 'null');
    return kept?.id === id && kept.help ? kept.help : null;
  } catch { return null; }
}

/** What reel `id` was asked with, in this tab, else as the home page's box kept it: its notes, or none. */
function askedWith(tab, id) {
  let said;
  try { said = JSON.parse(tab?.getItem(SAID) ?? 'null'); } catch { said = null; }
  return said?.id === id ? said.notes : wordsAt(tab, askedKey(id));
}

/** What reel `id` was asked, for the panel beside it while it is made; or '' as askedFor is. */
export const saidFor = (tab, id) => inWords(askedWith(tab, id), SAID_MAX);

/** Whether all that reel `id` was asked with in this tab is somebody's own words, of any number of lines, and no letter's (ownWords): saidFor has none of what is typed on two (quiet.js). */
export function ownHere(tab, id) {
  const notes = askedWith(tab, id);
  return Array.isArray(notes) && notes.length > 0 && notes.every((note) => typeof note === 'string' && ownWords(note) === note);
}

/**
 * The panel beside a reel while there is nothing to play yet, for whoever asked for it (waitSideHtml in service/site.mjs): what
 * they asked, and what the reel will do for them. The box that asks more about it is there out of sight, keeping its room
 * (site.css), and takes its place as the reel starts to play. `on` is whether it is waiting still.
 */
export function waitSide(words, on) {
  const side = document.getElementById('mynotes-wait');
  if (side) {
    const title = side.querySelector('.mynotes-title'), asked = side.querySelector('.mynotes-wait-asked');
    if (words) { title.textContent = 'You asked'; asked.textContent = words; }
    asked.hidden = !words;
    side.dataset.said = '';
  }
  (side?.closest('.mynotes') ?? document.getElementById('mynotes'))?.setAttribute('aria-labelledby', on && side ? 'mynotes-wait-title' : 'mynotes-title');
}

/** Where what came back to the home page's box unmade waits, until that box has said so (cameBack). */
const UNMADE = TAB_WORDS_AT.unmade;

/**
 * Reel `id`'s page says how it went: made, and what it was asked with is done with; or not,
 * and it goes back in the home page's box (before anything written since), for "Try something
 * else" to start from, and that box says so once (cameBack); or in the box beside the reel it was asked
 * beside (sentBeside), which says nothing of it, as this page has said why. Nothing happens for a reel that
 * was not asked for in this tab. Not made because no reel could be made for anyone just
 * then (`paused`: no credit left), or for anything but a page that would not open (`fine`), it goes back as it was, a link too, and the box says nothing
 * of it: the link was not at fault, and said to have not worked it left the box (flow round of
 * 16 Dec 2026, a shop's link lost; and 25 Dec 2026, one whose reel failed as its voice did). What went back: a list, empty for nothing.
 */
export function settleAsked(tab, id, made, { paused = false, fine = false } = {}) {
  const back = wordsAt(tab, askedKey(id)), beside = askedBeside(tab, id), box = beside ?? 'make', [file = null] = wordsAt(tab, askedFileKey(id));
  keepWords(tab, askedKey(id), []);
  keepWords(tab, askedFileKey(id), []);
  keepWords(tab, besideKey(id), []);
  if (!made && file) keepFileKind(tab, box, file);
  if (made) {
    try {
      const said = JSON.parse(tab.getItem(SAID));
      if (said?.id === id && !said.notes.every(fewWords)) tab.removeItem(SAID);   // a letter: whoever sits down next at a library's computer has no business with it (25 Dec 2026)
    } catch { /* nothing is kept here */ }
    return [];
  }
  if (!back.length) return [];
  const now = readNotes(tab, box);
  writeNotes(tab, box, [...back.filter((note) => !now.includes(note)), ...now].slice(0, NOTES_MAX));
  if (!paused && !fine && !beside) try { tab.setItem(UNMADE, JSON.stringify(back)); } catch { /* nowhere to keep it: the box says nothing of it */ }
  return back;
}

/** Reel `id` showed who to ring: what it was asked goes from the tab, once its page has read it, and a line of it half changed (line.js). */
export function forgetAsked(tab, id) {
  settleAsked(tab, id, true);
  keepWords(tab, `${TAB_WORDS_AT.line}${id}`, []);
  try { if (JSON.parse(tab.getItem(SAID))?.id === id) tab.removeItem(SAID); } catch { /* nothing is kept here */ }
}

/** Whether reel `id` was asked for in this tab, from a box that keeps what it was asked with (sentFirst, sentBeside), and has not been settled: Stop can put that back, or say what has to be added again. */
export const askedHere = (tab, id) => wordsAt(tab, askedKey(id)).length > 0 || wordsAt(tab, askedFileKey(id)).length > 0;

/**
 * Reel `id` was stopped while it was written (Stop, on its page): what it was asked with goes back in the box it was asked in,
 * as settleAsked puts back one that could not be made, but with nothing said of it there: Stop was pressed to get back to
 * writing it, so the words are simply where they were (usability test N1, 12 Dec 2026, Maureen). Only whether it counted is said,
 * once (stoppedSays): `stopped`, what the service said of that, is kept in this tab until then. So is which of who to ring stood
 * over the reel (`ring`, as the box marks it: `own-` and one of KINDS, or an emergency's own), and never a word of why.
 */
export function stopAsked(tab, id, stopped = null, ring = null) {
  settleAsked(tab, id, false);
  cameBack(tab);
  if (stopped) try { tab?.setItem(STOPPED, JSON.stringify(stopped)); } catch { /* the box says nothing of it */ }
  if (ring) try { tab?.setItem(STOPPED_RING, ring); } catch { /* its page said it */ }
  noteUrgent(tab, id, null);   // that was for the reel's own page, which has gone
}

/** Where a tab keeps what stopAsked was told, for the box it goes to. */
const STOPPED = 'pixelreel-stopped', STOPPED_RING = 'pixelreel-stopped-ring';

/** Who to ring stood over a reel that was stopped, and which: once, for the box it left somebody at, which has none of their words to say it by (24 Dec 2026: a child pressed Stop and was left on the front page with an empty box and nobody to ring). Or null. */
export function stoppedRing(tab) {
  let ring = null;
  try { ring = tab?.getItem(STOPPED_RING) ?? null; tab?.removeItem(STOPPED_RING); } catch { /* nothing kept */ }
  return ring && (callsNow(ring) || TROUBLES.includes(ring.replace(/^own-/, ''))) ? ring : null;
}

/** What the box says once a reel was stopped before it was written, once, or '' for nothing: `back` if it did not count, or that it did, past the `most` a day that do not, and how many reels are `left`. */
export function stoppedSays(tab) {
  let said = null;
  try { said = JSON.parse(tab?.getItem(STOPPED) ?? 'null'); tab?.removeItem(STOPPED); } catch { /* nothing kept */ }
  if (!said) return '';
  const { back, left, most } = said, reels = Number.isInteger(left) ? `${left || 'no'}\u00a0reel${left === 1 ? '' : 's'} left` : '';
  if (back) return `Stopped. ${reels ? `You still have ${reels}.` : GIVEN_BACK_SAYS}`;
  return `Stopped. That one counted, as you have stopped ${most} already today.${reels ? ` You have ${reels}.` : ''}`;
}

/** What came back to the home page's box from a reel that could not be made (settleAsked), once: it is forgotten as it is read. An empty list for nothing. */
export function cameBack(tab) {
  let back;
  try { back = JSON.parse(tab?.getItem(UNMADE) ?? '[]'); } catch { back = []; }
  try { tab?.removeItem(UNMADE); } catch { /* nowhere it was kept */ }
  return Array.isArray(back) ? back.filter((note) => typeof note === 'string') : [];
}

/**
 * What the box says, in one line, when a link came back to it unmade (its page said why), with the reels that are
 * ready offered under it: no dead end (11 Dec 2026). Never more than the line: the visitor does not like reading.
 */
export const LINK_SAYS = 'That link did not work. Try words instead.';

/**
 * What the things to try are called while they are offered in place of a reel that cannot be made (the day's are all made,
 * or a link did not work): each is kept ready, so it plays at once. Not "Ready now", which under "cannot make new reels
 * just now" read as the opposite (flow round of 16 Dec 2026, Mark).
 */
export const READY_TITLE = 'Ready to watch';

/**
 * Said after PAUSED_SAYS where the visitor's own words or link wait in the box for when reels can be made again (settleAsked,
 * keep): all three fresh visitors took "just now" as the end of it, their question gone (flow round of 16 Dec 2026).
 */
export const KEPT_SAYS = 'Your words are kept for later.';

/** Said after it where a reel that could not be made was given back: told only to try again, nobody could know (24 Dec 2026). */
export const GIVEN_BACK_SAYS = 'It did not use up one of your reels.';

/** And of one Claude would not write, which goes back once a day (Door.refused, service/door.mjs): `back`, as that one does, with what the next will do, and `kept`, any more that day. */
export const WONT = { back: 'It did not use up one of your reels, but another like it today would.', kept: 'It used up one of your reels, as we only give back one like it a day.' };

/**
 * What the page of a reel that could not be made says: `error` is why, from the service. Where no reel could be made for
 * anyone (`paused`), that says sorry itself (PAUSED_SAYS), and `kept` says the words asked with went back in the box.
 * `givenBack`: it was not counted as one of theirs. `wont`: Claude would not write it, and it went back ('back') or did not ('kept').
 */
export const failedSays = (error, { paused = false, kept = false, givenBack = false, wont = null } = {}) => {
  const why = String(error ?? '').trim();
  if (paused && /^Sorry\b/.test(why)) return kept ? `${why} ${KEPT_SAYS}` : why;
  const counts = wont === 'kept' ? WONT.kept : givenBack ? (wont ? WONT.back : GIVEN_BACK_SAYS) : '';
  return `Sorry, this reel could not be made. ${why} ${counts}`.trim();
};
/** What the box beside a reel says where Make it is pressed before the reel's last line is there: it can be played by then, so only its end is still being made. Its words stay, and the press is kept (early). */
export const WAIT_SAYS = 'Yours is next. It starts by itself in a moment.';
/** Whether the page knows already that whoever is on it is to sign in for their next reel: signed out, with their last without an account made (LAST, door.js; boot.js). */
export const signsInFirst = ({ last, account }) => Boolean(last) && account === 'out';
/** And whether it knows that they are signed in with none left (markLeft, door.js). */
export const noneLeft = ({ left, account }) => left === 'none' && account === 'in';

/** Where a page with no things to try sends the visitor for the reels that are ready: the home page's box, offering them (startMaking). */
export const READY_HREF = '/#ready';

/** The same, when no reel can be made just now (PAUSED_SAYS): the box there says that, not that the day's are all made. */
export const PAUSED_HREF = '/#paused';

/** The same, when the visitor's hour is used up (HOUR_SAYS): the box there says that, not that the day's are all made. */
export const HOUR_HREF = '/#hour';

/** The same, when too much was waiting to be made (BUSY_SAYS): the box there says to try again soon, not that the day's are all made. */
export const BUSY_HREF = '/#busy';

/** The same, when the robot check did not pass (ROBOT_SAYS, door.js): the box there says nothing, as the day's are not all made and words may yet make one. */
export const CHECK_HREF = '/#check';

/** The way to the reels that are ready for why no reel could be made: no reel just now (`paused`), the visitor's `hour`, too much waiting (`busy`), the check that did not pass (`robot`), or the day's. */
export const readyHref = ({ paused = false, hour = false, busy = false, robot = false } = {}) => (paused ? PAUSED_HREF : hour ? HOUR_HREF : busy ? BUSY_HREF : robot ? CHECK_HREF : READY_HREF);

/**
 * What the home page's box says as it offers the reels that are ready, for each way to them (startMaking): a full day
 * with when new reels come back on this device's clock (backSays), as the page sent here said it.
 */
const READY_SAYS = { '#ready': (now) => `${FULL_SAYS} ${backSays(dayEnds(now), { now })}`, '#paused': () => PAUSED_SAYS, '#hour': () => HOUR_SAYS, '#busy': () => BUSY_SAYS, '#check': () => '' };

/** How long somebody has stopped typing before what is in the box is looked at for an emergency (urgent.js); a press looks at once. */
const URGENT_MS = 900;
/** The longest the box reads at a time for who to ring, in ms, before whoever is typing has the page again. */
const READ_MS = 20;
/** Resolves once the page has had a turn of its own, or as it is put away or come back to. */
const turnOver = () => new Promise((done) => {
  if (toldBy !== document) {
    toldBy = document;
    document.addEventListener('visibilitychange', () => { for (const over of [...turns]) over(); });
  }
  const over = () => { clearTimeout(due); turns.delete(over); done(); }, due = setTimeout(over, 0);
  turns.add(over);
});
const turns = new Set();   // those waited for now
let toldBy = null;   // the page that says when it is put away
/** What the rules hear in `words`, a line at a time (readTrouble): an emergency (`kind`), or else trouble of their own (`heard`), and whether that is no more than an office's `promise`. */
function* hearing(words) {
  const kind = yield* readEmergency(words), heard = callsNow(kind) ? null : yield* readTrouble(words);
  return { kind, heard, promise: heard === 'child' && (yield* readPromise(words)) };
}

/** The text of the way to the reels that are ready, on a page that has none of its own (sayWithReady). */
export const READY_LINK = 'Watch one that is ready';

/** An ask that could not be made and may be, asked again: Claude was busy, or did not finish (the reasons in service/writer.mjs). */
export const TRY_AGAIN = /\btry again\b/i;

/**
 * The text of the way back from the page of a reel that could not be made because none can be just now (no credit left)
 * and that has no reel kept ready about what was asked: to the home page's box, where the words wait (`kept`, settleAsked),
 * or else to the start, as the page that was not found says. Not to the reels that are ready: a reel about cats, offered
 * for a parent's school letter, was marked a poor next step (flow round 1216d, Rosa).
 */
export const pausedLink = (kept) => (kept ? 'Back to my words' : 'Back to the start');

/**
 * Says `line` (the day's reels are all made, the visitor's hour is used up, a link did not work, or no reel can be made
 * just now) in `says`, with a way to the reels that are ready (`href`, by why: readyHref), for a page that has none of its
 * own to offer: the box beside a reel, and the remakes under it.
 */
export function sayWithReady(says, line, doc = document, href = READY_HREF) {
  says.replaceChildren(`${line} `, Object.assign(doc.createElement('a'), { className: 'mynotes-ready', textContent: READY_LINK, href }));
}

/**
 * Words as they are sent: one line, no longer than they may be beside a reel. Empty for nothing worth
 * sending. With `first` (the home page, where they may be a pasted transcript), their lines are kept,
 * and they may be as long as a piece of writing.
 */
export const tidyNote = (words, { first = false } = {}) => (first
  ? String(words ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, TEXT_MAX)
  : String(words ?? '').replace(/\s+/g, ' ').trim().slice(0, NOTE_MAX));

/** The one link in `words` that is all they are (or a link copied with its headline), or null. */
const linkIn = (words) => (isLink(String(words ?? '')) ? String(words).trim() : linkWithTitle(String(words ?? '')));

/**
 * What to say of `words` that are a link Pixel Reel cannot read (a video, a site that turns Claude away, a PDF:
 * linkSays in given.js), said in the line as soon as it is there, rather than cost a reel that cannot be made; or null.
 */
export const cannotRead = (words) => linkSays(linkIn(words) ?? '');

/** The one link in `words` that is all they are (or a link copied with its headline), to be shown as a link; or null. Never one Pixel Reel cannot read, which is said so in the line. */
export function loneLink(words) {
  const link = linkIn(words);
  return link && !linkSays(link) ? link : null;
}

/** The link one input put into an empty line all at once, with no paste for the page to see (a phone keyboard's clipboard key, a link dragged in or typed by a helper), to be shown as a link as a pasted one is; or null. Typed a letter at a time, the line was never empty just before a whole link, so it stays words; and a link already held keeps the line for words. */
export function linkCameIn(before, after, { held = false } = {}) {
  return held || String(before ?? '').trim() ? null : loneLink(after);
}

/** What came with the one link in `words` (loneLink): what is asked of its page, or its headline. "Is this a scam?" went without a word as it was pasted with the link under it (24 Dec 2026), and no rule tells every question from a headline. */
export const besideLink = (words, link) => String(words ?? '').split(/\r?\n/).filter((line) => line.trim() && line.trim() !== link).join('\n');

/** What a box holds, from what was kept of it (readNotes): a link first, shown as a link, and the words after it, in the line. */
export function keptAs(kept, { first = false } = {}) {
  const link = kept.length && loneLink(kept[0]) === kept[0].trim() ? kept[0].trim() : null;
  return { link, words: (link ? kept.slice(1) : kept).join(first ? '\n' : ' ') };
}

/** What is sent, and kept, for what a box holds: the link, then the words, each only if there is one. */
export const notesOf = ({ link = null, words = '' } = {}, { first = false } = {}) => [link, tidyNote(words, { first })].filter(Boolean);

/** Where the language last chosen for a reel is kept (the same as maker.js keeps it in). */
const LANGUAGE = 'pixelreel-language';

/**
 * What to send to make a reel from `notes` (notesOf): the next reel after reel `id`, or with
 * `first`, a first reel from the home page, read by whoever was chosen on this device, in the
 * language chosen last (the service keeps a reel it follows in that reel's own). `data` is the
 * photo or PDF given with them, if there is one: its bytes in base64. A reel that follows another is read by whoever read
 * that one, unless a `narrator` is named: the home page's box says who reads, so there it is them (readerHere).
 */
export function noteRequest(id, notes, { first = false, storage = null, data = null, narrator = null } = {}) {
  const clipped = data ? { file: { data } } : {};
  if (!first) return { next: id, notes, ...clipped, ...(narrator ? { narrator } : {}) };
  let language = null;
  try { language = storage?.getItem(LANGUAGE) || null; } catch { /* nothing kept */ }
  return { notes, ...clipped, ...(language && language !== 'english' ? { language } : {}), ...(storage && readNarrator(storage) ? { narrator: readNarrator(storage) } : {}) };
}

/**
 * What to send for `question`, one whose reel is kept ready, tapped at the end of a reel or on a page with none to play: read by
 * whoever was chosen in `storage`, as the voice panel says of every reel they make. It went without them, and somebody else
 * read it (24 Dec 2026).
 */
export const readyRequest = (question, storage = null) => ({ notes: [question], ...(storage && readNarrator(storage) ? { narrator: readNarrator(storage) } : {}) });

/**
 * What a photo or a PDF in the box says of itself, under its name: what happens to it, as the
 * privacy page says, at the moment it is given, which is when someone wary of handing over
 * a letter with their account on it wants to know (round P10 on a phone, Lee). Its two sentences
 * are each kept whole.
 */
export const FILE_SAYS = ['An AI reads it to write your reel.', 'Pixel Reel does not keep it.'];

/** The same of several photos, each line short enough to stay one on a phone 390 wide. */
export const FILES_SAY = ['An AI reads them for your reel.', 'Pixel Reel does not keep them.'];

/** What the box says when a reel it was told nothing about was made all the same, and the way to it. */
export const FOUND_SAYS = { made: 'Your reel was made after all.', watch: 'Watch it' };

/** What the box says of a link to a reel that is there already (reelLinkIn), before the way to it (FOUND_SAYS.watch). Make it opens it too, and nothing is made. */
export const MADE_SAYS = 'That is a reel already.';

/** How many photos are in, as the box says it: "Photo", or "2 photos". */
const photosSay = (photos) => (photos > 1 ? `${photos} photos` : 'Photo');

/**
 * What the box says as a photo, PDF or Word document goes in: a photo as its chip names it, the others by their file's `name`.
 * After the first photo it says that another may go with it: a letter has two sides, and nothing else told anybody (24 Dec 2026).
 * `black` where the pen has been on it (penFirst): that it is the black one.
 */
export const addedSays = (kind, name = '', photos = 1, black = false) => (kind === 'picture'
  ? photos > 1 ? `${photosSay(photos)} added, read together as pages 1 ${photos > 2 ? 'to' : 'and'} ${photos}.` : `Photo added${black ? ', with the black on it' : ''}. More pages? Add them too.`
  : `${name || { pdf: 'PDF', docx: 'Document' }[kind] || 'Document'} added${black ? ', with the black on it' : ''}.`);

/**
 * What the box says in its place where some of the `photos` in it are too blurred to be sure of (isBlurred in blur.js): `which`, by
 * number, from 1. It is said before a reel is spent on them, and a clearer one goes in beside them.
 */
export const blurredSays = (photos, which) => {
  const pages = which.length > 1 ? `pages ${which.slice(0, -1).join(', ')} and ${which.at(-1)} are` : `page ${which[0]} is`;
  return `${photosSay(photos)} added, but ${photos > 1 ? pages : 'it is'} blurred. A date or an amount may be read wrongly. Add a clearer one if you can.`;
};

/** What the box says of a link in it beside a photo or a document (`kind`): no page is opened then, so that what a document says can never send the writer to one (linksIn, service/writer.mjs). Both stood there as taken, and nobody was told (24 Dec 2026). */
export const unopenedSays = (kind) => `With a ${kind === 'picture' ? 'photo' : 'document'} here, the link is not opened. Make a reel of each.`;

/** What the page says when a second document, or a photo after a document, takes the place of the first: a reel is made from one, or from a few photos. */
/** Said while something shared from a phone is in the box over what was there, with the key that puts that back. */
export const ASIDE_SAYS = { kept: 'What was here before is kept.', back: 'Put it back' };
export const ONE_FILE_SAYS = 'One document for a reel, or up to 4 photos. This one took the place of the first.';

/** What the page says when more were given than a reel takes: those `left` out, by name (givenFrom). */
export const leftOutSays = (left) => `One document for a reel, or up to 4 photos. ${left.length > 1 ? `The other ${left.length} were not added.` : left[0] ? `"${left[0]}" was not added.` : 'The other was not added.'}`;

/**
 * Where this tab keeps what kind of file is in reel `id`'s box ('pdf', 'docx' or 'picture'), never the file: a file cannot be
 * kept across a reload, but the words given with it are, and a reload (a phone does one, back from another app) left
 * "what is in this picture" in the box with no photo and no word of it, ready to make a reel about nothing (tabs hunt F8,
 * 18 Dec 2026). In this tab alone, where the file was: another tab of the site never had it.
 */
const fileKey = (id) => `${TAB_WORDS_AT.file}:${id}`;

/** The kind of file that was in reel `id`'s box in this tab when the page was last left (fileKey), or null. */
export function droppedFile(tab, id) {
  let kind = null;
  try { kind = tab?.getItem(fileKey(id)) ?? null; } catch { /* nowhere it was kept */ }
  return ['pdf', 'docx', 'picture'].includes(kind) ? kind : null;
}

/** Keeps in this tab what kind of file is in reel `id`'s box now (`kind`), or that none is. */
export function keepFileKind(tab, id, kind) {
  try {
    if (kind) tab?.setItem(fileKey(id), kind);
    else tab?.removeItem(fileKey(id));
  } catch { /* nowhere to keep it: a reload says nothing of it */ }
}

/**
 * Where this tab keeps the file itself, and only while its visitor is away signing in with Google, which leaves the page: the
 * photo of a letter was gone when they came back, with the words about it still in the box and Make it lit (free-to-paying F11,
 * 23 Dec 2026). On their own device, in this tab alone, and taken out as the page opens again (fileBack).
 */
const awayKey = (id) => `${TAB_WORDS_AT.file}-away:${id}`;

/** Keeps what is clipped on in reel `id`'s box, { file, type, name, photos }, in this tab until fileBack takes it out. False where it cannot be: a tab holds about 5 MB, which a photo fits and a long PDF does not. */
export async function keepFileAway(tab, id, { file, type, name = '', photos }) {
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let letters = '';
    for (let i = 0; i < bytes.length; i += 0x8000) letters += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    tab.setItem(awayKey(id), JSON.stringify({ type, name, photos, data: btoa(letters) }));
    return true;
  } catch { return false; }   // no room, or nowhere to keep it: the page says it was not kept, as it opens again
}

/** What keepFileAway kept, as it was given, or null; taken out of the tab as it is read. */
export function fileBack(tab, id) {
  try {
    const kept = JSON.parse(tab.getItem(awayKey(id)));
    tab.removeItem(awayKey(id));
    if (!kept) return null;
    return { file: new File([Uint8Array.from(atob(kept.data), (letter) => letter.charCodeAt(0))], kept.name, { type: kept.type }), type: kept.type, name: kept.name, ...(kept.photos ? { photos: kept.photos } : {}) };
  } catch { return null; }
}

/**
 * Where this device keeps which box Make it was pressed in by somebody who must sign in first (its reel's `id`, as readNotes takes
 * it): { id, at, file, notes, more, tab, in }, `notes` what was in it, `more` the reel it asked more about, if it did, file that one was clipped on, which only the tab it is in has, and `tab` the
 * word of that tab (tabWord). Once they are signed in, takeWanted gives it once and their reel is made: they had asked already, and were left to
 * find Make it and press it again. Let go of as they change what is in the box, or close the panel, or in half an hour.
 *
 * Nobody has it until whoever pressed it is in, by a sign-in of that very tab, or by the link in an email asked for there (`in`: claimWanted,
 * unsent.js). Then it is the tab's they pressed it in; or the one's that link opened, where they were signed in (`here`) with the same `notes`
 * in the box, or none: what is typed is kept only in its own tab, so this is how that one has them. Every other tab hears that they are
 * in as well, often first: one with an empty box took this and made nothing, so they came back to their question and silence, and
 * one with the same question would make the reel where nobody was looking (24 Dec 2026).
 * True if it is kept, for the panel to say so (KEPT_SAYS, door.js).
 */
export function keepWanted(storage, id, { file = false, notes = [], more = null, own = null, now = Date.now() } = {}) {
  dropWanted(storage);
  const tab = tabWord(own);
  if (!tab) return false;   // a browser that keeps nothing for a tab: they press Make it again
  try { storage.setItem(WANTED, JSON.stringify({ id, at: now, file, notes, tab, ...(more ? { more } : {}) })); return true; } catch { return false; }   // and so they do here
}

/** What waited, { notes, more }, or null where it is not this tab's to make. */
export function takeWanted(storage, id, { file = false, notes = [], own = null, here = false, now = Date.now() } = {}) {
  try {
    const kept = JSON.parse(storage.getItem(WANTED));
    if (!kept || kept.id !== id) return null;
    const late = now - kept.at > SIGN_IN_KEEP_MS;
    // left for the tab they pressed it in, and, with a photo, for the one that has it
    const same = JSON.stringify(kept.notes ?? []) === JSON.stringify(notes) || (here && !notes.length && !file);
    if (!late && (!kept.in || (kept.file && !file) || !same || !(here || kept.tab === tabWord(own)))) return null;
    storage.removeItem(WANTED);
    return late ? null : { notes: kept.notes ?? [], ...(kept.more ? { more: kept.more } : {}) };
  } catch { return null; }
}

export function dropWanted(storage) {
  try { storage.removeItem(WANTED); } catch { /* nothing kept */ }
}

/**
 * Where the tab keeps beside which reel (`id`) somebody was told that their account's new reels are all made: { id, at }. They may
 * pay for more there and then, and come back to the home page's box, which was empty: what they had paid to ask was still beside
 * the reel they had left (walked 23 Dec 2026). broughtOn moves it to that box, once, within half an hour, and says whose it was:
 * { id, notes }; or null, as where that box has words of its own. Asked in that very box as more about a reel (`more`), the words are there, and it says which reel.
 */
export const SHORT = TAB_WORDS_AT.short;

export function keepShort(tab, id, now = Date.now(), more = null) {
  // `words`, though there be none, as the next page to open lets go of what is kept with no list of them (dropOldWords): whoever paid came back to an empty box (25 Dec 2026)
  try { tab.setItem(SHORT, JSON.stringify({ id, at: now, words: more ? readNotes(tab, id) : [], ...(more ? { more } : {}) })); } catch { /* it stays beside its reel */ }
}

export function broughtOn(tab, to, now = Date.now()) {
  try {
    const kept = JSON.parse(tab.getItem(SHORT));
    tab.removeItem(SHORT);
    const notes = kept && now - kept.at <= SIGN_IN_KEEP_MS ? readNotes(tab, kept.id) : [];
    if (kept?.id === to) return kept.more && notes.length && notes.join('\n') === kept.words?.join('\n') ? { id: kept.more, notes } : null;   // something else typed there since is about none
    if (!notes.length || readNotes(tab, to).length || !writeNotes(tab, to, notes)) return null;
    writeNotes(tab, kept.id, []);
    return { id: kept.id, notes };
  } catch { return null; }
}

/** What the box says when Make it did not work, and nothing better is known of why. */
export const FAILED_SAYS = 'That did not work. Try again in a minute.';

/** What a photo, PDF or Word document is called in a line about it. */
const calledFile = (kind) => ({ pdf: 'PDF', docx: 'document' }[kind] ?? 'photo');

/** What the box says as the page opens without the file that was in it (droppedFile). */
export const droppedSays = (kind) => `Your ${calledFile(kind)} was not kept. Add it again.`;

/** What the box says at the first press of Make it where the browser will no longer read the file in it (sentFile): that press again takes it as it was. */
export const changedSays = (kind) => `Your ${calledFile(kind)} has changed or moved since you added it. Add it again, or press the gold button to use it as it was.`;

/**
 * The file to send of what is clipped on: { file, from, whole, old, type, name }, where `file` is the page's own copy, taken as it was
 * added, `from` the one on the device, and `whole` true but for a photo made smaller. Most browsers will not read a file that has changed
 * since it was chosen, and only that one was kept: whoever saw a slip in their letter, put it right in Word and pressed Make it was told
 * "The requested file could not be read, typically due to permission problems", at every press, with no reel (24 Dec 2026). That is said
 * once, in words (changedSays; Safari gives the same reason for one changed as for one gone), as a reel of the letter with its slip is not
 * what they asked for, and the next press sends the copy. Firefox reads it as it is now, so that is what goes, or is said of a photo. Several
 * photos have no `from`, being one picture by then (joinPictures), and go as they were added.
 */
export async function sentFile(clip) {
  if (!clip.file) throw new GivenError(UNBLACKED_SAYS);   // blacked out, with nothing to show for it (penned): never what it was made from
  if (!clip.from || clip.old) return clip.file;
  const now = await clip.from.arrayBuffer().catch(() => null);
  if (now && clip.whole) return new File([now], clip.name ?? '', { type: clip.type });
  if (now?.byteLength === clip.from.size) return clip.file;
  clip.old = true;
  throw new GivenError(changedSays(fileKindOf(clip.type)));
}

/** What the box says where this browser cannot open the pen (pen.js). */
const PEN_SAYS = 'The pen did not work here. Put a thumb or some paper over your name, and take the photo again.';
/** And where something was rubbed out, and no picture came of it: the photo is taken out, as it would have gone with the name on it. */
export const UNBLACKED_SAYS = `Your photo was taken out, and not sent. ${PEN_SAYS}`;
/** And once some of a photo is blacked out: only what is, as there may be more on it, or on another page. */
export const BLACKED_SAYS = 'What is black is gone for good. Only this copy is sent.';

/**
 * What is clipped on once some of it is blacked out: `photos` as they are now, `file` all of them as one, and `thumb` the first of them small.
 * It has no way back to what they were (`from`, `whole`): sentFile reads that again as it sends, and the name would go after all.
 */
export const blackedOut = ({ name, photos: many }, { photos, file, thumb = null }) => ({ file, type: 'image/jpeg', name, told: BLACKED_SAYS, black: true, ...(many ? { photos: many } : {}), ...(photos.length > 1 ? { pages: photos } : {}), thumb });

/**
 * Has the black pen go over what is clipped on, `clip`, with `open` (blackOut, pen.js). The moment it is done with, the first photo is out of `clip`
 * itself, and so of everywhere that has it, for good: it has no file to send until the black one is there, and none at all where that could
 * not be made. Gives whether anything was blacked out, and throws where it could not be. At `spots` (spotsOn) the pen has been already, as they look.
 */
export const penned = (clip, open, { join = joinPictures, thumb = thumbOf, spots = [], later = [] } = {}) => open(clip.pages ?? [clip.file], {
  spots, later,
  letGo() {
    for (const kept of ['from', 'whole', 'old', 'pages']) delete clip[kept];
    clip.file = null;
  },
  async keep(photos) {
    const file = photos.length > 1 ? await join(photos) : photos[0];
    if (!file) throw new Error('no picture came of it');
    Object.assign(clip, blackedOut(clip, { photos, file, thumb: await thumb(photos[0]) }));
  }
});

/**
 * A photo of a letter, or a PDF of one (pagesOf), as it goes in the box, `clip`, of whose pages those from `first` on are new: the pen goes over the name and address on them by itself, and
 * they see it do so before the photo is shown anywhere, or sent. What else had to be said of it still is. False where the photo may not go in after all, its name
 * rubbed out and no picture made of that.
 */
export async function penFirst(clip, { first = 0, theirs = {}, look = spotsOn, open = blackOut, drawn = pagesOf, ...how } = {}) {
  const { told } = clip, pdf = clip.type === 'application/pdf';
  try {
    const pages = pdf ? await drawn(clip.file) : clip.pages ?? [clip.file];
    // it opens over the first page with a name on it, and the rest are looked at while they watch: two photos kept a slow phone seven seconds (24 Dec 2026)
    const later = (pages ?? []).slice(first).map((file, i) => ({ page: first + i, found: look([file], undefined, theirs).then((found) => found.map((one) => ({ ...one, page: first + i })), () => []) }));
    let spots = [];
    while (later.length && !spots.length) spots = await later.shift().found;
    if (!spots.length) return true;
    const sent = pdf ? { ...clip, pages, ...(pages.length > 1 ? { photos: pages.length } : {}) } : clip;   // the PDF itself still, unless something is blacked out on its pages
    try {
      if (await penned(sent, open, { ...how, spots, later })) { if (told) sent.told = told; if (pdf) { for (const kept of ['from', 'whole', 'pages']) delete clip[kept]; Object.assign(clip, sent, { pdf: true }); } }
    } finally { if (!sent.file) clip.file = null; }
    return true;
  } catch { return Boolean(clip.file); }
}

/** What was given, by its kind: a PDF is one still where the pen has been on it, and its pages go as pictures (penFirst). */
const givenKind = (clip) => (clip.pdf ? 'pdf' : fileKindOf(clip.type));

/** The page's own copy of a file given to it, `{ file, type }`, which can be read whatever happens to the one on the device (sentFile). */
const ownCopy = async ({ file, type }, name = '') => new File([await file.arrayBuffer()], name, { type });

/** What kind of file is clipped on, from the type it is sent as (fileGiven in given.js): 'pdf', 'docx' or 'picture', as it is counted too. */
export const fileKindOf = (type) => (type === 'application/pdf' ? 'pdf' : type === DOCX_TYPE ? 'docx' : 'picture');

/**
 * What the box says while a file of `kind` (fileKindOf) is on its way to the service, `share` of it sent (0 to 1, in
 * tens), or null where the browser cannot tell: a scanned letter on a phone's signal takes a minute or more, and the
 * box said only "One moment." all that while (phones hunt F4, 18 Dec 2026).
 */
export function sendingSays(kind, share = null) {
  const what = `Sending your ${{ pdf: 'PDF', docx: 'document' }[kind] ?? 'photo'}`;
  return share === null ? `${what}.` : `${what}: ${Math.min(100, Math.floor(share * 10) * 10)}%`;
}

const NO_BODY = new Set([101, 204, 205, 304]);
/**
 * Sends a request as fetch does and resolves to its Response, telling `onSent` how much of the request has gone (0 to 1,
 * or null where the browser cannot tell), which a fetch cannot. A request that could not be sent rejects with a
 * TypeError, as a fetch's does, and one stopped by `signal` with an AbortError.
 */
export function sendWatched(url, { method = 'POST', headers = {}, body = null, signal = null, onSent = () => {} } = {}) {
  return new Promise((done, failed) => {
    const stopped = () => failed(new DOMException('It was stopped.', 'AbortError'));
    if (signal?.aborted) { stopped(); return; }
    const request = new XMLHttpRequest();
    request.open(method, url);
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value);
    request.upload.onprogress = (e) => onSent(e.lengthComputable && e.total > 0 ? e.loaded / e.total : null);
    request.upload.onload = () => onSent(1);
    request.onload = () => done(new Response(NO_BODY.has(request.status) ? null : request.responseText, {
      status: request.status, headers: { 'content-type': request.getResponseHeader('content-type') || 'application/json' }
    }));
    request.onerror = request.ontimeout = () => failed(new TypeError('It could not be sent.'));
    request.onabort = stopped;
    signal?.addEventListener('abort', () => request.abort(), { once: true });
    onSent(0);
    request.send(body);
  });
}

/** True when there is something to make a reel from: a link, a photo or a PDF, or words in the line. */
/** What the line is for beside a reel, and on the home page once a link, a photo or a PDF is given with it (the line's hint in notesHtml, service/site.mjs). */
export const ABOUT_HINT = 'A question about it';

export const canMake = ({ link = false, clipped = false, words = false } = {}) => link || clipped || words;

/** The longest, in ms, the microphone may take to write down the last words said once pressed to stop. */
export const FINISH_MOST = 8000;

/** The longest, in ms, the microphone stays on with no new words said: left on by somebody called away, it would write down the whole room. */
export const QUIET_MOST = 30_000;

/** What the box says when the microphone has had to stop with words in the line already: that the rest was not heard. */
export const LOST_SAYS = 'Pixel Reel stopped hearing you. Type the rest.';

/** What the box says where the microphone has stopped and heard nothing: the key has no word on it, so it is named for its picture. */
export const NOTHING_HEARD = 'Nothing was heard. Press the microphone to try again.';

/** The shortest, in ms, one go at listening may last and be begun again: a browser that ends every go at once would be asked for ever. */
const GO_LEAST = 1000;

/**
 * Whether this browser, asked to go on listening, hands each half-heard piece over as if it were final: Chrome on Android before 157
 * (November 2026), and every browser made from one. "My uncle keeps" was written "mymy unclemy uncle keeps", and nothing heard who to ring
 * in it (24 Dec 2026). Not asked to, it hands them over rightly; it stops at the first long pause either way.
 */
export const piecesAreFinal = (agent = '') => /\bAndroid\b/.test(agent) && Number(/\bChrome\/(\d+)/.exec(agent)?.[1] ?? 0) < 157;

/**
 * The words of a browser's results. Such a phone, asked for the computer's page, does not say it is one, so its half-heard pieces are known by
 * what they are: marked final with no confidence at all, where a final word has some. The next takes the place of each, whatever it says, as it changes its mind
 * ("how do I tell my door", then "how do I tell my daughter"); and so does one that begins with the whole of the one before.
 */
export function heardWords(results) {
  const pieces = [...results].map((result) => result[0].transcript), halves = [...results].map((result) => result.isFinal === true && result[0].confidence === 0), plain = (piece) => ` ${piece} `.toLowerCase().replace(/\s+/g, ' ');
  return pieces.filter((piece, i) => i === pieces.length - 1 || !(halves[i] || plain(pieces[i + 1]).startsWith(plain(piece)))).join('').replace(/\s+/g, ' ');
}

/** What an empty line says while the microphone listens: the words said are written there. */
export const LISTENING_HINT = 'Listening…';

/**
 * How the microphone hears what is said, in this browser: the browser's own speech recognition,
 * or null where it has none that works, and the service must hear it instead. Brave has the
 * name but no service behind it: every go ends in a network error, so it is treated as
 * having none. So is Firefox: since version 160 (10 Nov 2026) it has one on a computer, which must
 * be downloaded first, and until it is, started, it says nothing at all: no start, no error, no end
 * (162, 24 Dec 2026). The box said "Listening" and heard nobody. As boot.js has it.
 */
export function speechHere(scope = globalThis) {
  if (scope.navigator?.brave || /\bFirefox\//.test(scope.navigator?.userAgent)) return null;
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

/** Tells the rest of the page how it goes with what is in the box, for Reelie to act out (feed.js). True where he has taken it on himself. */
/** The dark a question pressed on the examples' wall is shown in, on its way to its reel (boot.js), is over: something here is to be read or done first. */
const offWay = () => { const root = document.documentElement; if (root?.dataset.curtain) delete root.dataset.curtain; };

const tellPage = (type, detail = null) => document.dispatchEvent?.(new CustomEvent(type, { detail, cancelable: true })) === false;

/** A small square picture of a photo, to show it in the box, or null if this browser cannot draw it. */
async function thumbOf(file) {
  try {
    const picture = await createImageBitmap(file), side = 88;
    const canvas = Object.assign(document.createElement('canvas'), { width: side, height: side, className: 'mynotes-thumb' });
    const scale = Math.max(side / picture.width, side / picture.height), wide = picture.width * scale, high = picture.height * scale;
    canvas.getContext('2d').drawImage(picture, (side - wide) / 2, (side - high) / 2, wide, high);
    picture.close();
    canvas.setAttribute('aria-hidden', 'true');
    return canvas;
  } catch {
    return null;
  }
}

/**
 * Keys pressed in the box that leave the microphone listening: Enter asks for the reel (after the last words), Tab
 * leaves the box, and Shift, Ctrl, Alt and the command key by themselves change nothing. Any other key stops it.
 */
const LEAVES_IT_LISTENING = new Set(['Enter', 'Tab', 'Shift', 'Control', 'Alt', 'Meta']);

/** The least a phone's keyboard takes of the screen, in pixels: less than this missing is a browser's own bar coming or going. */
export const KEYBOARD_LEAST = 150;

/**
 * Whether a key pressed on the home page starts writing in the box, wherever on the page the keyboard is:
 * a letter, a figure or a mark by itself. Not Space, which moves the page down, nor a key held
 * with Ctrl, Alt or the command key, which is the browser's.
 */
export const startsNote = ({ key = '', ctrlKey = false, altKey = false, metaKey = false, isComposing = false } = {}) =>
  [...key].length === 1 && key !== ' ' && !ctrlKey && !altKey && !metaKey && !isComposing;

/**
 * Whether a key pressed asks for the reel to be made. In the box (`inBox`): Enter, as it sends what is written
 * in every chat box, with Ctrl or a Mac's Command or without; Shift and Enter is a new line. Anywhere else on the
 * page: Enter with Ctrl or Command, as Enter alone is the browser's (it presses what has the keyboard).
 */
export const makesReel = ({ key = '', ctrlKey = false, metaKey = false, altKey = false, shiftKey = false, isComposing = false, repeat = false } = {}, { inBox = false } = {}) =>
  key === 'Enter' && (inBox || ctrlKey || metaKey) && !altKey && !shiftKey && !isComposing && !repeat;

/**
 * Whether Enter pressed in the box, after the words `before` it, starts a new line instead, as in an email: after a colon or
 * a comma, with only spaces or new lines since, what is written is not finished ("A letter from my energy company says:"
 * became a reel of six words, usability test N1, 12 Dec 2026, Maureen). With Ctrl or Command it still makes the reel.
 */
export const goesOn = ({ ctrlKey = false, metaKey = false } = {}, before = '') => !ctrlKey && !metaKey && /[:,]\s*$/.test(before);

/**
 * How many pixels the page goes up so that the button that makes the reel is in sight above a
 * phone's keyboard, or the foot of the screen: the button's foot (`makeBottom`) to the foot of what
 * the keyboard leaves showing (`viewTop`, `viewHeight`: the visual viewport), and never so far that the line being
 * written in (`boxTop`) goes under the top bar (`head` pixels of it showing). 0 when the
 * button is in sight already. All from the top of the page as it is laid out on the screen.
 */
export const clearOfKeyboard = ({ boxTop = 0, makeBottom = 0, viewTop = 0, viewHeight = 0, head = 0, gap = 8 } = {}) => {
  const under = makeBottom + gap - (viewTop + viewHeight);
  if (!(under > 0)) return 0;
  return Math.max(0, Math.round(Math.min(under, boxTop - gap - (viewTop + head))));
};

/**
 * How much of who to ring must show, from the top of its card: down to its first number, or to its second (Childline's, under "In danger now? Call 999") where that leaves the line being written
 * a good part of `room`. `feet` are how far down the card each number ends. 0 where it has none.
 */
export const peekOf = ([first = 0, second = 0] = [], room = 0) => (first ? Math.ceil((second && second <= room * 0.7 ? second : first) + 8) : 0);

/**
 * How many pixels the card of who to ring comes up from its place under the button, so that its first `peek` pixels show over a phone's keyboard, or the foot of the screen (`foot`): 0 where they
 * do. `top` is where it stands by itself, and `line` the top of the line it answers: where that is further down the page than anybody can see, it stays with it. The rest of the card stays
 * behind the keyboard, and it goes back as the keyboard goes. Nothing else holds it down: on a phone on its side there is hardly room for the number, and the number is what must show.
 */
export const riseOf = ({ top = 0, peek = 0, foot = 0, line = 0 } = {}) => (peek && line < foot ? Math.max(0, Math.round(top + peek - foot)) : 0);

/** How long the button hears no press where the card with who to ring has just stood over it: a finger on its way to 999 as the keyboard goes was on the button, and their reel began. */
export const JUST_LEFT_MS = 1000;
/** Whether that card, from `card.top` to `card.bottom`, stands over the button. */
export const standsOver = (card, key) => card.top < key.bottom && card.bottom > key.top;

/**
 * Whether what has the keyboard (`el`) takes typing or a paste itself, so the page leaves it
 * alone: somewhere to write, a list to choose from, a player (whose keys are its own), or
 * anything in a panel laid over the page.
 */
export const takesKeys = (el) => Boolean(el?.closest?.('input, textarea, select, [contenteditable], .reel, dialog'));

/**
 * `words` put into a line that says `value`, in place of what is chosen in it (`start` to
 * `end`), as far as the `most` letters it holds allow: { value, caret, cut }, `cut` when some
 * were left out.
 */
export function writtenIn(value, words, { start = value.length, end = start, most = NOTE_MAX } = {}) {
  const fits = words.slice(0, Math.max(0, most - value.length + (end - start)));
  return { value: value.slice(0, start) + fits + value.slice(end), caret: start + fits.length, cut: fits.length < words.length };
}

/**
 * What the box says when more words are pasted into it than it holds: beside a reel, it is
 * for a question or a thought, so a whole letter has a better place.
 */
export const cutShort = (first = false) => (first
  ? `That is more than ${TEXT_MAX.toLocaleString('en-GB')} letters, so only the start of it went in.`
  : `Here it can be ${NOTE_MAX} letters, so only the start of that went in. To make a reel of all of it, paste it in the box on the home page.`);

/** What the box says once the link in it is taken out. */
const LINK_GONE = 'Link removed.';

/**
 * Whether what the box says is done with, by what is in it now: that only the start of something went in, once less than half of what it holds is left, as
 * that is no longer it; or that the link is gone, once there is one again. The line stood under "Why is the sea salty?", all of which was there (24 Dec 2026).
 */
export const outdated = (said, { words, link, first = false }) => (said === cutShort(first) && words.length < (first ? TEXT_MAX : NOTE_MAX) / 2) || (said === LINK_GONE && Boolean(link));

/** And what it says when more is said into the microphone than its `most` letters: it has stopped listening. */
export const fullSays = (most) => `The box is full, at ${most.toLocaleString('en-GB')} letters. The last of what you said is not in it.`;

/**
 * Wakes the box on a reel's page, for reel `id` (`make` on the home page, with `first`). Gives back
 * { ready(), gone(), add(), file() }: the page says when the reel can be followed (it is ready to play),
 * or has gone or failed. `from` is where its steps are counted from (count.js).
 */
export function startNotes(id, { first = false, from = first ? 'make' : 'notes' } = {}) {
  const panel = document.getElementById('mynotes');
  if (!panel) return { ready() {}, gone() {} };
  const list = document.getElementById('mynotes-list'), form = document.getElementById('mynotes-add'), box = document.getElementById('mynotes-box');
  const mic = document.getElementById('mynotes-mic'), make = document.getElementById('mynotes-make'), says = document.getElementById('mynotes-says');
  const filer = document.getElementById('mynotes-file'), files = document.getElementById('mynotes-files');
  const trying = document.getElementById('mynotes-try');   // things to try, on the home page while nothing of the visitor's own is in the box
  const tries = [...trying?.querySelectorAll('button[data-try-note]') ?? []];
  // the question each one asks is the page's own, never the words on it: a browser that translates the page changes those, and
  // pressed then, a ready question put the translated words in the box and played nothing (24 Dec 2026)
  const asks = (one) => one.dataset.tryNote;
  const turn = document.getElementById('mynotes-turn'), turnSays = document.getElementById('mynotes-try-says');   // other things to try
  const paper = document.getElementById('mynotes-paper'), globe = document.getElementById('mynotes-link'), crossed = document.getElementById('mynotes-cross');
  const storage = deviceStorage();
  const tab = tabStorage();   // what is in the box, and what kind of file (droppedFile)
  const cameWith = fileBack(tab, id);   // back from Google, with the photo that was in the box
  const dropped = cameWith || files.files?.length ? null : droppedFile(tab, id);   // read before the box is first drawn, which keeps what it has now; and none was, where one was chosen before this had come
  // where the service has the front door on, a reel made here carries a robot check (door.js): fetched as somebody starts
  // on the box, so it is ready by the press, and shown, under the box, only if Cloudflare wants a press of its own
  const door = startDoor(), check = door?.check(document.getElementById('mynotes-check')) ?? null;
  if (check) for (const started of ['input', 'change']) panel.addEventListener(started, () => check.warm());
  // signed in after the box asked for it: what it said is done with, and Make it is there for the next press
  addEventListener('pixelreel-account', (e) => {
    if (e.detail?.elsewhere) sayIn(says, ELSEWHERE_SAYS.box);
    if (!e.detail?.signedIn) return;
    if ([...Object.values(SIGN_UP_SAYS), ELSEWHERE_SAYS.box].includes(saidIn(says))) says.textContent = '';
    // and where Make it was what sent them to sign in, their reel is made now, with no second press (WANTED)
    const wanted = busy ? null : takeWanted(storage, id, { file: Boolean(clipped), notes: given(), own: tab, here: e.detail.here });
    if (!wanted) return;
    if (!given().length) {   // the tab their email's link opened: what they pressed it for was typed in another
      ({ link, words: box.value } = keptAs(wanted.notes, { first }));
      draw();
      grow();
      lookNow();
    }
    // asked as more about a reel, which a page opened again has forgotten, and which is offered for ten minutes only, where a sign-in may take thirty (25 Dec 2026)
    if (wanted.more) askAbout(wanted.more);
    joining = true;
    // sent back from Google to the top of a page with the box far down it, they saw nothing of their question, nor that it was being made
    const { top, bottom } = panel.getBoundingClientRect();
    if (bottom <= 0 || top >= innerHeight) panel.scrollIntoView({ block: 'center' });
    submit(form);
  });
  door?.leaves(() => unkept() && given().length > 0);
  // the panel closed with nobody signed in, and no email on its way: they thought better of it
  if (door) document.getElementById('account')?.addEventListener('close', () => { if (document.documentElement.dataset.account !== 'in' && !door.waiting()) dropWanted(storage); });
  const most = first ? TEXT_MAX : NOTE_MAX;
  const paid = first && /^#paid=yes/.test(globalThis.location?.hash ?? '') ? broughtOn(tab, id) : null;   // back from paying for more, with what they wanted it for (SHORT)
  // what was left in it last time, and under that what something shared from a phone was put over (putAside), which is in the box where nothing else is
  const left = readNotes(tab, id), under = `${id}:under`, below = readNotes(tab, under), kept = keptAs(left.length ? left : below, { first });
  let link = kept.link;   // the link given, shown as one (linkLook)
  // words typed while the page's scripts were still on their way (a slow phone's first visit) stay where they are:
  // what was kept last time goes back only into an empty line (bug hunt F2, 12 Dec 2026)
  box.value = (box.value.trim() ? box.value : kept.words).slice(0, most);
  keepWords(tab, `${TAB_WORDS_AT.early}${id}`, []);   // boot.js kept them till now: this does, from here on
  // words already in it as the scripts arrive, typed or kept, fire no input of their own: the check starts as the page has
  // loaded, or on a slow phone it was fetched only at the press, which then waited 14 s on it (phones hunt F7, 18 Dec 2026).
  // Not before: Cloudflare's script and frame would hold the page's load back, and what waits for it (the offline helper)
  // with it. And as Make it is come near, as the remakes' buttons do (watch.js)
  const warmIfGiven = () => { if (box.value.trim() || link) check.warm(); };
  if (check && document.readyState === 'complete') warmIfGiven();
  else if (check) addEventListener('load', warmIfGiven, { once: true });
  if (check) for (const near of ['pointerenter', 'focus']) make.addEventListener(near, () => check.warm());
  // What stops a reel is said under the box, which with a photo or a long letter in it is under the foot of the screen: a file turned
  // away, or no internet, looked as if the button did nothing (looks round, 18 Dec 2026, 320 to 390 wide; 24 Dec 2026, 11 presses of 36)
  const sightOf = (block = 'nearest') => says.scrollIntoView({ block, behavior: calm() ? 'auto' : 'smooth' });
  const tell = (words) => { sayIn(says, words); sayAside(); sightOf(); };
  /** Where the bar over the page ends, from the top of the screen: on a phone on its side it goes up with the page. */
  const barFoot = () => Math.max(0, document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0);
  // beside a reel drawn as made, from the first moment: who somebody is may be known before the reel has come, and what they signed in to have made was refused as asked too soon, and dropped (25 Dec 2026)
  let followable = document.getElementById('watch')?.dataset.state === 'ready', busy = false, went = null;   // and the reel last asked for here, for a page kept whole for Back
  let early = null;   // what Make it was pressed for before this reel was made to its end: { notes, clipped }
  let clipping = Promise.resolve();   // a photo or PDF that is still being looked at, or blacked out (rubOut): the reel waits for it
  let halts = 0;   // how many times what was given could not go in, or not all of it, and the box said so
  let beingRead = 0;   // how many of those there are now
  const looksAt = (next) => { beingRead++; clipping = clipping.then(next).finally(() => { beingRead--; }); return clipping; };
  /** Once nothing is, whatever was begun meanwhile. */
  const clippedOn = async () => { for (let last = null; last !== clipping;) { last = clipping; await last; } };
  let joining = false;   // while the reel being asked for is the one they signed in to make
  let letter = {};   // whose the letter in the box is, as its pages said so far (spotsOn): its next page may have only their name
  let clipped = cameWith && { ...cameWith, thumb: null };   // the photo or PDF given with it: { file, type, name, thumb }
  // An emergency, said over everything else about the reel, and at once: before the service is asked, or whether it can be reached
  // (urgent.js). As somebody types it waits until they stop, or "my chest" would be told 999 on its way to "my chest of drawers".
  // What the rules are not sure of is said gently, and only once no reel can be made (`unmade`), as a reel's writer judges it better
  const urgent = document.getElementById('mynotes-urgent');
  let stoodOver = stoppedRing(tab);
  let promised = false;   // whether all it hears is that promise: the reel's page is told, as it is told of any trouble
  let unmade = false, looking = null, told = null, pressedOver = null;   // `pressedOver`: the words turned away once with the line up
  let read = null;   // the words being read for it, or read last: { words, steps, said }. So Make it pressed over a long page goes on from where that is, and reads nothing twice
  /** Reads on in what is in the box, for `most` ms or to its end: what is heard in it, or null where there is more to read. */
  const readOn = (most = Infinity) => {
    if (read?.words !== box.value) read = { words: box.value, steps: hearing(box.value), said: null };
    for (const from = performance.now(); !read.said && performance.now() - from < most;) { const { done, value } = read.steps.next(); if (done) read.said = value ?? { kind: null, heard: null, promise: false }; }
    return read.said;
  };
  /** Looks as lookNow does, once they stop, and a little at a time: a long page read all at once left a phone deaf for seconds (25 Dec 2026). */
  function lookSoon() {
    looking = null;
    if (busy) return;
    if (!box.value.trim() || readOn(READ_MS)) lookNow();
    else looking = setTimeout(lookSoon, 0);
  }
  function lookNow() {
    clearTimeout(looking);
    looking = null;
    const before = told, typed = Boolean(box.value.trim());   // an empty box asks no rule: the first time any is asked it is built, and all of them held a slow phone for a tenth of a second as the page opened (24 Dec 2026)
    if (!typed) read = null;   // nothing of theirs is held once it has left the box
    const { kind, heard, promise } = typed ? readOn() : { kind: null, heard: null, promise: false };   // or it is their own trouble, and there is somebody to ring (trouble.js)
    // but for a school's letter with a promise in it that nobody will be left out: one calm line leads to who to ring, till Claude has read it (watch.js)
    const own = promise ? null : heard, calm = own !== heard;
    promised = calm && !kind;
    told = own ? `own-${own}` : kind === 'unsure' && !unmade && !paused ? null : kind;
    const stands = told ?? stoodOver;   // or who to ring stood over the reel they have just stopped: it stays over this page, whatever is typed next
    if (stands?.startsWith('own-')) sayTrouble(urgent, stands.slice(4), currentPlace(storage), Date.now(), { also: goesUnder(stands.slice(4), box.value), grown: grownUpTells(box.value) });
    else if (calm && !stands) {
      if (!['own-maybe', 'own-talk'].includes(urgent?.dataset.kind)) sayTrouble(urgent, null);   // (its key pressed, who to ring stays)
      sayMaybe(urgent, currentPlace(storage));
    } else sayUrgentToo(urgent, stands, callsNow(stands) ? alsoIn(box.value) : null, currentPlace(storage));
    urgent?.ownerDocument?.documentElement.toggleAttribute('data-ring', ringing());   // and while it stands nothing on the page plays: the letter, its jokes and who eats it (first.css, scenery.js), or a reel's faces (watch.js)
    keep();   // or keeps nothing of it, now that who to ring shows
    if (told !== before) { raise(); if (told) makeInSight({ grew: true }); }
    return own ? told : kind;
  }
  addEventListener('place', () => sayAgain(urgent, currentPlace(storage)));   // another country was chosen in the bar
  let sending = null;     // while it is on its way with a reel asked for: stopped by its X (an AbortController)
  let listening = null;   // the microphone, while it is on
  let finishing = false;  // while the last words said are written down, after the microphone was pressed to stop
  let givingUp = null;    // the most finishing may take
  // the things to try, offered whatever is in the box, once a reel cannot be made of it (offerReady); and what the
  // visitor had in the box while one of them is picked over it, to come back when it is taken out again
  let offering = false, aside = left.length && below.length ? { ...keptAs(below, { first }), clipped: null } : null;
  /** Puts what is in the box to one side, with anything there already, and the photo or PDF `clip` in it; not a thing to try, which is on the page. Words that show who to ring (`rang`) are kept nowhere there either (keep). */
  const putAside = (clip = clipped) => {
    if (picked() || !(link || clip || box.value.trim())) return;
    lookNow();
    aside = { ...keptAs([...given(), ...(aside ? notesOf(aside, { first }) : [])], { first }), clipped: clip ?? aside?.clipped ?? null, rang: ringing() || Boolean(aside?.rang) };
  };
  /** Puts back in the box what waits to one side: beside a photo or a PDF there alone, as a question about it may be; else the two change places. */
  const putBack = () => {
    if (busy || !aside || picked()) return;
    const was = aside, beside = clipped && !was.clipped && !link && !box.value.trim();
    aside = null;
    if (!beside) { putAside(); clipped = was.clipped ?? null; }
    ({ link, words: box.value } = was);
    draw();
    grow();
    lookNow();
    says.textContent = '';
    sayAside();
    box.focus();
  };
  /** Says after anything else said there, once, that what was in the box is kept, and has the key that puts it back. */
  let asideLine = null;
  const sayAside = () => {
    if (!aside || picked()) return;
    if (!asideLine) {
      const back = Object.assign(el('button', 'plain-btn', ASIDE_SAYS.back), { type: 'button' });
      back.addEventListener('click', putBack);
      asideLine = el('span', 'mynotes-aside');
      asideLine.append(` ${ASIDE_SAYS.kept} `, back);
    }
    says.append(asideLine);
  };
  // once offering them, whether none of the things to try is kept for the visitor (offerOnly), and the service asked which are
  let noneReady = false, readyAsked = null;
  // once the service has said no reel can be made for anyone just now (offerReady): Make it is not gold for the visitor's
  // own words, which would only be turned away again, but is for a thing to try picked over them, which still plays
  let paused = false;
  // Ask more about (the reel), ticked under the home page's box for a few minutes after a reel made here was watched
  // (moreAbout): Make it then makes the next of that reel, as the box beside it does, told the reels that led to it
  const moreSet = first ? document.getElementById('mynotes-more') : null, moreTick = document.getElementById('mynotes-more-on');
  let more = null;   // the reel asked more about, while it is ticked: { id, called }
  panel.hidden = false;
  // each step towards a reel is counted (count.js), from the home page or from the box beside a reel, never what was written
  const counted = new Set();
  const step = (name, more = {}) => count('make_step', { step: name, from, ...more });
  const stepOnce = (name, more) => { if (!counted.has(name)) { counted.add(name); step(name, more); } };

  const el = (tag, cls, text) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, text ? { textContent: text } : {});
  /** An X that takes what was given with the box out of it, named for a screen reader by what it removes. It is still in hand, so it goes at once. */
  const cross = (removes) => {
    const remove = Object.assign(el('button', 'mynotes-key mynotes-x'), { type: 'button' });
    remove.setAttribute('aria-label', removes);
    remove.append(crossed.content.firstElementChild.cloneNode(true));
    return remove;
  };

  const given = () => notesOf({ link, words: box.value }, { first });
  // while a thing to try is picked over what the visitor had, what is kept is still theirs; and where who to ring shows nothing is kept, so
  // a child's words are in no box as the page is opened again, by them or by whoever has the tablet next (24 Dec 2026)
  const ringing = () => Boolean(urgent && !urgent.hidden && urgent.dataset.kind !== 'own-maybe');
  // nor of what is typed under a reel that is on no list: no rule could know it for somebody's own trouble, as the reel over it does
  const film = document.querySelector?.('.watch-in'), unkept = () => Boolean(urgent && !urgent.hidden) || film?.dataset?.away !== undefined;   // (nor under the calm line: nobody has read it yet)
  const keep = () => {
    const over = aside && !aside.rang ? notesOf(aside, { first }) : [], tried = aside && picked();
    writeNotes(tab, id, unkept() ? [] : tried ? over : given());
    writeNotes(tab, under, unkept() || tried ? [] : over);
  };
  /**
   * The thing to try that was pressed, while it is all there is in the box: it stays where it was, ticked, and its words
   * are in the line, for Make it to make. Not one this screen shows no longer (a phone shows two, a wider screen four).
   */
  // whether one of the things to try is on the screen: those waiting keep their places out of sight (site.css), and all go with the list
  // the words that came back without their file (dropped), as they were: Make it is not lit for them, and the first press says
  // so again, for nothing, as a letter's question with no letter spent one of the visitor's reels. The next press is theirs.
  let bereft = null, addedNow = null;   // and what the line says of the photo or document just added, which gives way to what is said next
  const nothing = () => !given().length && !clipped;   // to make a reel from
  /** The front page's film, where its key stands beside it with nothing in the box, no reel of theirs being asked about, nothing said under it (why a photo was taken out, say), and nobody to ring: what a press of that key plays (playsFilm). Or null. */
  const filmHere = () => {
    if (!first || more || clipped || link || box.value || (says.textContent && saidIn(says) !== NOTHING_SAYS) || document.documentElement.hasAttribute?.('data-ring')) return null;
    const film = document.querySelector?.('#first-film .ff-press');
    return film?.offsetWidth ? film : null;
  };
  const lacksFile = () => bereft !== null && !link && !clipped && box.value === bereft;
  const inSight = (one) => one.getClientRects().length > 0 && getComputedStyle(one).visibility !== 'hidden';
  const picked = () => (!link && !clipped ? tries.find((one) => box.value.trim() && asks(one) === box.value.trim() && inSight(one)) ?? null : null);
  function settle() {
    const words = Boolean(box.value.trim());
    // (not while a reel is asked for: the box empties as its page comes, which says the line itself, and it would blink)
    clearTimeout(looking);
    if (!words && !busy) lookNow();
    else looking = setTimeout(lookSoon, URGENT_MS);
    // a link in the line that cannot be read (a video, a closed site, a PDF) is said to be one as it is put there, and Make it is not gold for it:
    // said only once it was pressed, and left gold over the link it had just turned away, it asked to be pressed again (round 155, Priya)
    const refused = words && !clipped && cannotRead(box.value);   // beside a photo or a document no page is opened, which is said (shut, below), so there is nothing to refuse
    if (refused) { if (saidIn(says) !== refused) { sayIn(says, refused); sayAside(); } } else if (UNREAD_SAYS.includes(saidIn(says)) || (saidIn(says) === NOTHING_SAYS && (link || clipped || saysSomething(box.value)))) { says.textContent = ''; sayAside(); }   // whose key went with it: a shared video's link deleted, and the question it had been put over was gone
    if (outdated(saidIn(says), { words: box.value, link, first })) { says.textContent = ''; sayAside(); }
    // nor is one opened beside a photo or a document, which is said as soon as both are there
    const shut = clipped && (link || linksAmong(box.value).length) ? unopenedSays(fileKindOf(clipped.type)) : null;
    if (shut && (!says.textContent || (addedNow && saidIn(says) === addedNow))) sayIn(says, shut);
    else if (!shut && ['picture', 'pdf'].some((kind) => saidIn(says) === unopenedSays(kind))) says.textContent = '';
    // a link to a reel that is there already is said to be one, with the way to it, before a press; Make it opens it too
    const there = clipped || busy ? null : reelLinkIn(given().join('\n'), globalThis.location?.host);
    if (there && says.querySelector?.('a')?.getAttribute('href') !== there) says.replaceChildren(saidAs(MADE_SAYS), ' ', Object.assign(document.createElement('a'), { className: 'mynotes-ready', textContent: FOUND_SAYS.watch, href: there }));
    else if (!there && saidIn(says) === MADE_SAYS) says.textContent = '';
    // With nothing to make a reel from yet, the button can still be pressed: that plays the front page's
    // film where it is in sight, or says what to do and puts the cursor in the line.
    make.disabled = busy;   // beside a reel still being made it is there too, and says why it waits: with no key in it, five strangers of five took the box for broken (25 Dec 2026)
    for (const key of list.querySelectorAll?.('.mynotes-pen') ?? []) key.disabled = busy;   // too late for it: the X beside it stops one being sent
    for (const key of list.querySelectorAll?.('.is-link .mynotes-x') ?? []) key.disabled = busy;   // a link has gone already: "Link removed.", and its reel came all the same (25 Dec 2026)
    make.setAttribute('aria-disabled', String((!canMake({ link: Boolean(link), clipped: Boolean(clipped), words: words && !refused && saysSomething(box.value) }) && !filmHere()) || (paused && !(trying && picked())) || lacksFile()));   // with nothing in it, it plays the film: never told as unavailable
    // with nothing given yet, Make it is waiting for it, not off: site.css draws it ready for words, not gold, as it cannot make
    // a reel yet. Drawn off, as it still is for what cannot be made, every visitor of flow round 1216f asked if it was broken
    make.classList.toggle('is-empty', !words && !link && !clipped && !paused);
    mic.disabled = finishing;
    mic.classList.toggle('is-finishing', finishing);
    filer.disabled = busy;
    if (trying) {
      const ticked = picked();
      // the things to try give way, keeping their room, to anything of the visitor's own, unless they are offered instead of it
      trying.hidden = offering ? noneReady : !ticked && (words || Boolean(link) || Boolean(clipped));
      for (const one of tries) {
        one.disabled = busy;
        one.setAttribute('aria-pressed', String(one === ticked));
      }
      if (turn) turn.disabled = busy;
      // offered, with no more than the screen shows (offerOnly), the arrow round has no others to bring up; a phone turned may show fewer
      if (turn && offering) turn.hidden = !tries.some((one) => one.isConnected && !inSight(one));
    }
  }

  /** The link given, as the box shows it (linkLook): its site, and its page, one line each, and its X. The whole address is its title, for a mouse held over it. */
  function linkItem() {
    const { site, page } = linkLook(link);
    const item = el('li', 'mynotes-note is-link'), words = el('p', 'mynotes-link-words');
    item.title = link;
    words.append(el('span', 'mynotes-link-site', site), ...(page ? [el('span', 'mynotes-link-page', page)] : []));
    const remove = cross('Remove this link');
    item.append(globe.content.firstElementChild.cloneNode(true), words, remove);
    remove.addEventListener('click', () => {
      link = null;
      if (!clipped && !box.value.trim()) putBack();   // nothing is left of what was shared
      sayIn(says, LINK_GONE);
      draw();
      keep();
      box.focus();
    });
    return item;
  }

  /** The photo, PDF or Word document, and what happens to it. */
  function clipItem() {
    const kind = givenKind(clipped), what = { pdf: 'PDF', docx: 'Document', picture: photosSay(clipped.photos) }[kind];
    const item = el('li', 'mynotes-note is-file'), words = el('p', null, kind === 'picture' ? what : clipped.name || what);
    const told = el('p', 'mynotes-file-says');
    const [reads, keeps] = clipped.photos > 1 && kind === 'picture' ? FILES_SAY : FILE_SAYS;
    told.append(el('span', 'whole', reads), ' ', el('span', 'whole', keeps));
    const remove = cross(`Remove ${clipped.photos > 1 && kind === 'picture' ? 'these' : 'this'} ${kind === 'pdf' ? 'PDF' : what.toLowerCase()}`);
    // read in this order: what it is, what happens to it, the pen to black out what is private on a photo, and its X
    item.append(clipped.thumb ?? paper.content.firstElementChild.cloneNode(true), words, told, ...(fileKindOf(clipped.type) === 'picture' ? [penKey(rubOut, clipped.black)] : []), remove);
    remove.addEventListener('click', () => {
      sending?.abort();   // taken out while it is being sent, it is not sent, and no reel is made of it
      clipped = null;
      if (!link && !box.value.trim()) putBack();
      says.textContent = `${what} removed.`;
      draw();
      box.focus();
    });
    return item;
  }

  /** The black pen, over the photos in the box: what is rubbed out there takes their place here. A reel waits for it from the press that opens it, as it does for a photo still being looked at (`clipping`), and it for one of those. */
  let penOut = false;
  function rubOut() {
    if (busy || penOut) return;
    penOut = true;
    looksAt(async () => {
      const clip = clipped;
      try {
        if (clip && !busy && fileKindOf(clip.type) === 'picture' && await penned(clip, blackOut)) {
          if (clipped === clip) shown = null;   // the same one, with another picture in it: the page is told again
          draw();
          if (!taken && clipped === clip) says.textContent = clip.told;   // or he says it
        }
      } catch {
        const rubbed = !clip.file;
        if (rubbed && clipped === clip) clipped = null;
        if (rubbed && aside?.clipped === clip) aside.clipped = null;
        draw();
        tell(rubbed ? UNBLACKED_SAYS : PEN_SAYS);
      }
      penOut = false;
      (list.querySelector('.mynotes-pen') ?? filer).focus();
    });
  }

  let hint = box.placeholder;   // what the line is for, while nothing is given with it
  // given a link, a photo or a PDF, the line is for what to ask about it, as beside a reel; while the microphone listens,
  // it says so where the words will be written
  const hintNow = () => (listening && !finishing ? LISTENING_HINT : link || clipped ? ABOUT_HINT : hint);
  let shown = null, taken = false;   // the file the rest of the page was last told of, and whether Reelie has it in his hands (feed.js)
  function draw() {
    if (clipped !== shown) { shown = clipped; taken = tellPage('boxfile', clipped); }
    list.replaceChildren(...(link ? [linkItem()] : []), ...(clipped ? [clipItem()] : []));
    box.placeholder = hintNow();
    const file = clipped ?? aside?.clipped;   // the visitor's own, while a thing to try is picked over it
    keepFileKind(tab, id, file ? givenKind(file) : null);
    settle();
  }
  // the ways to begin beside the box of somebody signed in (front.mjs): the line asks for that, with the keyboard in it. It never
  // begins a reel by itself, nor touches what is in the box already
  for (const start of first ? document.querySelectorAll('[data-starter]') : []) {
    start.addEventListener('click', () => {
      hint = start.dataset.starter;
      box.placeholder = hintNow();
      if (big) document.getElementById('mynotes-hint').textContent = hint;   // where it stands under the big words instead
      box.focus();
    });
    wakes(start);
  }

  /**
   * Puts `words` in the box as given: a link alone as a link, if none is there yet and the line is empty, with what came with it in the line; anything else into the line,
   * where the caret is, or, `apart` (a file, something dropped), on a line of its own after what is there: a letter was run into the question, and two links into one that
   * is nowhere (24 Dec 2026). `how` it got there is counted.
   */
  function put(words, { how = 'typed', apart = false } = {}) {
    const lone = loneLink(words);
    if (lone && !link && !box.value.trim()) {
      link = lone;
      box.value = besideLink(words, lone).slice(0, most);
      box.setSelectionRange?.(box.value.length, box.value.length);
      stepOnce('note_added', { how: 'link' });
      grow();
      draw();
      if (box.value) grown();
    } else {
      const wrote = apart && box.value.trim() ? writtenIn(`${box.value.trimEnd()}\n`, String(words ?? ''), { most }) : writtenIn(box.value, String(words ?? ''), { start: box.selectionStart ?? box.value.length, end: box.selectionEnd ?? box.value.length, most });
      box.value = wrote.value;
      box.setSelectionRange?.(wrote.caret, wrote.caret);
      if (wrote.cut) sayIn(says, cutShort(first));
      if (box.value.trim()) stepOnce('note_added', { how });
      grow();
      settle();
      grown();   // pasted anywhere on the page, or dropped: no input for the line to hear
    }
    keep();
  }

  // A phone's keyboard lies over the foot of the page, and the page does not know: the line is kept in sight by the
  // browser, and the button that makes the reel, under the line, was left behind the keyboard (overnight round 8, a
  // teenager in a hurry). While the line has the keyboard, the page goes up just far enough to show the button too:
  // when a phone's keyboard comes, and when the line grows with what is written or pasted in, on a computer too (a
  // shop's paragraph pasted in on a 1366 by 650 laptop grew the line past the foot of the screen, and Make it with it:
  // flow round of 16 Dec 2026, Aisha).
  const view = globalThis.visualViewport;
  function makeInSight({ grew = false } = {}) {
    if (!view || document.activeElement !== box) return;
    if (!grew && view.height > innerHeight - KEYBOARD_LEAST) return;   // no keyboard came: a browser's own bar, or a window made smaller
    if (getComputedStyle(make).visibility === 'hidden') return;   // beside a reel still being made
    const top = document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0;
    const line = box.getBoundingClientRect(), card = cardNow(), sees = { viewTop: view.offsetTop, viewHeight: view.height - (card && card.top + card.peek > card.foot ? card.peek : 0), head: Math.max(0, top - view.offsetTop) };
    let by = clearOfKeyboard({ ...sees, boxTop: line.top, makeBottom: make.getBoundingClientRect().bottom });
    if (card) {   // and what was written last stays in sight over who to ring
      const tall = box.style.height;
      box.style.height = '0';
      const ends = line.top + Math.min(line.height, box.scrollHeight);
      box.style.height = tall;
      by = Math.max(by, clearOfKeyboard({ ...sees, boxTop: ends - (parseFloat(getComputedStyle(box).lineHeight) || 32), makeBottom: ends }));
    }
    if (by) scrollBy({ top: by, behavior: calm() ? 'auto' : 'smooth' });
  }
  view?.addEventListener('resize', () => makeInSight());
  // Who to ring stands under the button, and a phone's keyboard was over it: somebody who typed "my kitchen is on fire" on a small phone saw nothing at all until they put the keyboard
  // away (24 Dec 2026). So while its first number does not show, the same card stands up over the button, on the keyboard's edge or the screen's, and goes back as there is room for it.
  // The one card moved, not a second: it is told once to somebody who listens to the page. A press on it holds it still, as the press itself puts the keyboard away, and 999 must not go
  // from under the finger.
  let risen = 0, heldUntil = 0, leftKey = 0;
  const pane = box.closest?.('.mynotes');   // beside a reel on a laptop it is a column that scrolls by itself (site.css), and ends before the screen does
  const footNow = () => Math.min(view ? view.offsetTop + view.height : globalThis.innerHeight ?? Infinity, pane && pane.scrollHeight > pane.clientHeight + 1 && getComputedStyle(pane).overflowY === 'auto' ? pane.getBoundingClientRect().bottom : Infinity);
  /** The card as it stands by itself: its `top`, how much of it must show (`peek`), and the `foot` of what does show. Null while there is nobody to ring. */
  function cardNow() {
    if (!urgent || urgent.hidden) return null;
    const { top } = urgent.getBoundingClientRect(), foot = footNow();
    return { top: top + risen, foot, peek: peekOf([...urgent.querySelectorAll('.urgent-first a[href^="tel:"], .helplines > li:first-child a[href^="tel:"]')].map((one) => one.getBoundingClientRect().bottom - top), foot - barFoot()) };
  }
  function raise() {
    if (!urgent || Date.now() < heldUntil) return;
    const rises = (card) => (card ? riseOf({ ...card, line: box.getBoundingClientRect().top }) : 0), focused = document.activeElement;
    const folds = Boolean(urgent.querySelector?.('.leave'));
    if (folds) urgent.classList.remove('is-up');
    let card = cardNow(), up = rises(card);
    // up over a keyboard there is less room: Leave now goes in its corner, beside 999, so that the first number shows as it did
    if (up && folds) { urgent.classList.add('is-up'); card = cardNow(); up = rises(card); }
    if (up && focused !== box && form.contains(focused) && focused.getBoundingClientRect().bottom > card.top - up) up = 0;   // never over what somebody has come to with Tab
    if (up === risen) return;
    if (card && up < risen && standsOver(urgent.getBoundingClientRect(), make.getBoundingClientRect())) leftKey = Date.now();
    risen = up;
    urgent.style.transform = up ? `translateY(${-up}px)` : '';
  }
  if (urgent) {
    let soon = null;
    const later = (ms) => { clearTimeout(soon); soon = setTimeout(raise, ms); };
    for (const type of ['resize', 'scroll']) view?.addEventListener(type, raise);
    addEventListener('scroll', raise, { passive: true, capture: true });   // and that column's own, which goes no further up
    addEventListener('resize', raise);
    for (const type of ['focusin', 'focusout']) document.addEventListener(type, () => later(120));
    make.addEventListener('click', (e) => { if (e.detail && Date.now() - leftKey < JUST_LEFT_MS) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true });   // a finger's, not Enter's
    urgent.addEventListener('pointerdown', () => { heldUntil = Date.now() + 700; later(750); });
  }
  // once the line has grown with what was written or pasted in, the button under it has gone down
  let tall = 0;
  const grown = () => { if (box.offsetHeight > tall) makeInSight({ grew: true }); tall = box.offsetHeight; };

  // The line grows with what is in it a whole line at a time, up to eight, then scrolls, so it
  // shows whole lines at the usual letters and at the biggest: it grew to 240 pixels, which
  // in the biggest letters was six lines and a part, and a question of seven sat scrolled the
  // part, its first line cut by its top edge (round 113, Maureen). Its room above and below
  // its words is a border, which does not scroll (site.css). Empty, it is as tall as the words
  // that say what it is for, which take two lines on a small phone with the biggest letters
  // (a browser does not count those words, so they are put in to be measured).
  // Where the page's big words are the line itself (site.css), what is typed is as large as they were, then smaller a step at a
  // time (FITS), as long as it stands in the room they had: so nothing under it moves for a question. Longer than that, it is an
  // ordinary line, which grows as any other does.
  // Something long pasted in stands at no size in that room, and is past the most lines: each key beside it laid all its words out six times over, to find that out again, and
  // beside 10,000 letters a key took 430 milliseconds on a slow phone (24 Dec 2026). So its sizes are not tried, and as it is typed in it is measured no more once it scrolls.
  const big = document.getElementById('mynotes-big');
  let scrolls = false;   // whether what it holds was more than it shows, when last measured
  const typedIn = () => { if (!(scrolls && box.value.length > MANY)) grow(); };
  function grow() {
    const empty = !box.value, long = box.value.length > MANY;
    if (long) box.classList.add('is-long');   // in the letters it is to have before anything is measured: a thousand lines were laid out in the big words' size first, and again in each after it (25 Dec 2026)
    const room = big?.offsetHeight || 0;   // 0 where they are over the box instead, and with a photo or a link, when it is an ordinary line
    if (!long) box.classList.toggle('is-long', !room);
    if (room && !long) {
      box.classList.add('is-long');
      const at = getComputedStyle(box), own = parseFloat(at.fontSize);   // an ordinary line's letters, as large as this reader has them: never any smaller (a question of nine lines came at 16 pixels to somebody who chose the biggest, and a longer one at 23)
      box.classList.remove('is-long');
      const edges = parseFloat(at.borderTopWidth) + parseFloat(at.borderBottomWidth);
      box.style.height = '0';
      if (empty) box.style.removeProperty('--fit');
      if (empty || fitIn(room, (fit) => { box.style.setProperty('--fit', fit); return parseFloat(at.fontSize) < own ? Infinity : box.scrollHeight + edges; })) { box.style.height = `${room}px`; scrolls = false; return; }
      box.classList.add('is-long');
    }
    if (empty) box.value = box.placeholder;
    box.style.height = 'auto';
    box.style.flex = 'none';   // as tall as its words, not as the room it is stretched to fill beside the pictures (site.css, signed in)
    const tall = grownTo(box.scrollHeight, getComputedStyle(box));
    scrolls = box.scrollHeight > tall;
    box.style.height = `${scrolls ? tall : Math.max(room, tall)}px`;   // the big words' room, but for words that scroll: that is no whole number of lines, and the first was cut by its top edge
    box.style.flex = '';
    if (empty) box.value = '';
  }
  // writing at the end of its words, it is at its end: a browser brings only the caret into sight, which is shorter than
  // its line, and left it a pixel or two short, a sliver of the line before over the first
  // what the line held just before each change, to tell a link put in whole (linkCameIn) from one typed: taken after
  // every change, and before one too where the browser says (not for a page's own insertText), in case the page changed it
  let wasIn = box.value;
  // a page of lines that a keyboard puts in by itself, as its clipboard key does, goes in a line at a time, with the page told twice for each: a thousand lines held a slow phone
  // for 23 seconds (25 Dec 2026). The browser says beforehand all that is to come, so it is put in here at once, as a paste is, and told of once. No more than there is room for, as the browser has it
  let inLines = false, telling = null;
  const tellOnce = () => { inLines = false; telling = null; box.dispatchEvent(new Event('input', { bubbles: true })); };
  box.addEventListener('beforeinput', (e) => {
    wasIn = box.value;
    inLines = e?.inputType === 'insertText' && /\n/.test(e.data ?? '');
    if (!inLines || !e.cancelable) return;   // where it will not be stopped it goes in as it did, but is told of once all the same
    e.preventDefault();
    const { selectionStart: from, selectionEnd: to } = box, room = box.maxLength > 0 ? box.maxLength - (box.value.length - (to - from)) : Infinity;
    box.setRangeText(e.data.slice(0, Math.max(0, room)), from, to, 'end');
    tellOnce();
  });
  box.addEventListener('input', (e) => {
    if (!inLines) return;
    e.stopImmediatePropagation();
    telling ??= setTimeout(tellOnce, 0);
  });
  box.addEventListener('input', () => {   // first, so the line is measured, counted and kept as it is left
    const lone = linkCameIn(wasIn, box.value, { held: Boolean(link) });
    if (lone) {   // shown as the one line, as pasted, not the raw address over eight
      const all = box.value;
      box.value = '';
      put(all);
    }
    wasIn = box.value;
  });
  box.addEventListener('input', () => {
    typedIn();
    if (box.selectionEnd === box.value.length) box.scrollTop = box.scrollHeight;
    if (box.value.trim()) stepOnce('note_added', { how: saidIt ? 'said' : 'typed' });
    settle();
    keep();
  });
  box.addEventListener('input', grown);
  box.addEventListener('input', () => {   // no longer what Make it was pressed for
    dropWanted(storage);
    early = null;
    if (saidIn(says) === WAIT_SAYS) says.textContent = '';
  });
  // and it is measured again when its width or its letters change (the screen is turned, Easier reading, a font arriving)
  if (typeof ResizeObserver === 'function') new ResizeObserver(grow).observe(form);
  new MutationObserver(grow).observe(document.documentElement, { attributes: true, attributeFilter: ['data-font', 'data-size', 'data-space'] });
  document.fonts?.ready.then(grow);

  // Enter makes the reel, as it sends in every chat box; Shift and Enter starts a new line, and so does Enter after a colon or a comma
  let offWall = false;   // the question was pressed on the examples' wall (examples.js): this page was only on the way, so Back from the reel goes to the wall
  let forThem = false;   // whether it is pressed for somebody, now, who pressed it as they spoke or before this had come: where nothing is in the box they wanted there to be, not to watch the film (playsFilm)
  let pressedBy = 'button';   // how Make it was pressed, counted: the button, Enter, or a thing to try whose reel is ready (tried)
  const pressWithKeys = () => { pressedBy = 'enter'; make.click(); pressedBy = 'button'; };   // the press is taken at once, so it is told how
  box.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.altKey || e.isComposing) return;
    if (goesOn(e, box.value.slice(0, box.selectionStart))) return;   // the box's own new line
    e.preventDefault();
    if (!makesReel(e, { inBox: true })) return;   // not again for a key held down
    pressWithKeys();
  });

  // Said aloud: the words are written into the line as they are heard, until the microphone is
  // pressed again (or Make it is, or Enter). The browser's own speech recognition hears it where
  // it works; elsewhere (Brave, Firefox) the page records it and the service writes it down
  // (site/js/hearing.js), where the service can.
  const Speech = speechHere(), serviceHears = panel.closest('[data-mic]')?.dataset.mic === 'on' && canRecord();
  let useService = !Speech, before = '', makeAfter = false, saidIt = false;
  /** What the microphone does when pressed, for a screen reader and for a mouse held over it: it has no word on it. Its
   * title alone, which names it too: as its aria-label as well, a screen reader could say it twice (notesHtml). */
  const nameMic = (does) => { mic.title = does; };
  const NO_MIC = 'The microphone is switched off for this page. Type it instead.', NOT_HEARD = 'That could not be heard. Type it instead.';
  let quiet = null;
  const wentQuiet = () => {
    clearTimeout(quiet);
    quiet = setTimeout(() => {
      if (listening && !box.value.trim()) tell(NOTHING_HEARD);   // not a word in all that time: said, rather than the line going plain again
      stopListening();
    }, QUIET_MOST);
  };
  const show = (said) => {
    if (!finishing) wentQuiet();
    const words = `${before} ${said}`.trim();
    box.value = words.slice(0, most);
    grow();
    box.scrollTop = box.scrollHeight;
    settle();   // with words heard, there is something to make a reel from
    keep();
    // more than it holds: it listened on, and wrote none of it. Half of what was asked makes no reel by itself either (handOver)
    if (words.length > most) { handOver(); tell(fullSays(most)); }
  };
  function stopListening({ thenMake = false } = {}) {
    makeAfter = makeAfter || thenMake;
    if (!listening) return;
    const was = listening;
    // never left finishing: a browser that does not say it has stopped, or words that do not come back, are given up on,
    // keeping what is in the line
    clearTimeout(givingUp);
    givingUp = setTimeout(() => {
      if (listening !== was) return;
      listening = null;
      // the last of it still on its way: what is in the line is half a question, and makes no reel by itself, slow or lost
      if (!box.value.trim() || (makeAfter && useService)) { makeAfter = false; tell(box.value.trim() ? LOST_SAYS : NOT_HEARD); }
      was.abort();
      stopped();
    }, FINISH_MOST);
    winding();
    was.stop();
  }
  /** What a line looks like while it listens, or not: said again whenever that changes. */
  function looks() {
    const hears = Boolean(listening) && !finishing;
    mic.classList.toggle('on', hears);
    mic.setAttribute('aria-pressed', String(hears));
    nameMic(hears ? 'Done' : finishing ? 'One moment' : 'Speak');
    panel.classList.toggle('is-listening', hears);
    box.placeholder = hintNow();
    grow();
    settle();
  }
  /**
   * Pressed to stop: it stops listening at once, as the press is seen, and the last words said are written into the
   * line as soon as they are heard. Drawn off (faded) while they were, it looked as if the press had broken it, and
   * Make it was switched off too (16 Dec 2026: "laggy... it might confuse people").
   */
  function winding() {
    if (!listening || finishing) return;
    finishing = true;
    looks();
  }
  /**
   * The box pressed into or typed in while it listens: a word heard wrong is being put right (12 Dec 2026: "half
   * flow" for Hearthstone, and as it was typed over, the words still being heard wrote over the box and took the cursor to the
   * end). The microphone stops at once, keeping what is in the box, and nothing it hears after is written there.
   */
  function handOver() {
    if (!listening) return;
    const was = listening;
    listening = null;   // what it hears from now on is not shown
    makeAfter = false;
    was.abort();
    stopped();
  }
  function stopped() {
    listening = null;
    finishing = false;
    clearTimeout(givingUp);
    clearTimeout(quiet);
    looks();
    if (makeAfter) { makeAfter = false; forThem = true; make.click(); forThem = false; }
  }
  function on(listener) {
    listening = listener;
    finishing = false;
    says.textContent = '';
    sayAside();
    saidIt = true;
    stepOnce('mic_on');
    looks();
  }

  /** Listens by the browser's own ears. `since` is given for a go begun again, by itself, because the last heard nothing: when Speak was pressed. */
  function listenInBrowser(since = null) {
    const heard = new Speech(), begun = Date.now(), again = since !== null;
    let got = false, wrong = false;
    heard.lang = navigator.language || 'en-GB';   // the speaker's own English (en-IE, en-GB), which hears an accent better
    heard.continuous = !piecesAreFinal(navigator.userAgent);
    heard.interimResults = true;
    heard.onresult = (event) => {
      if (listening !== heard) return;
      const said = heardWords(event.results);
      got ||= Boolean(said.trim());
      show(said);
    };
    heard.onerror = (event) => {
      wrong = event.error !== 'no-speech';
      if (again) return;   // said as it ends: nothing was heard
      // a browser with the name and no service behind it: the service hears instead, from now on
      if (event.error === 'network' && serviceHears && !useService) { useService = true; heard.onend = null; listening = null; stopped(); listenWithService(); return; }
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') says.textContent = NO_MIC;
      else if (event.error !== 'aborted' && event.error !== 'no-speech') says.textContent = NOT_HEARD;
    };
    heard.onend = () => {
      if (listening !== heard) return;
      const now = Date.now(), making = makeAfter;
      // a phone stops by itself after five seconds of quiet, and said nothing of it: whoever is slow to begin said it all to a microphone that
      // was off (24 Dec 2026). It goes on listening, for as long as it does on a computer
      if (!got && !wrong && !finishing && now - begun >= GO_LEAST && now - (since ?? begun) < QUIET_MOST && listenInBrowser(since ?? begun)) return;
      stopped();
      if (!got && (!making || nothing()) && !says.textContent) tell(NOTHING_HEARD);
    };
    heard.onstart = () => { if (listening === heard && !again) wentQuiet(); };   // once the browser has been allowed to
    try { heard.start(); } catch { return false; }
    if (again) { listening = heard; return true; }   // looking as it did, its half a minute going on from the press
    on(heard);
    wentQuiet();   // and from the press, for a browser that never says it has begun, nor why not
    return true;
  }

  // Listening from the press itself, as the browser's own recognition does: it used to wait for the microphone to open
  // first, the key drawn off (faded) all that while, and in Brave that looked as if the press had switched it off. The
  // browser opens the microphone (asking first, the first time) while the line already says it listens.
  function listenWithService() {
    let recording = null;
    const held = {
      stop: async () => {
        if (held.stopping) return;
        held.stopping = true;
        if (!recording) { stopped(); return; }   // before the microphone opened: closed as soon as it does (below)
        try {
          const said = await recording.stop();
          if (listening === held) {
            show(said);
            if (!said?.trim() && (!makeAfter || nothing()) && !says.textContent) tell(NOTHING_HEARD);
          }
        } catch {
          // pressed Make it, the rest of what they asked never heard: half a question makes the wrong reel, so it waits for the rest
          if (listening === held) { makeAfter = false; tell(box.value.trim() ? LOST_SAYS : NOT_HEARD); }
        }
        if (listening === held) stopped();
      },
      abort: () => {   // the last words still on their way are not waited for (handOver)
        if (held.stopping) return;
        held.stopping = true;
        recording?.stop().catch(() => {});
      }
    };
    on(held);
    const onText = (said) => { if (listening === held) show(said); };
    const onLost = () => {
      if (listening !== held || held.stopping) return;
      held.abort();
      stopped();
      tell(box.value.trim() ? LOST_SAYS : NOT_HEARD);
    };
    recordForService({ onText, onLost }).then((opened) => {
      recording = opened;
      if (held.stopping) recording.stop().catch(() => {});   // stopped, or typed in, before it opened: nothing was said
      else wentQuiet();
    }, (err) => {
      if (listening !== held) return;
      says.textContent = err?.name === 'NotAllowedError' || err?.name === 'SecurityError' ? NO_MIC : NOT_HEARD;
      stopped();
    });
  }
  // where the service will hear, it makes ready to as the page opens: loading it took longer than the words said
  // (once the box is near the screen: at the end of a long page read by somebody who asks nothing, it held the service's memory for nobody)
  if (useService && serviceHears) {
    const near = globalThis.IntersectionObserver && new IntersectionObserver((seen) => { if (seen.some((one) => one.isIntersecting)) { near.disconnect(); wakeHearing(); } }, { rootMargin: '600px' });
    if (near) near.observe(panel); else wakeHearing();
  }

  // turned to another tab, or the phone put away: nobody is talking to this page now, and it went on listening to the room
  // (24 Dec 2026, Firefox and Brave). What was said until then is written in the line
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopListening(); });

  box.addEventListener('pointerdown', handOver);   // a mouse, a finger or a pen
  box.addEventListener('keydown', (e) => { if (!LEAVES_IT_LISTENING.has(e.key)) handOver(); });   // where it had the keyboard already
  box.addEventListener('beforeinput', handOver);   // pasted, dropped, or a phone keyboard's own words

  // only one thing on a page talks or listens at a time: a reel still playing was written into the box as what was asked, so Speak
  // quiets it, and whatever starts to talk while this listens stops it, with what was said until then in the line (24 Dec 2026)
  const listener = { pause: () => stopListening() };
  addTalker(listener);
  mic.addEventListener('click', () => {
    if (listening) { stopListening(); return; }
    hush(listener);
    before = box.value.trim();
    if (useService) listenWithService();
    else listenInBrowser();
  });

  /** Opens the reel a link in the box leads to (`page`, reelLinkIn): asked for, it is there already. The link leaves the box with it, as what a reel is made from does. */
  function openThere(page, notes) {
    addEventListener('pagehide', () => {
      if (notes.join('\n') !== given().join('\n')) return;   // sent from a phone, with something else in the box
      link = null;
      box.value = '';
      keep();
      draw();
      grow();
    }, { once: true });
    location.assign(page);
  }

  // the reel: made from what is in the box, and the photo or PDF with it, with the chain that led here (on the home page, the visitor's first)
  function holdShared(notes) {
    if (notes.join('\n') !== given().join('\n')) putAside();
    ({ link, words: box.value } = keptAs(notes, { first }));
    clipped = null;
    keep();
    draw();
    grow();
  }

  async function makeFrom(notes, clip = null, how = 'button') {
    const there = clip ? null : reelLinkIn(notes.join('\n'), globalThis.location?.host);
    if (there) { openThere(there, notes); return; }
    // what a phone shared goes in the box, and is kept as typed words are: it was in no box and on no device, and was gone where the phone dropped the
    // page, as it does while somebody fetches their number from an email. What was there is put aside until its reel is made: over other
    // words it was still nowhere, and what those said, not the letter, was listened to for who to ring (24 Dec 2026)
    if (how === 'shared' && !clip) holdShared(notes);
    busy = true;
    settle();
    const stop = clip ? (sending = new AbortController()) : null;
    // pressed as soon as something long was pasted, it is read to its end first, for who to ring, and the page says so and is alive meanwhile. Nobody types
    // over it till then: what is read is what is sent. A page put away has hardly a turn to itself, so there the rest is read at once, and the reel is asked for
    while (box.value.trim() && !stop?.signal.aborted && !readOn(document.hidden ? Infinity : READ_MS)) {
      if (saidIn(says) !== 'One moment.') sayIn(says, 'One moment.');
      box.readOnly = true;
      await turnOver();
    }
    box.readOnly = false;
    const kind = lookNow();
    if (told) urgent.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    if (clip) tellPage('boxsending', 0);
    const quiet = clip && taken;   // he shows how it goes, and says it
    if (!stop?.signal.aborted) sayIn(says, quiet ? '' : 'One moment.');   // its X has said that it is gone
    // asked more about the reel just watched (Ask more about, ticked), unless it is a letter too long for a question about
    // it (noteFits, as the box beside a reel takes): a reel of its own then, as the service would turn it away
    const follows = more && notes.every(noteFits) ? more : null;
    step('make_pressed', { how, notes: notes.length, file: clip ? givenKind(clip) : 'none', ...(follows ? { more: true } : {}) });
    try {
      if (stop?.signal.aborted) throw new DOMException('It was stopped.', 'AbortError');   // its X, pressed as the words beside it were read
      const data = clip ? await base64Of(await sentFile(clip)) : null;
      const asked = follows ? noteRequest(follows.id, notes, { data, narrator: readerHere() }) : noteRequest(id, notes, { first, storage, data });
      // a file is sent saying how much of it has gone, as it can take minutes on a phone's signal; words alone go at once
      const sent = (share, moved) => {
        moved(share === 1);
        tellPage('boxsending', share);
        const now = share === 1 ? 'One moment.' : sendingSays(givenKind(clip), share);
        if (!quiet && saidIn(says) !== now) sayIn(says, now);
        else if (quiet && saidIn(says) === STILL_SAYS) sayIn(says, '');   // it moves again
      };
      const owned = asked.next ? keyHeaders(asked.next) : {};   // the reel it follows is theirs, so its writer may be told what they typed for it
      const send = (init, moved) => (clip ? sendWatched('/try', { ...init, onSent: (share) => sent(share, moved) }) : fetch('/try', init));
      const body = JSON.stringify(asked);
      const wanted = (on) => { if (on) offWay(); says.textContent = on ? TICK_SAYS : quiet ? '' : 'One moment.'; };
      // it shows who to ring: on no list (AWAY, mine.js), but the reel of a letter about an eviction, say, is on it (goesAway)
      const away = callsNow(kind) || goesAway(kind?.startsWith('own-') ? kind.slice(4) : null, Boolean(clip) || notes.some((note) => isLink(note) || !fewWords(note)));
      // a thing to try is kept ready, and needs no robot check: if it is not, the service asks for one, and it is fetched then
      const { res, answer } = await throughDoor((headers, { signal, moved }) => send({ method: 'POST', headers: { 'content-type': 'application/json', ...placeHeaders(), ...owned, ...headers }, body, signal }, moved), { check, kept: Boolean(picked()), asked, away, wanted, still: () => sayIn(says, STILL_SAYS), stop: stop?.signal, size: clip ? body.length : 0 });
      if (leftMeanwhile(answer)) return;   // before anything of it is kept, or gone to
      if (!res.ok || !answer.watch) throw Object.assign(new GivenError(refusalSays(answer, FAILED_SAYS)), { full: answer.full === true, hour: answer.hour === true, paused: answer.paused === true, busy: answer.busy === true, robot: answer.robot === true, signUp: answer.signup === true, account: answer.account === true, ready: answer.ready });
      keepLast(answer);
      if (away) awayMine(mineStorage(), answer);
      else rememberMine(mineStorage(), answer);
      if (trying) rememberTried(storage, notes, [...trying.querySelectorAll('button[data-try-note]')].map(asks));
      noteUrgent(tab, answer.id, promised ? PROMISED : kind, { grown: grownUpTells(notes.join(' ')), also: callsNow(kind) ? alsoIn(notes.join(' ')) : kind?.startsWith('own-') ? goesUnder(kind.slice(4), notes.join(' ')) : null });
      keepSaid(tab, answer.id, notes);
      keepHelp(tab, answer.id, answer.help);
      // what it was made from leaves the box, and is not there if this page is come back to; on the home page it waits
      // to one side until its reel is made, to come back if it is not (settleAsked)
      // (and what was put aside for a thing to try, which is the visitor's own: it is in the box when they come back)
      const all = [...(aside ? notesOf(aside, { first }) : []), ...notesOf({ link, words: box.value }, { first })].filter((note) => !notes.includes(note)), leftClip = aside?.clipped ?? null;
      const left = aside?.rang ? [] : all;   // what is kept of it, and is there if the page is come back to
      aside = null;
      writeNotes(tab, under, []);
      const file = clip ? givenKind(clip) : null;
      if (first) sentFirst(tab, answer.id, notes, left, file);
      else sentBeside(tab, answer.id, notes, id, left, file);
      went = { id: answer.id, notes };
      // in sight until its reel's page is here, for nobody to type over: an empty box that said "One moment." looked as if the
      // question had been lost, straight after signing in to ask it (fresh eyes 10, 23 Dec 2026)
      box.readOnly = true;
      const over = (back) => {
        ({ link, words: box.value } = keptAs(back, { first }));
        if (clip || leftClip) clipped = leftClip;
        box.readOnly = false;
        draw();
        grow();
      };
      await step('reel_begun');   // before the page is left, or it is lost
      if (leftMeanwhile(answer)) return;
      if (joining) sayJoined(answer.id);
      try { askToPlay(sessionStorage, answer.id); } catch { /* a browser that keeps nothing: it waits for Play */ }   // Make it asked to see it: it plays as it comes (watch.js)
      // on the home page Reelie may have it, and chews while it is made (feed.js): the page stays, and the box is ready for something else
      if (tellPage('boxbegun', answer)) { busy = false; says.textContent = ''; over(all); return; }
      addEventListener('pagehide', () => over(left), { once: true });
      location[offWall ? 'replace' : 'assign'](answer.watch);
    } catch (err) {
      tellPage('boxunmade', err);
      offWay();
      if (err?.name === 'AbortError') {   // its X was pressed, which says so
        busy = false;
        const told = says.textContent;
        if (!given().length && !clipped) { putBack(); says.textContent = told; }
        settle();
        return;
      }
      step('make_failed', err.full ? { why: err.paused ? 'paused' : err.hour ? 'hour' : err.busy ? 'busy' : err.robot ? 'robot' : 'full' } : err.signUp ? { why: 'sign_up' } : {});
      busy = false;
      unmade = true;
      lookNow();
      if (err.full) offerReady(err.message, err);
      else sayIn(says, err instanceof TypeError ? unreached(navigator.onLine) : err instanceof GivenError ? err.message : FAILED_SAYS);   // never a browser's own words, which are in computer talk
      if (err.account) {
        if (!unkept()) sayPlans(says);   // nothing is sold under who to ring
        keepShort(tab, id, Date.now(), follows?.id);   // every time: which reel an ask before this one was about, whose tick has been taken out since, is no longer so
      }
      // asked to make a free account first: its panel opens over the box, which keeps all that was in it for the next press
      // (but not over an emergency, which on a phone it would cover whole, until the same words are pressed again)
      const covered = err.signUp && (!kind || kind === 'unsure' || pressedOver === box.value);
      pressedOver = box.value;
      if (covered && door) {
        askIn(err.message, notes, clip, follows?.id);
      }
      settle();
      sayAside();
      // Make it was off while it was busy, so the page itself had the keyboard: it is put back on Make it, ready for the next
      // press, where the panel did not open to take it (access hunt F2, 18 Dec 2026)
      if (!covered && (!document.activeElement || document.activeElement === document.body)) make.focus({ preventScroll: true });
      if (!covered && !offering) sightOf();   // the ready ones bring the box up themselves (offerReady)
    } finally {
      if (sending === stop) sending = null;
      joining = false;
    }
  }

  /**
   * Leaves under Ready to watch only the things to try in `ready` (Saved.offered): those kept for the visitor's place, each of
   * which plays at once. Every one had been offered, kept or not, and a press of one not kept was refused in the same words
   * again (bug hunt, 18 Dec 2026). Not told, the service is asked (GET /try?ready); not reached, all stay, as before. None
   * kept, the list goes, and the line alone is said. The others are taken out for good: nothing brings this state back.
   */
  function offerOnly(ready) {
    if (!trying) return;
    if (!Array.isArray(ready)) {
      readyAsked ??= fetch('/try?ready', { cache: 'no-store', headers: placeHeaders() }).then((res) => (res.ok ? res.json() : null))
        .then((now) => { if (Array.isArray(now?.ready)) offerOnly(now.ready); })
        .catch(() => { /* not reached: all are offered, as before */ });
      return;
    }
    const kept = new Set(ready);
    for (const one of tries) if (!kept.has(asks(one))) one.closest('li')?.remove();
    noneReady = !tries.some((one) => one.isConnected);
    settle();
  }

  /**
   * Says `line` (the day's reels are all made, the visitor's `hour` is used up, a link did not work, or no reel can be made just
   * now: `paused`) and offers what can be watched instead, so a reel that cannot be made is never a dead end (11 Dec 2026). On the
   * home page that is the things to try kept ready for the visitor's place (`ready`, as the service said, or asks it: offerOnly),
   * called Ready to watch (READY_TITLE) and shown whatever is in the box; a press of one puts that aside. Elsewhere it is a way to them.
   */
  function offerReady(line, { paused: none = false, hour = false, busy: crowded = false, robot = false, still = false, open = false, ready = null } = {}) {
    // no reel can be made for anyone just now: what the visitor gave waits in the box (keep), and the box says so
    if (none) {
      paused = true;
      if ((link || box.value.trim()) && !unkept()) line = `${line} ${KEPT_SAYS}`;   // a photo or PDF waits in the box, but is not kept on the device; nor are words with who to ring over them (keep)
    }
    // where no reel can be made from the box at all (not a link that did not work, as words still make one), its promises
    // (Free, No sign-up, Delete any time) give way (site.css): right under the sorry, "Free" clashed with it, and pushed the
    // reels that are ready, the one thing that still works, down past the foot of a phone (flow round 1216f, Mia and Rachel)
    panel.toggleAttribute('data-closed', !open);
    if (!trying) {
      if (line) sayWithReady(says, line, document, readyHref({ paused: none, hour, busy: crowded, robot }));   // none at /#check
      settle();
      return;
    }
    offering = true;
    trying.dataset.turned = '';   // they are what is offered now, and not the day's question, which stands in their place on a phone
    offerOnly(ready);
    says.textContent = line;
    sayAside();
    const title = document.getElementById('mynotes-try-title');
    if (title) title.textContent = READY_TITLE;
    settle();
    if (still) return;   // said as the page came: it stays where the visitor is reading
    // on a phone they were under the foot of the screen, after the line: where they are, the page goes up until the box's
    // top is just under the bar (its scroll-margin-top, site.css), which shows them with the words kept and what was said,
    // once it has loaded, as its own jump to the box (/#make) came after and took it back to the top. Only just far enough
    // to show them, the page stopped part way through the line over the box, cut in half under the bar, which a fresh marker
    // took for broken (flow round 1216f, Mia and Rachel)
    // (but the line itself is seen before all: under a photo or a long question on a small phone, the box's top under the bar left it past the foot)
    const show = () => {
      const long = says.getBoundingClientRect().bottom - panel.getBoundingClientRect().top > innerHeight - barFoot();
      if (trying.hidden) sightOf();   // none is ready where they are
      else if (long) sightOf('start');
      else if (trying.getBoundingClientRect().bottom > innerHeight) panel.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
    };
    if (document.readyState === 'complete') show();
    else addEventListener('load', show, { once: true });
  }
  /** Opens the ways to sign in, which say `line`: `notes`, and the file (`clip`) with them, wait for whoever pressed Make it to come back in. Only where it may cover the box (who to ring, urgent.js). */
  function askIn(line, notes, clip, more) {
    const waits = !unkept() && notes.join('\n') === given().join('\n') && keepWanted(storage, id, { file: Boolean(clip), notes, more, own: tab });   // not a page shared from a phone, with something else in the box
    door.signUp(line, { from: make, kept: waits && !clip });   // a file too big to wait in the tab is not kept (keepFileAway)
  }
  /**
   * Make it was pressed for `notes` before the reel it would follow was made to its end (WAIT_SAYS): the press is kept, and the next one begins as
   * that is (ready). Told to press again in a moment, whoever did found the line gone a few seconds on, and nothing made (29 Dec 2026). Where the
   * page knows already that they are to sign in for it (signsInFirst), they are asked now, not after waiting for nothing.
   */
  function tooEarly(notes) {
    const kind = lookNow();   // the panel never opens over who to ring, not for words typed the moment before
    if (door && signsInFirst(document.documentElement.dataset) && (!kind || kind === 'unsure')) return askIn(SIGN_UP_SAYS.more, notes, clipped);
    // with none left it is no: told that theirs was next, whoever had made their last waited for the reel to end to be told so (29 Dec 2026)
    if (door && noneLeft(document.documentElement.dataset)) {
      offerReady(ACCOUNT_FULL_SAYS.now);
      if (!unkept()) sayPlans(says);   // nothing is sold under who to ring
      keepShort(tab, id);
      return;
    }
    early = { notes: notes.join('\n'), clipped };
    tell(WAIT_SAYS);
  }
  /**
   * The front page's film, with its voice, for whoever pressed its key with nothing in the box. "Watch the answer", large and gold beside the question the film
   * asks, only put the cursor in a line that shows one already, so nothing was seen to happen (30 Dec 2026). False where there is no film in sight to play.
   */
  function playsFilm() {
    const film = filmHere();
    if (!film) return false;
    step('empty_pressed');
    film.click();
    return true;
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const how = pressedBy, before = halts, theirs = !forThem;
    forThem = false;
    // in the press itself, as a phone lets a sound begin only there; by the keyboard the line has the cursor, and is where to go on
    if (how === 'button' && theirs && !busy && !listening && !beingRead && !lacksFile() && playsFilm()) return;
    await clippedOn();
    if (busy) return;   // pressed twice while it waited: one reel, not two
    if (halts !== before) return;   // the photo it waited for could not be read, or two of six pages were left out: what the box says of it stays, and the next press is theirs. It made a reel without them (25 Dec 2026)
    // pressed while it is being said: the last words are written down first, then the reel is made
    if (listening) { stopListening({ thenMake: true }); return; }
    if (lacksFile()) { tell(droppedSays(dropped)); bereft = null; settle(); filer.focus(); return; }
    const notes = given();
    // a link that cannot be read is said so at once, and stays in the line, rather than cost a reel that cannot be made
    const refused = clipped ? null : cannotRead(box.value);
    if (refused) { tell(refused); box.select(); return; }
    // only marks in the line ("???"), with nothing else given: said at once, for nothing, as the service would turn it away (saysSomething)
    if (!link && !clipped && box.value.trim() && !saysSomething(box.value)) { tell(NOTHING_SAYS); box.select(); return; }
    if (canMake({ link: Boolean(link), clipped: Boolean(clipped), words: notes.length > (link ? 1 : 0) })) {
      if (followable) makeFrom(notes, clipped, how);
      else tooEarly(notes);
    } else {   // nothing to make a reel from yet: here is where to write it
      if (first && !says.textContent) tell(NOTHING_SAYS);   // never in place of why a photo was taken out
      box.focus();
    }
  });

  // A photo or a PDF, chosen with the paperclip (or taken, on a phone), dropped on the page
  // or pasted into the line: it waits in the box until the reel is made. One document at a time:
  // another takes its place. Photos go together, up to PHOTOS_MOST of them, the pages of one letter, and are read as one
  // (joinPictures). A file of plain writing is its words, so it goes in the line.
  /** What was shared with a photo that is not in the box after all, back in it, as it is nowhere else by now: "Is this letter real?" went with a photo that would not open (25 Dec 2026). */
  function sharedBack(words) {
    const came = notesOf({ words }, { first });
    if (came.length) holdShared(came);
  }
  async function clip(file, { andMake = false, more = [], left = [], words = '', over = null } = {}) {   // `over`: what the pen has been over already, as it left it
    says.textContent = '';
    const unread = left;   // what was left out before this came to be read
    let there = null, held, whole, pages = [], were = 0, photos = 0, blurred = [];   // `were`: how many pages were there before these
    try {
      held = await fileGiven(file, { shrink: shrinkPicture });
      whole = held.file === file;
      if (held.file) held = { ...held, file: await ownCopy(held, file.name) };
      if (held.file && fileKindOf(held.type) === 'picture') {
        // those there already: from before a sign-in they are one picture, put together then
        there = clipped && !andMake && fileKindOf(clipped.type) === 'picture' ? clipped : null;
        const room = PHOTOS_MOST - (there?.photos ?? (there ? 1 : 0));
        left = [...[file, ...more].slice(room).map((one) => one.name ?? ''), ...left];
        pages = [...(there ? there.pages ?? [there.file] : []), ...(room > 0 ? [held.file] : [])];
        were = there ? (there.pages ?? [there.file]).length : 0;
        for (const one of more.slice(0, Math.max(0, room - 1))) pages.push(await ownCopy(await fileGiven(one, { shrink: shrinkPicture }), one.name));
        photos = Math.min(PHOTOS_MOST, PHOTOS_MOST - room + 1 + more.length);
        const added = pages.slice(were), soft = await Promise.all(added.map((one) => isBlurred(one)));
        blurred = soft.flatMap((one, i) => (one ? [photos - added.length + i + 1] : []));
        if (pages.length > 1) {
          const joined = await joinPictures(pages).catch(() => null);
          if (!joined || joined.size > PICTURE_MAX) throw new GivenError('Those photos could not be put together. Give them as one PDF.');
          held = { type: 'image/jpeg', file: joined };
        } else if (room < 1) held = there;   // full, and no more goes in
      }
    } catch (err) {
      halts++;
      if (andMake) sharedBack(words);
      tell(err instanceof GivenError ? err.message : 'That could not be read. Try another.');
      sayAside();
      return;
    }
    if (held.file) {
      if (andMake) {   // shared from a phone, it is a reel of its own: the words in the box wait to one side, as they do for a shared letter (makeFrom)
        putAside(null);
        link = null;
        box.value = '';
        keep();
        grow();
      }
      const second = Boolean(clipped) && photos < 2;
      // what must be said of it, if anything must (`told`): said here, or by Reelie, where he has it (feed.js)
      const shut = link || linksAmong(box.value).length ? unopenedSays(fileKindOf(held.type)) : '';
      const told = blurred.length ? [blurredSays(photos, blurred), ...(left.length ? [leftOutSays(left)] : [])].join(' ') : left.length ? leftOutSays(left) : second ? ONE_FILE_SAYS : '';
      const given = { file: held.file, type: held.type, name: file.name ?? '', told: [told, shut].filter(Boolean).join(' '), ...(photos > 1 ? { pages, photos } : { from: file, whole }), thumb: fileKindOf(held.type) === 'picture' ? await thumbOf(pages[0] ?? held.file) : null };
      if (over?.black) given.black = true;
      if (!over && (pages.length || fileKindOf(given.type) === 'pdf')) {
        const slow = setTimeout(() => { says.textContent = 'One moment.'; }, 500), goes = await penFirst(given, { first: were, theirs: were ? letter : letter = {} });
        clearTimeout(slow);
        says.textContent = '';
        if (!goes) { halts++; if (andMake) sharedBack(words); tell(UNBLACKED_SAYS); sayAside(); return; }
      }
      // the one it was to go with was taken out while it was looked at: it goes in alone. Joined to it already, the photo somebody had been told was removed was sent (25 Dec 2026)
      // and as the pen left it: read again as it came, a name it had been over, or that they had rubbed out, was sent for anybody to read
      if (there && clipped !== there && aside?.clipped !== there) {
        const pens = (given.pages ?? [given.file]).slice(were), [next, ...later] = [file, ...more].slice(pens.length);   // and there is room now for any there was none for
        if (pens.length) await clip(pens[0], { more: pens.slice(1), left: next ? [] : unread, words, over: given });
        if (next) await clip(next, { more: later, left: unread, words });
        return;
      }
      if (blurred.length || left.length) halts++;
      clipped = given;
      stepOnce('file_added', { file: givenKind(clipped) });
      draw();
      // A second document takes the first one's place, and the page says so, as it says a photo is removed; so did a
      // second photo until 24 Dec 2026, and a letter's second page left a reel made from that page alone (overnight round
      // 5, someone who makes a reel of every letter and bill). Any there is no room for are named as not added, never
      // dropped without a word (odd-data hunt F4, 18 Dec 2026)
      // and the first is said as it comes, as its X says it went: shown only as a chip, a screen reader heard nothing, and
      // somebody who cannot see it could not tell whether their letter went in (access hunt F5, 18 Dec 2026)
      if (!taken) {
        const now = [told || addedSays(givenKind(clipped), clipped.name, photos, clipped.black), shut].filter(Boolean).join(' ');
        sayIn(says, now);
        sayAside();
        addedNow = shut ? null : now;
        list.querySelector('.is-file')?.scrollIntoView({ block: 'nearest' });
        sightOf();   // and then what is said of it: on a phone that it was blurred, or that a letter's other side may go in too, was under the foot of the screen
      }
      // a blurred photo waits there instead of being sent, with what is said of it, so that no reel is spent on it unasked. So do four photos of six:
      // the reel was made of those at once, and nobody was told that two pages of their letter were not in it (24 Dec 2026). The words that came
      // with it go with it, and are in the box with it till it has gone: what was there waits to one side
      const beside = andMake ? notesOf({ words }, { first }) : [];
      if (beside.length) put(beside[0]);
      if (andMake && (blurred.length || left.length)) sayAside();
      else if (andMake) makeFrom(beside, clipped, 'shared');
    } else {
      add(andMake && words ? `${words}\n${held.words}` : held.words, { andMake, short: left.length > 0 });
      if (left.length) tell(leftOutSays(left));
    }
  }
  /** Clips `file` on, and has the button that makes the reel wait until it is. */
  const clipOn = (file, more) => looksAt(() => clip(file, more));   // one after another: a second page waits for the first
  hears(filer, () => { penReady(); files.click(); });   // what looks for the name on a photo comes while they choose it
  const chose = () => {
    const chosen = givenFrom({ files: [...files.files], getData: () => '' });
    files.value = '';   // so the same file can be chosen again
    if (chosen) clipOn(chosen.file, chosen);
  };
  files.addEventListener('change', chose);
  if (files.files?.length) queueMicrotask(chose);   // chosen before this had come, on a slow line (boot.js)
  forThem = Boolean(make.pixelreelPressed);
  wakes(make);   // after it, so that one pressed before too waits for the photo
  // anything dropped on the page: a photo or a PDF is clipped on, a link or some words go in the box
  const page = panel.closest('.strip-box, section');   // in the last square of a comic, that square: a picture of the comic dragged a little went in the box
  page?.addEventListener('dragover', (e) => e.preventDefault());
  page?.addEventListener('drop', (e) => {
    const dropped = givenFrom(e.dataTransfer);
    if (!dropped) return;
    e.preventDefault();
    if (dropped.file) clipOn(dropped.file, dropped);
    else put(dropped.words, { apart: true });
  });
  // pasted into the line: a picture (a screenshot, say) is clipped on, a link alone is shown as one, other words are pasted as words
  box.addEventListener('paste', (e) => {
    const pasted = givenFrom(e.clipboardData, { words: true });
    if (pasted?.file) { e.preventDefault(); clipOn(pasted.file, pasted); return; }
    if (pasted?.words && loneLink(pasted.words) && !link && !box.value.trim()) { e.preventDefault(); put(pasted.words); return; }
    // the line keeps as much as it holds and drops the rest without a word: so the page says so
    const room = most - box.value.length + (box.selectionEnd - box.selectionStart);
    if (pasted?.words && pasted.words.length > room) sayIn(says, cutShort(first));
    // a number that stands raised where it was copied, and what is crossed out there, are not so in the plain words the browser would put in (asCopied in pagewords.js)
    const plain = e.clipboardData?.getData('text/plain') ?? '', shown = asCopied(plain, e.clipboardData?.getData('text/html') ?? '');
    if (shown !== plain) { e.preventDefault(); put(shown); }
  });
  // Typed or pasted with the keyboard anywhere on the page, not in the line: it goes to the line
  // all the same, as a search page's box takes what is typed at it. On a laptop the home page
  // opened with the keyboard nowhere, so a question typed straight away, or a copied link
  // pasted, went nowhere, without a word (overnight round 1, a first visit). The keyboard is
  // not put in the line as the page opens: a phone would cover half the page with its keys, and
  // a screen reader would start in the middle of it. Typing is taken on the home page only;
  // beside a reel the keys are the player's.
  const usable = () => !panel.hidden && !box.disabled && !busy;
  if (panel.hasAttribute('data-first')) {
    document.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || !usable() || !startsNote(e) || takesKeys(e.target)) return;
      box.focus();   // the letter itself is written by the browser, into what now has the keyboard
    });
  }
  // Ctrl and Enter (a Mac's Command and Enter) is Make it, from anywhere on the page that takes no keys itself
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || !makesReel(e) || !usable() || make.disabled || !followable || takesKeys(e.target)) return;
    e.preventDefault();
    pressWithKeys();
  });
  document.addEventListener('paste', (e) => {
    if (e.defaultPrevented || !usable() || takesKeys(e.target)) return;
    const pasted = givenFrom(e.clipboardData, { words: true });
    if (!pasted) return;
    e.preventDefault();
    if (pasted.file) { clipOn(pasted.file, pasted); return; }
    box.focus();
    put(pasted.words);
  });
  // things to try, under the box on the home page while nothing of the visitor's own is in it: one press puts its words
  // in the box, and it stays where it is, ticked, and its reel, which is made already, plays. With only the words in the box
  // and Make it to press, three of six who had never seen the site tapped a question and waited, and nothing came (23 Dec
  // 2026). One whose reel is not kept ready waits for Make it, as nothing is made until it is pressed (26 Nov 2026): the
  // service is asked which are, once, as the mouse, a finger or the keyboard comes to the list. Another press puts that one in instead;
  // the same one again takes it out. Offered over something of the visitor's own (offerReady), a press puts that aside, link,
  // words and all, and taking it out puts it back.
  let readyTries = null;
  const readyNow = () => (readyTries ??= reach('/try?ready', { cache: 'no-store', headers: placeHeaders() })   // which gives up in the end, to be asked again by the next press: a line that died half way was waited on for good
    .then(({ ok, answer }) => { if (!ok || !Array.isArray(answer?.ready)) throw new Error('not told'); return answer.ready; })   // an answer that is no list was kept as none ready, until the page was loaded again
    .catch(() => { readyTries = null; return []; }));
  for (const near of ['pointerenter', 'touchstart', 'focusin']) trying?.addEventListener(near, readyNow, { once: true, passive: true });
  // and the pictures of the next few are fetched, before the arrow round brings them up: out of sight, none is until it is asked for (site.css)
  const nextFilms = () => {
    const items = [...trying.querySelectorAll('.mynotes-try-list > li')], seen = items.filter(inSight).length;
    for (const li of items.slice(seen, seen * 2 || 2)) li.querySelector?.('.film > img')?.setAttribute('loading', 'eager');
  };
  for (const near of ['pointerenter', 'touchstart', 'focusin']) turn?.addEventListener(near, nextFilms, { passive: true });
  for (const one of tries) {
    hears(one, () => {
      if (busy || trying.hidden) return;   // out of sight, given way to something of the visitor's own
      handOver();   // it is what was meant, not what is being listened to: silence, heard after it by the service, took it out of the box again (25 Dec 2026)
      const again = picked() === one;
      if (again) {
        ({ link, words: box.value, clipped } = aside ?? { link: null, words: '', clipped: null });
        aside = null;
      } else {
        putAside();
        link = null;
        clipped = null;
        box.value = tidyNote(asks(one), { first });
        stepOnce('note_added', { how: 'tried' });
      }
      says.textContent = '';
      draw();
      grow();
      keep();
      if (again) return;
      // the button that makes it, in sight and moved no further than that: given the keyboard
      // below the foot of the screen, the browser put it in the middle, and the page went up
      // some 320 pixels a moment after the press, the player out of sight with it
      make.focus({ preventScroll: true });
      make.scrollIntoView({ block: 'nearest' });
      // after this press is over, as another who hears it takes the tick off Ask more about it: this one is a reel of its own
      setTimeout(async () => {
        const ready = await readyNow();
        if (busy || picked() !== one || !ready.includes(asks(one))) return;   // taken out again, or another put in, while it was asked
        pressedBy = 'tried';
        make.click();
        pressedBy = 'button';
      });
    });
  }
  /** One of the site's own questions, pressed on the wall of them (examples.js): in the box, and played as one pressed here is, where it is kept ready. */
  async function play(words) {
    if (busy) return;
    offWall = Boolean(document.documentElement?.dataset.curtain);
    putAside();
    link = null;
    clipped = null;
    box.value = tidyNote(words, { first });
    says.textContent = '';
    draw();
    grow();
    keep();
    const ready = await readyNow();
    if (busy || box.value.trim() !== words || !ready.includes(words)) { offWay(); return; }
    pressedBy = 'tried';
    make.click();
    pressedBy = 'button';
  }
  // the arrow round at the end of Try one's row: the ones on the screen go to the end of the list, and the next come up in
  // their place (othersFirst), said to a screen reader; the arrow goes round once, and each new one comes up lit and settles,
  // one after another, its words there from the first, unless the page is to be still. One
  // ticked is taken out of the box first, as a press of it again does: it goes out of sight with the rest. Nothing is
  // made, and nothing is asked of the service (12 Dec 2026).
  if (turn) hears(turn, () => {
    if (busy || trying.hidden) return;
    if (picked()) {
      ({ link, words: box.value, clipped } = aside ?? { link: null, words: '', clipped: null });
      aside = null;
      says.textContent = '';
      draw();
      grow();
      keep();
    }
    const list = trying.querySelector('.mynotes-try-list'), items = [...list.children];
    const shown = () => [...list.children].filter(inSight);
    const wordsIn = (some) => some.map((li) => asks(li.firstElementChild));
    const guess = trying.querySelector('.first-guess');
    if (guess && inSight(guess)) trying.dataset.turned = '';   // the day's question stands in their place on a phone (today.mjs), and goes first: none of them has been on the screen yet
    else {
      rememberPassed(storage, wordsIn(shown()), wordsIn(items));   // and it goes on from here at the next visit (boot.js)
      list.append(...othersFirst(items, shown()));
    }
    if (turnSays) turnSays.textContent = wordsIn(shown()).join(' ');
    nextFilms();
    if (!calm()) {
      turn.querySelector('.ico path')?.animate?.([{ transform: 'rotate(0turn)' }, { transform: 'rotate(1turn)' }], { duration: 450, easing: 'ease-out' });
      shown().forEach((li, i) => li.firstElementChild.animate?.([{ backgroundColor: 'var(--box-fresh)', transform: 'translateY(var(--u))' }, { backgroundColor: 'var(--box-fresh)', transform: 'none', offset: 0.3 }, {}],
        { duration: 700, delay: i * 70, easing: 'ease-out', fill: 'backwards' }));
    }
    settle();
  });
  // a phone turned, or a window made narrower, may put a ticked one out of sight: it is then words in the line like any other
  if (trying && typeof ResizeObserver === 'function') new ResizeObserver(settle).observe(trying);
  // coming back to this page with Back finds the button ready again
  // a reel whose answer was lost on the way has been found (lookIn in door.js): said where they were told that it did not work
  addEventListener(FOUND, ({ detail }) => { if (!busy) says.replaceChildren(FOUND_SAYS.made, ' ', Object.assign(document.createElement('a'), { className: 'mynotes-ready', textContent: FOUND_SAYS.watch, href: `/r/${detail.id}` })); });
  addEventListener('pageshow', (e) => {
    // that reel was stopped, or could not be made, and its own page put the words back for this one to read (settleAsked). Kept whole for the browser's Back, this page read
    // none of it, and wrote its empty box over them: "Your words are kept for later" lost a long question for good (25 Dec 2026)
    if (e.persisted && went && !askedHere(tab, went.id)) {
      const back = readNotes(tab, id).filter((note) => went.notes.includes(note)), photo = Boolean(clipped || aside?.clipped);
      went = null;   // once: what they ask next is theirs, though it is the same again
      if (!photo && (back.length || droppedFile(tab, id))) { location.reload(); return; }
      // a photo given since is only here: it stays, and what was asked goes in front of what is there, as settleAsked puts it
      const now = given();
      if (back.some((note) => !now.includes(note))) { ({ link, words: box.value } = keptAs([...back.filter((note) => !now.includes(note)), ...now], { first })); draw(); grow(); }
    }
    if (e.persisted) { busy = offWall = false; offWay(); says.textContent = ''; fileBack(tab, id); settle(); }   // as it was left, the photo in it too
  });

  /**
   * Puts `words` in the box, as if they had been pasted; with `andMake` (something shared from
   * a phone), makes a reel of them at once, and of them alone: anything already in the box,
   * which the person has not seen go, is not mixed into it, and stays for another reel. What stands over
   * a link on a line of its own goes with it: pasted, it is seen to go, but a shared text message ("Fracture
   * clinic, Tuesday 9:30", and where to change it) lost its words to a reel of the link (24 Dec 2026).
   * Where they are more than the box holds, or something shared with them was left out (`short`), they wait there with that said, and Make it is pressed
   * by whoever shared them: a long letter's last line, the day to reply by, had not gone in, and its reel was made at once.
   */
  function add(words, { andMake = false, short = false } = {}) {
    if (!andMake) { put(words, { apart: true }); return; }
    const lone = loneLink(words), over = lone ? besideLink(words, lone) : words;
    const all = notesOf({ link: lone, words: over }, { first }), [note] = all;
    if (!note) return;
    // a link that cannot be read (a video, a closed site, a PDF) goes in the line, where it is said to be one, and so do only marks ("???"), which say nothing: over what was
    // there, as the rest is. Put in after it with no space, "how do trams workhttps://..." was nothing's address, and nothing said so (25 Dec 2026)
    if (cannotRead(note) || !saysSomething(note)) { holdShared(all); lookNow(); sayAside(); sightOf(); return; }
    const cut = String(words ?? '').replace(/\s+/g, ' ').trim().length > most;
    if (!cut && !short) { makeFrom(all, null, 'shared'); return; }
    holdShared(all);
    lookNow();
    sayIn(says, cut ? cutShort(first) : '');
    sayAside();
    sightOf();
  }

  // somebody has signed out here: everything goes from the box too, with what was put aside under a thing to try. Or signed in over
  // whoever was, whose words alone go: what is kept is their own, and so is a photo just clipped on, or a thing to try just picked
  onForgotten(({ theirs }) => {
    if (!theirs && more) chooseMore(false);   // it is about a reel of whoever signed out
    if (busy) return;
    if (theirs && picked()) { aside = null; return; }
    if (theirs && (clipped || readNotes(tab, id).length)) return;
    ({ link, words: box.value } = keptAs([], { first }));
    aside = clipped = null;
    says.textContent = '';
    draw();
    grow();
    lookNow();
  }, storage, tab);
  // left with who to ring over it, the box is emptied too: the browser may keep the page whole, and show it as it was to whoever presses Back
  addEventListener('pagehide', () => {
    if (looking && !busy) lookNow();   // left before all of it was read, and what is not read is kept on this device
    if (!unkept()) return;
    stoodOver = null;   // nor is who to ring there for whoever presses Back
    ({ link, words: box.value } = keptAs([], { first }));
    aside = clipped = null;
    says.textContent = '';
    draw();
    grow();
    lookNow();
  });
  draw();
  grow();
  // the page opened again without the photo or document given here before it reloaded: said, once (dropped)
  if (dropped) {
    says.textContent = droppedSays(dropped);
    bereft = box.value;
    settle();
  }
  // or with it, back from Google: said as one just added is, for somebody who cannot see it there
  if (cameWith) {
    says.textContent = addedSays(fileKindOf(cameWith.type), cameWith.name, cameWith.photos);
    if (fileKindOf(cameWith.type) === 'picture') thumbOf(cameWith.file).then((thumb) => { if (clipped?.file === cameWith.file) { clipped.thumb = thumb; draw(); } });
  }
  // signing in with a company leaves the page: what is clipped on waits in this tab until it is back (awayKey)
  for (const name of Object.keys(COMPANIES)) document.getElementById(`account-${name}`)?.addEventListener('click', async (e) => {
    const { href } = e.currentTarget;
    if (!clipped || e.ctrlKey || e.metaKey || e.shiftKey) return;   // opened in another tab, this one stays as it is
    e.preventDefault();
    await clippedOn();
    if (clipped) await keepFileAway(tab, id, clipped);
    location.assign(href);
  });
  // While no reel can be made for anyone (the Claude API turned the service away a moment ago: Pause, limits.mjs), the box
  // says so as it comes, before anything is written in it, with Make it not gold: said only once Make it was pressed, it let
  // Mark type and Aisha paste her shop's page for nothing (flow round of 16 Dec 2026). The first to ask after a quiet spell
  // still finds out on the reel's page, as nobody knows until Claude answers. Not reached, nothing is said.
  if (panel.closest('[data-here]')?.dataset.here === 'on') {
    fetch('/try', { cache: 'no-store', headers: placeHeaders() }).then((res) => (res.ok ? res.json() : null))
      .then((now) => { if (now?.paused && !busy) offerReady(now.error || PAUSED_SAYS, { paused: true, still: true, ready: now.ready }); })
      .catch(() => { /* not reached: Make it says why, if it is pressed */ });
  }
  const wasStopped = trying || !first ? stoppedSays(tab) : '';
  if (wasStopped) says.textContent = [wasStopped, dropped ? droppedSays(dropped) : ''].filter(Boolean).join(' ');
  sayAside();   // the page let go while something shared was in the box over it
  // a link that came back from a reel that could not be made (settleAsked) is said to have not worked, once, on the home
  // page, and leaves the box: left in it, with Make it gold, it asked to be paid for again. Words that came with it stay.
  const back = trying ? cameBack(tab) : [];
  if (link && back.includes(link)) {
    link = null;
    draw();
    keep();
    offerReady(LINK_SAYS, { open: true });
  }
  let offered = null;   // the reel the tick-box is about
  /** Shows the tick-box to ask more about the reel just watched (moreAbout), or takes it away, keeping it ticked while it is the same reel. */
  function offerMore() {
    if (!moreSet) return;
    const about = moreAbout(readMine(mineStorage()));
    if (more && about?.id !== more.id) chooseMore(false);
    offered = about;
    moreTick.checked = Boolean(more);   // a browser that puts a page back as it was ticks it by itself
    moreSet.hidden = !about;
  }
  /** Asks more about the reel offered (`on`), or makes a new reel, as Make it then does (makeFrom). */
  function chooseMore(on) {
    more = on ? moreAbout(readMine(mineStorage())) ?? offered : null;   // the one it offers, though its ten minutes ran out as it stood there: the tick undid itself at every press (25 Dec 2026)
    moreTick.checked = Boolean(more);
  }
  /** What is in the box was asked as more about reel `about`, before they went to sign in or to pay: so it is still, however long that took, and the tick is there to be seen, and taken out. */
  function askAbout(about) {
    if (!moreSet) return;
    more = offered = readMine(mineStorage()).find((reel) => reel.id === about) ?? { id: about };
    moreSet.dataset.asked = '';   // seen, though they have just paid (site.css)
    moreTick.checked = true;
    moreSet.hidden = false;
  }
  if (moreSet) {
    // nor is it what Make it was pressed for, before their email's link came, or they went to pay for more
    moreTick.addEventListener('change', () => { chooseMore(moreTick.checked); dropWanted(storage); if (!more) try { tab.removeItem(SHORT); } catch { /* nothing is kept here */ } });
    // a thing to try is a reel of its own, kept ready: picked, it is not asked as more about another
    for (const one of tries) one.addEventListener('click', () => { if (more) chooseMore(false); });
    offerMore();
    if (paid) askAbout(paid.id);   // it was asked as more about that reel
    const listed = () => readMine(mineStorage()).some((reel) => reel.id === more?.id);
    addEventListener('pageshow', (e) => { if (e.persisted && !listed()) offerMore(); });   // come back to with it ticked, it stays so
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !more) offerMore(); });   // come back to later, it has gone
    // as the list comes in after a sign-in, one that is ticked stays so, while it is on it: signed out over, the next person's question went as more about a reel of the last one's
    document.addEventListener(MINE_LEARNT, () => { if (!listed()) offerMore(); });
  }

  return {
    ready() {
      followable = true;
      if (saidIn(says) === WAIT_SAYS) says.textContent = '';   // Make it makes one now, which is what it waited for
      settle();
      const pressed = early;
      early = null;
      if (pressed && !busy && pressed.clipped === clipped && pressed.notes === given().join('\n')) submit(form);   // and by itself, where it was pressed for just this
    },
    /** Says `line` in the box and offers the reels that are ready instead (offerReady). */
    offer: offerReady,
    play,
    gone() { stopListening(); panel.hidden = true; },
    /** Puts the link `page` in the box, in place of any link there: the one just asked for. Nothing is made of it until Make it is pressed. */
    hand(page) { link = page; stepOnce('note_added', { how: 'link' }); draw(); keep(); },
    /**
     * Gives the box the keyboard, in sight with what goes with it: its name, Make it and the promises under it. Where they
     * are not all on the screen, the box is brought up until it starts under the bar, clear of the keyboard that comes on a
     * phone. Left to the browser, an iPhone moved the page only until the line itself was just on the screen: after Make
     * your own now, at the end of a reel somebody was sent, Make it was under the screen's foot on every iPhone tried
     * (23 Dec 2026).
     */
    focus() {
      box.focus({ preventScroll: true });
      const foot = Math.max(make.getBoundingClientRect().bottom, panel.querySelector('.promises')?.getBoundingClientRect().bottom ?? 0);
      if (panel.getBoundingClientRect().top >= barFoot() && foot <= innerHeight) return;   // all in sight already, as beside a reel on a computer: nothing moves
      // at once, and never a smooth scroll: Make a reel joins the bar as the key that was pressed goes off the screen (startMakeKey, menu.js), and that stops Safari's
      // engine where it is. From the end of an answer's film it left the box some 2,000 pixels further down, the cursor in it, 6 presses of 6 (29 Dec 2026).
      // 'instant', as 'auto' is still smooth here (html in site.css)
      panel.scrollIntoView({ block: 'start', behavior: 'instant' });
    },
    add,
    /** Clips a photo or a PDF to the box; with `andMake`, makes the reel at once (something shared from a phone), of it and the `words` that came with it. */
    file: clipOn
  };
}

/**
 * The page the browser button hands over, from the address it opened, "#make=<the page's address>" (boxWith in
 * extension/ask.js), or null: only a link, as anybody can write such an address.
 */
export const handedOver = (hash) => (hash.startsWith('#make=') ? loneLink(new URLSearchParams(hash.slice(1)).get('make') ?? '') : null);

/**
 * The box on the home page, for a first reel. Where the service cannot write a reel itself,
 * the way to make one is through Claude instead. Gives back the box (see startNotes), or null.
 */
export function startMaking() {
  const panel = document.getElementById('mynotes');
  if (!panel?.hasAttribute('data-first')) return null;
  // where it cannot, the way through Claude instead is shown by site.css, from the start
  if (panel.closest('[data-here]')?.dataset.here !== 'on') return null;
  const notes = startNotes('make', { first: true });
  notes.ready();
  const tab = tabStorage(), [pressed] = wordsAt(tab, WALL_ASKED);   // on the wall of them (examples.js)
  if (pressed) {
    keepWords(tab, WALL_ASKED, []);
    notes.play(pressed);
  }
  // sent here for the reels that are ready (readyHref), from a page that has none, as the day's are all made, as the
  // visitor's hour is used up, as too much was waiting to be made, or as no reel can be made just now
  // Said once, as the visitor is sent here: the way to it leaves the address, as a sign-in link's does (door.js). Kept there,
  // the page said "That is all the new reels for today" again whenever it was opened again, from a bookmark, from history or
  // as a browser reopened its tabs the next day, whatever that day held (tabs hunt F7, 18 Dec 2026)
  const sentHere = location.hash, page = handedOver(sentHere);
  // Sent to the box from another page (Make a reel in the bar, Ask your own on the examples' wall), whoever has a mouse has the keyboard in it too, as
  // when the same link is pressed on this page. On a phone the keyboard would cover half the page, so it waits for a press of the box
  // (once the page has loaded, as its own jump to the box, /#make, takes the keyboard back to the page)
  if (sentHere === '#make' && !pressed && matchMedia('(hover: hover)').matches) {
    const take = () => { if ([null, undefined, document.body].includes(document.activeElement)) notes.focus(); };
    if (document.readyState === 'complete') take(); else addEventListener('load', () => setTimeout(take), { once: true });
  }
  if (page) {
    try { history.replaceState(null, '', `${location.pathname}${location.search}#make`); } catch { /* the same page is put in the box again if this is opened again */ }
    notes.hand(page);
  }
  if (Object.hasOwn(READY_SAYS, sentHere)) {
    try { history.replaceState(null, '', `${location.pathname}${location.search}#make`); } catch { /* it is said again if the page is opened again */ }
    notes.offer(READY_SAYS[sentHere](Date.now()), { paused: sentHere === PAUSED_HREF.slice(1), hour: sentHere === HOUR_HREF.slice(1), open: sentHere === CHECK_HREF.slice(1) });
  }
  bringsBack(notes, '#make');
  return notes;
}

/**
 * Has a link to `place`, the box on this page (Make your own as the example or a reel over the page ends, Make a reel in the bar),
 * bring it into sight with the keyboard in it, and whatever lay over the page closes, a full screen too: as a jump to
 * its place alone, the theatre stayed open over it, and the keyboard was wherever it had been.
 */
function bringsBack(notes, place) {
  document.addEventListener('click', (e) => {
    const link = e.target.closest?.('a[href]');
    if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const to = new URL(link.href, location.href);
    if (to.origin !== location.origin || to.pathname !== location.pathname || to.hash !== place) return;
    e.preventDefault();
    const back = link.closest('.reel')?.pixelreel?.leaveFull() ?? Promise.resolve();
    link.closest('dialog')?.close();
    back.then(() => notes.focus());
  });
}

/**
 * The box beside a reel, for whoever was sent it rather than whoever made it: one of their own,
 * made as the home page's box makes one (a first reel, from anything at all), never the next of
 * this one, which is somebody else's. Its name says so from the first (site.css, as boot.js says
 * who is looking). Gives back the box (see startNotes), or null.
 */
export function startOwn() {
  const box = document.getElementById('mynotes-box');
  if (!box) return null;
  if (box.placeholder === BOX_ASKS.next) box.placeholder = BOX_ASKS.first;   // a page about one thing says what goes in it itself (the one for a GitHub link)
  box.maxLength = TEXT_MAX;
  const notes = startNotes('make', { first: true, from: 'own' });
  notes.ready();
  bringsBack(notes, '#mynotes-box');   // Ask your own, as an answer ends and in the last square of the comic under a reel somebody was sent
  return notes;
}

/** How long after a reel made on this device was last watched the home page's box offers to ask more about it (moreAbout). */
export const MORE_MS = 10 * 60 * 1000;

/**
 * The reel the home page's box offers to ask more about, of `reels` (readMine's list): the newest made here, once it has its name and has
 * been watched here in the last ten minutes (`seen`, openedMine); or null. Back on the home page straight after a reel, a question
 * about it made a new reel that knew nothing of the one before, where the box beside the reel would have carried it on (flow round,
 * 16 Dec 2026). The page says "your last reel" and not its name, which the next to use the device would read (24 Dec 2026).
 */
export function moreAbout(reels, now = Date.now()) {
  const newest = reels.find((one) => one.key && one.made <= now);
  const called = newest && calledMine(newest);
  if (!called || called === WRITING_TITLE || called === 'A pixel reel') return null;
  return newest.seen > now - MORE_MS && newest.seen <= now ? newest : null;
}
