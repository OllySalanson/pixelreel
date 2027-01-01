// The website: what Pixel Reel is, how to add it to Claude, the press kit, privacy, terms
// and credits. Everything it shows lives in site/: one layout (site/layout.html) that every
// page shares, and a page each in site/pages/, written as HTML or, for the plain ones, as
// Markdown. This puts a page together; service/static.mjs serves the files a page loads.
import { cutHtml, lettersHtml, moreAsked, onWall, wallHtml } from './examples.mjs';
import { ANSWERS_SINCE, cartoonFacts, SEARCHED, siteFacts, toldHtml } from './found.mjs';
import { LASTING, lastingIntro, lastingOf, lastingReel, overStill } from './lasting.mjs';
import { letterOf, LETTERS } from './letter-pages.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkedOf, checkedParts } from '../site/js/checked.js';
import { EMERGENCY, LINES } from './official.mjs';
import { helpLines, OFFICIAL_SAYS, officialName, ringHref, ringParts } from '../site/js/official.js';
import { COMPANIES, offerSays, PANEL_SAYS } from '../site/js/door.js';
import { BOX_ASKS, DOCX_TYPE, MORE_SAYS, NOTE_MAX, TEXT_MAX } from '../site/js/given.js';
import { leadsHere } from '../site/js/menu.js';
import { WRITING_TITLE } from '../site/js/mine.js';
import { PACES } from '../site/js/pace.js';
import { qrSvg } from '../site/js/qr.js';
import { onlyShown } from '../site/js/sheet.js';
import { embedCode } from '../site/js/website.js';
import { beforeKeys, HUSHED, keepStarts, lengthSaid, posterName, READY, ROOM, STEPS, STILL, stepOf, waitingFor, waitingWords, wholeSentences } from '../site/js/reels.js';
import { SPRITES } from '../site/js/sprites.js';
import { ICONS } from '../src/icons.js';
import { INTRO } from '../src/reel.js';
import { PALETTE } from '../src/palette.js';
import { BANK_DIR } from './bank.mjs';
import { ASKED, LONG_MINUTES, longHtml, shownHtml } from './chat.mjs';
import { PLAINLY } from './openrouter.mjs';
import { byAccent, languageName, lengthOf } from './reels.mjs';
import { frontSideHtml, frontTitleHtml, justJoinedHtml, justPaidHtml } from './front.mjs';
import { plansHtml, youHtml } from './member.mjs';
import { numbersHtml, ownerHtml, rangeHtml } from './owner-page.mjs';
import { REMIND, WHO_AT, WHO_SAYS } from '../site/js/till.js';
import { daftHtml } from './daft.mjs';
import { askHtml, companiesHtml, joiningHtml } from './joining.mjs';
import { lostHtml } from './lost.mjs';
import { FIRST_FILM, firstFilmHtml, firstThenHtml, ownLetterHtml } from './first.mjs';
import { inTwoLines } from './namewidth.mjs';
import { filmOf, tryPlace } from './tries.mjs';
import { crowdHtml } from './crowd.mjs';
import { leaveSays } from './leave.mjs';
import { APPS, FIRST, homeScreen } from './pocket.mjs';
import { codeVersion, ofVersion } from './static.mjs';

/** Each address the site answers, and the page in site/pages/ it shows. */
export const SITE_PAGES = { '/': 'home', '/examples': 'examples', '/how': 'how', '/yours': 'yours', '/claude': 'claude', '/app': 'app', '/press': 'press', '/privacy': 'privacy', '/terms': 'terms', '/credits': 'credits', '/bank': 'bank', '/blog/a-file-that-stops-a-server': 'blog-slow-pattern', '/blog/two-tabs-one-list': 'blog-two-tabs', '/offline': 'offline' };

/** Pages that are no use to a search engine: the one shown when there is no internet (see site/js/sw.js), and those about somebody's own account. */
const UNLISTED_PAGES = new Set(['/offline', '/you', '/yours', '/stop', '/account/delete', '/owner']);

/** The pages that say there is nothing at an address, whatever the address: sent with a 404, and never to be listed. */
const NOTHING_THERE = new Set(['not-found', 'reel-gone']);

/** Whether search engines are kept from the page at `path`: those, and the terms from the moment they give the seller's address (payTerms), which is for whoever buys. */
const isUnlisted = (path, door) => UNLISTED_PAGES.has(path) || (path === '/terms' && Boolean(door?.till));

/** The pages there are only with the front door on, and only with a till behind it (member.mjs): without them their addresses lead nowhere, as before. */
const DOOR_PAGES = { '/you': 'you', '/stop': 'stop', '/account/delete': 'delete' }, TILL_PAGES = { '/plans': 'plans' };

/** Every page of the site by its address, with the front door as it is (`door`, Door.page, or null). */
export const pagesAt = (door = null) => ({ ...SITE_PAGES, ...(door ? DOOR_PAGES : {}), ...(door?.till ? TILL_PAGES : {}) });

/** The example reels on the home page, in order: the scene each one's poster shows, and what kind of thing it explains. */
export const EXAMPLES = [
  { name: 'gas-meter', scene: 3, kind: 'A chore' },
  { name: 'pension-letter', scene: 2, kind: 'A letter' },
  { name: 'volcano', scene: 4, kind: 'Homework' },
  { name: 'cup-of-tea', scene: 2, kind: 'Important' },
  { name: 'offside-rule', scene: 4, kind: 'An argument' },
  { name: 'blue-sky', scene: 2, kind: 'A good question' }
];

/** And those that are examples on the other reels' own pages, and not on the home page but for SPARE_EXAMPLE: hard questions, each with the one picture that answers it. */
const HARD = [
  { name: 'electric-wire', scene: 3, kind: 'A hard question' },
  { name: 'time-slows-down', scene: 4, kind: 'A hard question' },
  { name: 'the-big-bang', scene: 4, kind: 'A hard question' },
  { name: 'how-chatgpt-talks', scene: 3, kind: 'A hard question' },
  { name: 'dark-matter', scene: 5, kind: 'A hard question' },
  { name: 'butterfly-tornado', scene: 7, kind: 'A hard question' },
  { name: 'bigger-infinities', scene: 6, kind: 'A hard question' },
  { name: 'what-bitcoin-is', scene: 4, kind: 'A hard question' }
];

/** The reel that explains Pixel Reel, on How it works, and as a poster among the examples on a reel's own page. */
const EXPLAINER = { name: 'pixel-reel', scene: 3, kind: 'Start here' };

/** A penalty notice that is Count Dracula's, as a reel, whose letter is the one How private it is shreds (credits.md); and the film on the home page's first screen (first.mjs). Each has a page of its own to be sent, and no poster. */
const LETTER = 'dracula-letter';

/**
 * What Pixel Reel makes of a public GitHub repository's link (github.mjs), shown by the reel it made of Excalidraw's on 29 December 2026: as it came, its facts held to the README, and read by Peter. Its page
 * is for whoever searches for a way to have a repository explained: `row` is the way to their own (ownWay), and `also` what they ask before they trust it.
 */
const REPO = {
  name: 'explain-a-github-repo',
  row: { turn: 'Paste a GitHub link', ownsays: 'Any public one with a README.' },
  asks: 'Which GitHub repo?', hint: 'Its link, or its README',
  over: 'What it does with your link.',
  also: [
    { question: 'Does it read the code?', answer: 'No. It reads the name, the description and the README, so it can tell you what a project is for. It can\'t show you round the code, or find a bug in it.' },
    { question: 'What about a private one?', answer: 'It can\'t open those. If you\'re allowed to share the README, paste its words in the box instead.' },
    { question: 'Do I get a video file?', answer: 'Yes. When your cartoon is made, you can send its link, or download it as a video.' }
  ]
};

/** Every reel with a page of its own to send to someone (/watch/<name>): the one that explains Pixel Reel, the examples, the hard questions, the letter, a GitHub repository's and the first screen's film. */
export const WATCH = [...[EXPLAINER, ...EXAMPLES, ...HARD].map((reel) => reel.name), LETTER, REPO.name, ...[FIRST_FILM].filter((name) => ![...EXAMPLES, ...HARD].some((reel) => reel.name === name))];

/**
 * The addresses people guess, and the page that has what they are after: a stranger with a question types /faq or /help before they
 * look for a link to it, and each of these said "Nothing on this channel" (24 Dec 2026). Only where that page is there.
 */
const GUESSED = Object.assign(Object.create(null), {
  '/example': '/examples', '/gallery': '/examples',
  '/faq': '/how#questions', '/faqs': '/how#questions', '/help': '/how#questions', '/questions': '/how#questions', '/support': '/how#ask', '/contact': '/how#ask', '/contact-us': '/how#ask', '/email': '/how#ask',
  '/about': '/how', '/about-us': '/how', '/how-it-works': '/how', '/new': '/#make', '/create': '/#make',
  '/pricing': '/plans', '/price': '/plans', '/prices': '/plans', '/upgrade': '/plans', '/login': '/you', '/log-in': '/you', '/signin': '/you', '/sign-in': '/you', '/signup': '/you', '/sign-up': '/you', '/account': '/you', '/my-account': '/you',
  '/my-reels': '/yours', '/reels': '/yours', '/privacy-policy': '/privacy', '/cookies': '/privacy', '/terms-of-service': '/terms', '/terms-and-conditions': '/terms', '/tos': '/terms',
  '/press-kit': '/press', '/presskit': '/press', '/media': '/press', '/download': '/app', '/phone': '/app', '/ios': '/app', '/android': '/app', '/pictures': '/bank', '/delete': '/account/delete', '/delete-account': '/account/delete'
});

/** How many letters an address may have and still be nearly right: the longest of the site's own, and what is picked up at its ends, where a letter of another alphabet can be nine. */
const NEAR_MOST = 600;
/**
 * The address someone meant, for one that is nearly right: a link copied with the full stop
 * or the bracket that came after it, or with a star at each end, typed with a capital letter,
 * or with a slash on the end. Null for an address that is right already, or that is not near anything. It only
 * ever gives one of the site's own addresses, so a browser can safely be sent there.
 * `isId` says what a reel's id looks like (service/reels.mjs).
 */
export function addressMeant(path, isId, door = null) {
  if (path.length > NEAR_MOST) return null;
  let text;
  try { text = decodeURIComponent(path); } catch { return null; }   // not an address at all
  // A reel. Capitals count in its id, so the id is left as it is: only what was picked up
  // at either end of it is dropped (a star at each, as WhatsApp has for bold), and that may
  // hold no letter or number, or it is some other id.
  const reel = /^\/r\/[^A-Za-z0-9/_-]*([A-Za-z0-9_-]{22})[^A-Za-z0-9/]*\/*$/i.exec(text);
  if (reel) return isId(reel[1]) && path !== `/r/${reel[1]}` ? `/r/${reel[1]}` : null;
  // A page: small letters, nothing on the end, and no "index" or ".html".
  const tidy = (words) => words.replace(/[^a-z0-9]+$/, '');
  const plain = tidy(tidy(text.toLowerCase()).replace(/\.html?$/, '').replace(/\/index$/, '')) || '/';
  const guessed = GUESSED[plain];
  if (guessed && pagesAt(door)[guessed.replace(/#.*/, '') || '/']) return guessed;
  const known = Boolean(pagesAt(door)[plain]) || plain === '/add' || plain === '/make' || (plain.startsWith('/watch/') && [...WATCH, ...LASTING, ...LETTERS].includes(plain.slice('/watch/'.length)));
  return known && plain !== path ? plain : null;
}

/** What a page of the site may load: its own files, and nothing from anywhere else. */
export const SITE_POLICY = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; media-src 'self'; " +
  "connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

/**
 * What a made reel's page on another website (/r/<id>/embed) may load: the site's own files, as every page, and it is the one
 * page any other website may show in a frame. Every other page keeps frame-ancestors 'none', so no website can put the
 * box, Your reels or a reel's own page, with its delete key, inside a frame of its own. Nothing is counted there. It names nobody:
 * "frame-ancestors *" is every address on the web, and not the page in a file on somebody's own computer, where they try the lines first.
 */
export const EMBED_POLICY = SITE_POLICY.replace("; frame-ancestors 'none'", '');

/** Where Google Analytics' script comes from, and where it sends what it counts (Google's own list for a content security policy). */
const GOOGLE_SCRIPT = 'https://*.googletagmanager.com', GOOGLE_COUNTS = 'https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com';

/**
 * What a page may load where visits are counted (`counting`, a Google Analytics measurement
 * ID, from PIXELREEL_ANALYTICS): SITE_POLICY, and Google Analytics' script and where it sends.
 * Without one, SITE_POLICY itself.
 */
export const sitePolicy = (counting = null, door = null) => {
  const policy = counting
    ? SITE_POLICY.replace("script-src 'self'", `script-src 'self' ${GOOGLE_SCRIPT}`).replace("img-src 'self' data:", `img-src 'self' data: ${GOOGLE_COUNTS}`).replace("connect-src 'self'", `connect-src 'self' ${GOOGLE_COUNTS}`)
    : SITE_POLICY;
  // where the front door is on (door.mjs), Cloudflare's robot check too: its script, and the frame it may show a press in
  return door ? policy.replace("script-src 'self'", `script-src 'self' ${CLOUDFLARE}`).replace("connect-src 'self'", `frame-src ${CLOUDFLARE}; connect-src 'self'`) : policy;
};

/** Where Cloudflare's robot check (Turnstile) comes from, and the frame it shows a press in. */
const CLOUDFLARE = 'https://challenges.cloudflare.com';

/** A Google Analytics measurement ID, such as G-MJV7K1QL78, or null for anything else. */
export const measurementOf = (id) => (typeof id === 'string' && /^G-[A-Z0-9]{4,16}$/.test(id.trim()) ? id.trim() : null);

/** What the site says of itself, at its foot, on the home page and in the privacy page, where visits are counted and where not. */
const QUIET = {
  off: {
    quiet: '<p class="foot-small">No cookies. No trackers. Nothing loaded from anywhere else.</p>',
    website: '- It uses no cookies, no trackers and no adverts, and loads nothing from anywhere else.'
  },
  on: {
    quiet: '',
    website: `- It has no adverts.
- It counts its visits with Google Analytics, so that Pixel Reel knows what is used. It counts
  which pages are opened and how far down people go, which of our buttons are pressed, when a reel is
  played, played to the end, sent or made (and which, if it is one of our own), and why one could not be made. Google
  also works out roughly where you are, and what kind of device you have.
- For each reel made, it counts a word or two for what it is about (such as cooking or
  bills), how many scenes it has, and which pictures it was missing.
- Google is never sent anything you wrote or said, a reel's words or title, or the link to a reel.
- Google Analytics keeps a cookie on your device, to tell one visit from another. It is never
  used for adverts. In the EU, Iceland, Liechtenstein, Norway and Switzerland, it counts with no cookie.
- To stop the counting, choose Off under Count my visits, in Easier reading. That takes its cookie
  off your device too. If your browser is set to "Do not track", or to Global Privacy Control, it
  is never counted.
- Google's own privacy policy says what Google does with what it counts.
- Apart from Google Analytics, it loads nothing from anywhere else.`
  }
};

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const siteFile = (path) => new URL(`../site/${path}`, import.meta.url);

/**
 * Every narrator the site knows, by first name: the reel in reels/ whose first line is their
 * hello, for "Hear Anna", whether it is a woman's voice or a man's and, where its maker says,
 * what it is like (`manner`, in Speechify's own words for it or plainer ones), and where the
 * recording the voice is modelled on comes from (`from`, one of VOICE_SOURCES: Pocket TTS's own
 * table of voices says which). Their accents are in service/reels.mjs, beside the voice each one
 * is. Peter reads unless someone chooses otherwise, or Imogen where Speechify's voices read.
 */
export const NARRATORS = {
  peter: { hello: 'site-peter', who: 'man', manner: 'warm', from: 'voice-zero' },
  anna: { hello: 'voice-anna', who: 'woman', from: 'vctk' },
  vera: { hello: 'voice-vera', who: 'woman', from: 'vctk' },
  stuart: { hello: 'voice-stuart', who: 'man', from: 'voice-zero' },
  charles: { hello: 'voice-charles', who: 'man', from: 'vctk' },
  paul: { hello: 'voice-paul', who: 'man', from: 'vctk' },
  imogen: { hello: 'voice-imogen', who: 'woman', manner: 'calm', from: 'speechify' },
  hugh: { hello: 'voice-hugh', who: 'man', manner: 'deep', from: 'speechify' },
  benjamin: { hello: 'voice-benjamin', who: 'man', manner: 'very deep', from: 'speechify' },
  beatrice: { hello: 'voice-beatrice', who: 'woman', manner: 'warm', from: 'speechify' },
  edmund: { hello: 'voice-edmund', who: 'man', manner: 'lively', from: 'speechify' },
  wren: { hello: 'voice-wren', who: 'woman', manner: 'soft', from: 'speechify' },
  harper: { hello: 'voice-harper', who: 'woman', manner: 'playful', from: 'speechify' },
  dominic: { hello: 'voice-dominic', who: 'man', manner: 'deep', from: 'speechify' },
  lexi: { hello: 'voice-lexi', who: 'woman', manner: 'bright', from: 'speechify' },
  wyatt: { hello: 'voice-wyatt', who: 'man', manner: 'husky', from: 'speechify' },
  claudette: { hello: 'voice-claudette', who: 'woman', manner: 'older', from: 'speechify' },
  catriona: { hello: 'voice-catriona', who: 'woman', manner: 'lively', from: 'speechify' },
  hamish: { hello: 'voice-hamish', who: 'man', manner: 'friendly', from: 'speechify' },
  senga: { hello: 'voice-senga', who: 'woman', manner: 'relaxed', from: 'speechify' },
  linda: { hello: 'voice-linda', who: 'woman', manner: 'young', from: 'speechify' },
  kim: { hello: 'voice-kim', who: 'woman', manner: 'deep', from: 'speechify' },
  mihika: { hello: 'voice-mihika', who: 'woman', from: 'speechify' },
  rohit: { hello: 'voice-rohit', who: 'man', from: 'speechify' },
  elijah: { hello: 'voice-elijah', who: 'man', manner: 'deep', from: 'speechify' },
  isabelle: { hello: 'voice-isabelle', who: 'woman', manner: 'thoughtful', from: 'speechify' },
  augustin: { hello: 'voice-augustin', who: 'man', manner: 'soft', from: 'speechify' },
  katharina: { hello: 'voice-katharina', who: 'woman', manner: 'warm', from: 'speechify' },
  benedikt: { hello: 'voice-benedikt', who: 'man', manner: 'relaxed', from: 'speechify' },
  ines: { hello: 'voice-ines', who: 'woman', from: 'speechify' },
  unai: { hello: 'voice-unai', who: 'man', manner: 'friendly', from: 'speechify' },
  gabi: { hello: 'voice-gabi', who: 'woman', manner: 'warm', from: 'speechify' },
  fidel: { hello: 'voice-fidel', who: 'man', manner: 'deep', from: 'speechify' },
  rosanna: { hello: 'voice-rosanna', who: 'woman', from: 'speechify' },
  salvatore: { hello: 'voice-salvatore', who: 'man', from: 'speechify' },
  leticia: { hello: 'voice-leticia', who: 'woman', manner: 'warm', from: 'speechify' },
  thiago: { hello: 'voice-thiago', who: 'man', manner: 'lively', from: 'speechify' },
  madalena: { hello: 'voice-madalena', who: 'woman', from: 'speechify' },
  gaspar: { hello: 'voice-gaspar', who: 'man', from: 'speechify' },
  merel: { hello: 'voice-merel', who: 'woman', from: 'speechify' },
  wout: { hello: 'voice-wout', who: 'man', from: 'speechify' },
  iga: { hello: 'voice-iga', who: 'woman', from: 'speechify' },
  kajetan: { hello: 'voice-kajetan', who: 'man', from: 'speechify' },
  ebba: { hello: 'voice-ebba', who: 'woman', from: 'speechify' },
  arvid: { hello: 'voice-arvid', who: 'man', from: 'speechify' },
  vasilisa: { hello: 'voice-vasilisa', who: 'woman', from: 'speechify' },
  vladimir: { hello: 'voice-vladimir', who: 'man', from: 'speechify' },
  aseel: { hello: 'voice-aseel', who: 'woman', manner: 'soft', from: 'speechify' },
  ismail: { hello: 'voice-ismail', who: 'man', from: 'speechify' },
  zeynep: { hello: 'voice-zeynep', who: 'woman', from: 'speechify' },
  mustafa: { hello: 'voice-mustafa', who: 'man', from: 'speechify' },
  tsumugi: { hello: 'voice-tsumugi', who: 'woman', from: 'speechify' },
  saku: { hello: 'voice-saku', who: 'man', from: 'speechify' },
  yunseul: { hello: 'voice-yunseul', who: 'woman', from: 'speechify' },
  doyun: { hello: 'voice-doyun', who: 'man', from: 'speechify' },
  thoa: { hello: 'voice-thoa', who: 'woman', from: 'speechify' },
  trinh: { hello: 'voice-trinh', who: 'man', from: 'speechify' },
  mayumi: { hello: 'voice-mayumi', who: 'woman', from: 'speechify' },
  bayani: { hello: 'voice-bayani', who: 'man', from: 'speechify' }
};

/**
 * Where narrators' voices come from, and the licence each is used under. The credits page
 * (site/pages/credits.md) must name every one a narrator uses, and a test holds it to that:
 * the VCTK corpus's licence asks for credit, so a narrator added without one is a fault.
 */
export const VOICE_SOURCES = {
  'voice-zero': { name: 'Voice-Zero', licence: 'CC0' },
  vctk: { name: 'CSTR VCTK Corpus', licence: 'CC BY 4.0' },
  speechify: { name: 'Speechify', licence: "Speechify's API terms" }
};

const named = (narrator) => narrator[0].toUpperCase() + narrator.slice(1);

/** A narrator's voice in a word or two: "Woman, calm", or "Woman" where nobody has said more. */
const kind = (narrator) => [named(NARRATORS[narrator].who), NARRATORS[narrator].manner].filter(Boolean).join(', ');

/** Names as a sentence lists them: "Anna", "Anna or Vera", "Anna, Vera or Stuart". */
const oneOf = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} or ${names.at(-1)}`);
/** All of them: "German", "German and Dutch". */
const allOf = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

/**
 * Who reads a reel, as the choices of the old make-one form: Peter and each of
 * `narrators` (those besides Peter that read here), by first name. Nothing at all where
 * only Peter reads. The same choice as the cards in the recording room of How it works make,
 * kept in the same place on the device (site/js/voice.js).
 */
export function whoChoices(narrators = []) {
  const offered = narrators.filter((narrator) => narrator !== 'peter' && NARRATORS[narrator]);
  return offered.length ? ['peter', ...offered].map((narrator) =>
    `<label><input type="radio" name="who" value="${narrator}"${narrator === 'peter' ? ' checked' : ''}><span>${named(narrator)}</span></label>`).join('\n          ') : '';
}

/** Everyone who may read here, those of one accent together and the usual narrator first: `narrators` besides Peter, as the service offers them, and Peter. */
const readers = (narrators, usual) => {
  const offered = narrators.filter((narrator) => narrator !== 'peter' && NARRATORS[narrator]);
  const first = offered.includes(usual) ? usual : 'peter';
  const all = offered.length ? [first, ...offered.filter((narrator) => narrator !== first), ...(first === 'peter' ? [] : ['peter'])] : [];
  return byAccent(all).flatMap(([, narrators]) => narrators);
};

/** The id of an accent's voices in the panel or on How it works. */
const accentId = (accent) => `voices-${accent.toLowerCase()}`;

/**
 * The radio button that chooses `narrator`, the `first` one's pressed. Each accent's are a set of their own, as only one
 * accent's are ever in sight, and a browser's Tab key passes by a set whose pressed one is hidden: voice.js holds them all to one choice.
 */
const pickHtml = (narrator, accent, first) => `<input type="radio" name="narrator-${accent.toLowerCase()}" value="${narrator}"${narrator === first ? ' checked' : ''}>`;

/** A button for each accent of `groups` (byAccent), over their voices: the one pressed is the one whose voices are in sight (voice.js), the first one's from the start. Nothing where there is only one. */
const accentsHtml = (groups) => (groups.length < 2 ? '' : `      <div class="voicing-accents" role="group" aria-label="Accents">
${groups.map(([accent], i) => `        <button class="btn btn-paper btn-small" type="button" data-accent="${accentId(accent)}" aria-pressed="${i === 0}"${i === 0 ? ' data-mine' : ''}>${accent}</button>`).join('\n')}
      </div>
`);

/** How the list of an accent's voices starts: named after its accent, and out of sight but the first (accentsHtml). */
const listHtml = (kind, accent, i, groups) => `      <ul class="${kind}"${groups.length < 2 ? '' : ` id="${accentId(accent)}" aria-label="${accent}"${i === 0 ? '' : ' hidden'}`}>`;

/** What the voices say of themselves while only Peter can read, the month's letters being used up (Reels.voiceEmpty). */
const RESTS = 'Only Peter can read new reels just now.';

/**
 * The part of How it works where someone chooses who reads to them: a card for each of
 * `narrators` (first names, as the service offers them) and Peter, the `usual` one first and
 * chosen, each with a button to hear them say hello. Nothing at all where the service offers
 * nobody but Peter. Where they have more than one accent, one accent's cards show at a time, under a button for each, as in
 * the home page's panel (voicePanelHtml). site/js/voice.js remembers the choice. While it `rests` (Reels.voiceEmpty), only Peter can read, and it says so.
 */
export function narratorsHtml(narrators = [], usual = 'peter', rests = false) {
  const all = readers(narrators, usual);
  if (!all.length) return '';
  const first = all[0], groups = byAccent(all);
  // past one accent, its button says whose it is already
  const says = (narrator) => (groups.length > 1 ? kind(narrator) : `A ${NARRATORS[narrator].who}'s voice`);
  const card = (narrator, accent) => {
    const name = named(narrator), { hello } = NARRATORS[narrator];
    return `      <li class="voice">
        <p class="voice-name">${name}</p>
        <p class="voice-kind">${says(narrator)}</p>
        <button class="btn btn-teal btn-small" type="button" data-hear="${hello}">Hear ${name}</button>
        <label class="voice-pick">${pickHtml(narrator, accent, first)}<span><span class="voice-off">Choose<span class="sr-only"> ${name}</span></span><span class="voice-on">Chosen<span class="sr-only">: ${name}</span></span></span></label>
      </li>`;
  };
  return `  <fieldset class="wrap voices" id="voices" data-usual="${first}"${rests ? ' data-rests' : ''}>
    <legend>Who reads to you?</legend>
    <p class="voices-lead">Press Hear to listen to each of them. Then choose the one you like best. Your choice is kept on this device.</p>
${rests ? `    <p class="voices-lead">${RESTS}</p>\n` : ''}${accentsHtml(groups)}${groups.map(([accent, names], i) => `${listHtml('voices-list', accent, i, groups)}
${names.map((narrator) => card(narrator, accent)).join('\n')}
    </ul>`).join('\n')}
    <p class="said" id="voices-said" role="status">${named(rests ? 'peter' : first)} will read the reels you make.</p>
  </fieldset>`;
}

/**
 * Who reads, in the home page's box: a key with their name, the `usual` one's until voice.js puts in who was chosen on
 * this device, which opens the panel to hear and choose another (voicePanelHtml). Peter's while it `rests`. Nothing where only Peter reads.
 */
export function voiceKeyHtml(narrators = [], usual = 'peter', rests = false) {
  const [first] = readers(narrators, usual);
  return first ? `<button class="mynotes-key mynotes-voice" id="mynotes-voice" type="button" data-open="voicing" aria-haspopup="dialog" title="Choose the voice">${keyIcon(NOTE_KEYS.voice)}<span class="sr-only">Read by </span><span data-reader>${named(rests ? 'peter' : first)}</span></button>` : '';
}

/**
 * The panel the box's voice key opens: everyone who may read, each a line to choose, with a button to hear them. It is
 * the same choice as the cards on How it works (narratorsHtml), in the same names, so voice.js wakes whichever of the
 * two a page has. Where they have more than one accent, each has a button at the top, in one row that scrolls sideways
 * (site.css), and only the pressed one's voices are under them, so however many there are, a phone shows accents and
 * somebody's voices in a screen.
 */
export function voicePanelHtml(narrators = [], usual = 'peter', rests = false) {
  const all = readers(narrators, usual);
  if (!all.length) return '';
  const groups = byAccent(all), row = (narrator, accent) => `      <li class="voicing-one">
        <label>${pickHtml(narrator, accent, all[0])}<span class="voicing-who"><span class="voicing-name">${named(narrator)}</span> <span class="voicing-kind">${kind(narrator)}</span></span></label>
        <button class="btn btn-teal btn-small" type="button" data-hear="${NARRATORS[narrator].hello}">Hear<span class="sr-only"> ${named(narrator)}</span></button>
      </li>`;
  return `<dialog class="comfort voicing" id="voicing" aria-labelledby="voicing-title">
  <form method="dialog" class="comfort-in">
    <div class="comfort-head">
      <h2 id="voicing-title"><span>Voice</span></h2>
      <button class="btn btn-paper btn-small" value="close">Done</button>
    </div>
    <button class="place-key" type="button" data-open="place" aria-haspopup="dialog">${spriteSvg(ICONS.world, { scale: 2 })}<span>Your country<span data-place-name></span></span></button>
${rests ? `    <p class="voicing-rests">${RESTS}</p>\n` : ''}    <div id="voices" data-usual="${all[0]}"${rests ? ' data-rests' : ''} role="group" aria-labelledby="voicing-title">
${accentsHtml(groups)}${groups.map(([accent, names], i) => `${listHtml('voicing-list', accent, i, groups)}
${names.map((narrator) => row(narrator, accent)).join('\n')}
      </ul>`).join('\n')}
    </div>
  </form>
</dialog>`;
}

/** What the recording room on How it works says of who reads a reel, for the narrators the service offers besides Peter, and who reads unless another is chosen. */
export const whoReads = (narrators = [], usual = 'peter') => {
  const all = readers(narrators, usual), [first, ...others] = all, accents = byAccent(all).length;
  // past one accent they are too many to name
  if (accents > 1) return `${all.length} computer voices, in ${accents} accents.`;
  return first
    ? `${named(first)} reads it unless you choose ${oneOf(others.map(named))}. They are all computer voices.`
    : "He is a computer voice.";
};

/** Inline Markdown: `code`, **bold**, *emphasis* and [links](address), and [[words]] no search engine may quote, on escaped text. */
function inline(text) {
  return escapeHtml(text)
    // a web address gets a line of its own, and breaks after a slash if it must
    .replace(/`([^`]+)`/g, (_, code) => (/^https?:/.test(code) ? `<code class="address" translate="no">${code.replace(/\//g, '/<wbr>')}</code>` : `<code>${code}</code>`))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[\[([^\]]+)\]\]/g, '<span data-nosnippet>$1</span>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, words, href) => `<a href="${href}">${words}</a>`);
}

/** The Markdown these pages use (headings, with {#id} after one that is led to, paragraphs, lists) as HTML. Comments are dropped. */
export function markdownHtml(source) {
  const html = [];
  let para = [], list = null;
  const flush = () => {
    if (para.length) html.push(`<p>${inline(para.join(' '))}</p>`);
    if (list) html.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`);
    para = [];
    list = null;
  };
  for (const line of source.replace(/<!--[\s\S]*?-->\n?/g, '').split('\n')) {
    const heading = /^(#{1,3}) (.+?)(?: \{#([a-z]+)\})?$/.exec(line), item = /^(-|\d+\.) (.+)$/.exec(line);
    if (heading) { flush(); html.push(`<h${heading[1].length}${heading[3] ? ` id="${heading[3]}"` : ''}>${inline(heading[2])}</h${heading[1].length}>`); }
    else if (item) {
      const tag = item[1] === '-' ? 'ul' : 'ol';
      if (para.length || (list && list.tag !== tag)) flush();
      list ??= { tag, items: [] };
      list.items.push(item[2]);
    } else if (/^\s+\S/.test(line) && list) list.items[list.items.length - 1] += ` ${line.trim()}`;
    else if (line.trim()) { if (list) flush(); para.push(line.trim()); }
    else flush();
  }
  flush();
  return html.join('\n');
}

/**
 * Splits a page's source into the facts in the comment at its top (`key: value` lines, such
 * as its title and description) and the rest.
 */
export function pageFacts(source) {
  const facts = {};
  const top = /^<!--\n([\s\S]*?)\n-->\n?/.exec(source);
  for (const line of top ? top[1].split('\n') : []) {
    const fact = /^([a-z]+):\s*(.+)$/.exec(line.trim());
    if (fact) facts[fact[1]] = fact[2];
  }
  return { facts, body: top ? source.slice(top[0].length) : source };
}

/**
 * Pixel art as an SVG picture: rows of palette letters (see src/palette.js), each letter
 * `scale` pixels big. Crisp at any size, and there before any script has run.
 */
export function spriteSvg(rows, { colours = {}, scale = 4, named = '' } = {}) {
  const width = Math.max(...rows.map((r) => r.length)), shapes = new Map();
  rows.forEach((row, y) => {
    for (let x = 0, n; x < row.length; x += n) {
      const ch = row[x];
      for (n = 1; row[x + n] === ch;) n++;
      if (ch === '.' || ch === ' ') continue;
      const colour = colours[ch] ?? PALETTE[ch];
      shapes.set(colour, `${shapes.get(colour) ?? ''}M${x} ${y}h${n}v1h-${n}z`);
    }
  });
  const paths = [...shapes].map(([colour, d]) => `<path fill="${colour}" d="${d}"/>`).join('');
  return `<svg class="px" width="${width * scale}" height="${rows.length * scale}" viewBox="0 0 ${width} ${rows.length}" shape-rendering="crispEdges" ${named ? `role="img" aria-label="${escapeHtml(named)}"` : 'aria-hidden="true"'} focusable="false">${paths}</svg>`;
}

/** Four corners pointing outwards, and four pointing inwards: to fill the screen with a reel, and to put it back. */
const FULL_ICONS = '<svg class="ico on" viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><path d="M0 0h3v1h-2v2h-1zM6 0h3v3h-1v-2h-2zM0 6h1v2h2v1h-3zM8 6h1v3h-3v-1h2z"/></svg>' +
  '<svg class="ico" viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><path d="M2 0h1v3h-3v-1h2zM6 0h1v2h2v1h-3zM0 6h3v3h-1v-2h-2zM6 6h3v1h-2v2h-1z"/></svg>';

/**
 * What the Sound key says: what a press does, never how the sound is. "Sound on" was read as a state by some fresh markers
 * and as a button by others (flow round, 16 Dec 2026). The first while the sound is on, the second while it is off, each
 * with a picture of the sound as it is (SOUND_ICONS); player.js shows the one that fits, and boot.js before it wakes.
 */
/** What the speed key says, every speed in one place: site.css shows the one that <html data-pace> names, so it is right from the first moment and the key is always as wide. */
const SPEEDS = Object.entries(PACES).map(([pace, rate]) => `<span data-pace="${pace}"${pace === 'usual' ? ' class="on"' : ''}>${rate}x</span>`).join('');

export const SOUND_WORDS = { on: 'Turn sound off', off: 'Turn sound on' };

/** A speaker with its sound coming out, while the sound is on; with a cross where the sound was, while it is off. */
const SOUND_ICONS = {
  on: ['....X.....', '...XX...X.', '..XXX.X..X', 'XXXXX..X.X', 'XXXXX..X.X', 'XXXXX..X.X', 'XXXXX..X.X', '..XXX.X..X', '...XX...X.', '....X.....'],
  off: ['....X.....', '...XX.....', '..XXX.....', 'XXXXX.X..X', 'XXXXX..XX.', 'XXXXX..XX.', 'XXXXX.X..X', '..XXX.....', '...XX.....', '....X.....']
};

const PLAY_ICON = '<svg class="ico" viewBox="0 0 7 8" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><path d="M0 0h2v1h2v1h2v1h1v2h-1v1h-2v1h-2v1h-2z"/></svg>';
/** On the key under the picture, with Play: two bars, and an arrow that goes round. */
const PAUSE_ICON = keyIcon(['XXX..XXX', 'XXX..XXX', 'XXX..XXX', 'XXX..XXX', 'XXX..XXX', 'XXX..XXX', 'XXX..XXX', 'XXX..XXX']);
const AGAIN_ICON = keyIcon(['..XXXX.X', '.XX..XXX', 'XX...XXX', 'XX......', 'XX.....X', 'XX....XX', '.XX..XX.', '..XXXX..']);
/** Beside it, the scene before and the next one: an arrow that stops at a line. They said Back and Next, which on a page of the web are the page before and another cartoon (26 Dec 2026). */
const SCENE_ICONS = {
  before: keyIcon(['XX......XX', 'XX....XXXX', 'XX..XXXXXX', 'XX.XXXXXXX', 'XX.XXXXXXX', 'XX..XXXXXX', 'XX....XXXX', 'XX......XX']),
  after: keyIcon(['XX......XX', 'XXXX....XX', 'XXXXXX..XX', 'XXXXXXX.XX', 'XXXXXXX.XX', 'XXXXXX..XX', 'XXXX....XX', 'XX......XX'])
};

/**
 * The player as it stands before its script wakes it (site/js/player.js): the screen, the
 * progress bar, the caption and the buttons, and in the corner of the screen a button that
 * fills the whole screen with the reel. With `name`, it is for that reel in reels/, and
 * says its title, and has every scene's caption in its caption box already, as the script
 * puts them, so the box is as tall as the longest before the script wakes and nothing under
 * it moves when it does; without, it is empty, for the script to fill in, but for its title
 * where the page knows it (`titleHtml`, already made safe): a made reel's page. One drawn while
 * its reel is made (`waiting`: its state, and who reads it) says what is being done, and has
 * out of sight every other thing the wait may say, the two things the player says once it is
 * ready (READY, STILL), and words as long as a scene's longest (ROOM), so the words keep room
 * for the longest and none of it moves what is under them, then or the moment it can be played.
 * It is drawn as its script will leave it (site/js/watch.js): no Play, its buttons off (`off`:
 * so too one that could not be made), and the name it has while Claude writes it out of sight,
 * for the script to put what was asked for in its place, and the room, unseen, for the `longest` of its scenes' names beside its widest time, and for how `long` a made one is, which its script says on the key that plays it (round 108: for a moment as the page
 * opened, a reel being made looked ready to play, and was called Your reel, then all of that
 * changed at once). It has Stop too, out of sight, which the script shows under what the wait says to whoever asked for
 * the reel on this device while Claude writes it (usability test N1; STOP_WORDS).
 */
/**
 * What the button that stops a reel being written says: what it does, which is to throw the reel away and go back to the box
 * with what was asked still in it. "Stop" alone, over the wait's picture, had fresh markers ask "Stop what? Would she lose her
 * reel?"; of three wordings shown to fresh markers, "Stop making this reel" and "Stop and go back" left Maureen, who pressed
 * Enter too soon, afraid for her words, and this one did not (flow round, 16 Dec 2026).
 */
export const STOP_WORDS = 'Stop and change my question';

/**
 * The words of the reel called `name` in reels/, a line for each scene, closed until somebody presses it: for whoever would
 * sooner read than watch, and to search and copy, which a reel cannot be ({{said:name}}, on a post of the blog).
 */
function saidHtml(name) {
  const { scenes } = JSON.parse(readFileSync(new URL(`../reels/${name}/reel.json`, import.meta.url), 'utf8'));
  return `<details class="post-said"><summary>Read it instead</summary><ol>${scenes.map((scene) => `<li><strong>${escapeHtml(scene.caption)}</strong> ${escapeHtml(scene.say ?? '')}</li>`).join('')}</ol></details>`;
}

export function playerHtml(name = null, { titleHtml = null, waiting = null, held = [], long = null, longest = null, off = Boolean(waiting), reel = name ? JSON.parse(readFileSync(new URL(`../reels/${name}/reel.json`, import.meta.url), 'utf8')) : null } = {}) {
  const title = titleHtml ?? escapeHtml(reel?.title ?? 'A pixel reel');
  const own = waiting ? null : reel?.intro ?? INTRO;
  const intro = waiting ? wholeHtml(waitingFor({ state: waiting.state, narrator: waiting.who }).words) : escapeHtml(keepStarts(beforeKeys(own)));
  // words that promise sound have the quiet ones with them, last, shown in their place while the sound is off (site.css; setWords, player.js)
  const loud = own === INTRO;
  const keyOff = off ? ' disabled' : '';
  // with the big Play over its picture, the key under it plain (big-shown, player.js): it was gold too till the script woke
  return `<div class="reel${off ? ' is-waiting' : ' big-shown'}"${name ? ` data-reel="${escapeHtml(name)}"` : ''}>
  <div class="reel-screen">
    <canvas width="960" height="540" role="img" aria-label="Pictures for: ${title}"></canvas>
    <button class="reel-big" type="button"${off ? ' hidden' : ''}>${PLAY_ICON}<span>Play</span></button>
    <div class="reel-corner">
      <button class="reel-speed" type="button"${keyOff}><span class="sr-only">Speed: </span>${SPEEDS}</button>
      <button class="reel-sound" type="button"${keyOff}><span class="on">${keyIcon(SOUND_ICONS.on)}${SOUND_WORDS.on}</span><span>${keyIcon(SOUND_ICONS.off)}${SOUND_WORDS.off}</span></button>
      <button class="reel-full" type="button" aria-label="Fill the screen"${keyOff}>${FULL_ICONS}</button>
    </div>
  </div>
  <div class="reel-seek" role="slider" ${waiting ? 'tabindex="-1" aria-disabled="true"' : 'tabindex="0"'} aria-label="Where you are in the reel" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0"><div class="reel-seek-fill"></div></div>
  <div class="reel-cap${longest?.name ? ' has-room' : ''}">
    <p class="reel-title"${waiting && title === escapeHtml(WRITING_TITLE) ? ' data-naming' : ''}>${title}</p>
    <p class="reel-time" aria-hidden="true"></p>
    <div class="reel-words" aria-hidden="true"><p class="on"${loud ? ' data-loud' : ''}>${intro}</p>${(reel?.scenes ?? []).map((scene) => `<p>${escapeHtml(scene.caption ?? '')}</p>`).join('')}${(waiting ? waitRoom(waiting.who) : []).map((html) => `<p data-wait>${html}</p>`).join('')}${held.map((words) => `<p data-held>${escapeHtml(words)}</p>`).join('')}${loud ? `<p data-hush>${escapeHtml(HUSHED)}</p>` : ''}</div>${waiting ? `
    <button class="reel-stop" type="button" hidden>${STOP_WORDS}</button>` : ''}${longest?.name ? `
    <div class="cap-room" aria-hidden="true"><span class="cap-name"><span class="cap-two">${escapeHtml(inTwoLines(longest.name))}</span><span class="cap-all">${escapeHtml(longest.name)}</span></span><span class="cap-time">${escapeHtml(longest.time)}</span><span class="cap-words">${escapeHtml(longest.says || ROOM)}</span></div>` : ''}
  </div>
  <p class="sr-only reel-live" aria-live="polite"></p>
  <div class="reel-keys">
    <button class="reel-back" type="button" title="The scene before"${keyOff}>${SCENE_ICONS.before}</button>
    <button class="reel-play" type="button"${keyOff}><span class="on"${long ? ` data-room="${escapeHtml(long)}"` : ''}>${PLAY_ICON}Play</span><span>${PAUSE_ICON}Pause</span><span>${AGAIN_ICON}Again</span></button>
    <button class="reel-next" type="button" title="The next scene"${keyOff}>${SCENE_ICONS.after}</button>${waiting ? `
    ${stepsHtml(stepOf({ state: waiting.state }))}` : ''}
  </div>
  <noscript><p class="reel-off">This reel needs JavaScript switched on to play.</p></noscript>
</div>`;
}

/**
 * The steps of making a reel (STEPS in site/js/reels.js), for under the picture of a reel being made, over the player's
 * buttons while they are switched off (site.css): each a small picture with its word under it, and a tick for a step that
 * is done, which site.css shows in place of its picture. watch.js moves `aria-current` and `data-done` on as the making does.
 */
export function stepsHtml(at = 0) {
  return `<ol class="reel-steps" aria-label="Making it">${STEPS.map(([name, word], i) => `<li data-step="${name}"${i === at ? ' aria-current="step"' : i < at ? ' data-done' : ''}>${keyIcon(STEP_ICONS[name])}${keyIcon(STEP_ICONS.done, 'ico-done')}<span>${word}</span></li>`).join('')}</ol>`;
}

/**
 * The steps' pictures: a page of words, a pencil, a speaker (not a microphone, which the box under it has), a picture, and a
 * flag at the end, not Play, which a fresh marker would have pressed (16 Dec 2026); and the tick a step done shows instead.
 */
const STEP_ICONS = {
  read: ['XXXXXXX...', 'X.....XX..', 'X.XXX.XXX.', 'X........X', 'X.XXXXXX.X', 'X........X', 'X.XXXXX..X', 'X........X', 'X.XXXXXX.X', 'X........X', 'XXXXXXXXXX'],
  write: ['.......XX.', '......XXXX', '.....XXXX.', '....XXXX..', '...XXXX...', '..XXXX....', '.XXXX.....', '.XXX......', 'XXX.......', 'XX........'],
  voice: ['....X.....', '...XX...X.', '..XXX.X..X', 'XXXXX..X.X', 'XXXXX..X.X', 'XXXXX..X.X', 'XXXXX..X.X', '..XXX.X..X', '...XX...X.', '....X.....'],
  draw: ['XXXXXXXXXX', 'X........X', 'X.XX.....X', 'X.XX..X..X', 'X....XXX.X', 'X...XXXXXX', 'X..XXXXXXX', 'X.XXXXXXXX', 'XXXXXXXXXX'],
  ready: ['XXXXXXXXXX', 'XXXXXXXXX.', 'XXXXXXXX..', 'XXXXXXXXX.', 'XXXXXXXXXX', 'XX........', 'XX........', 'XX........', 'XX........', 'XX........'],
  done: ['..........', '........XX', '.......XXX', '......XXX.', 'XX...XXX..', 'XXX.XXX...', '.XXXXX....', '..XXX.....', '...X......', '..........']
};

/** A line under a reel's picture as its sentences, each kept whole where it fits (wholeSentences), as watch.js says the wait's. */
const wholeHtml = (line) => wholeSentences(line).map((sentence) => `<span class="whole">${escapeHtml(sentence)}</span>`).join(' ');

/**
 * All a made reel's page may say under its picture while it waits, read by `who`, and once it can be played, as markup:
 * the wait's words as watch.js says them, so the room kept for each is the room it takes. Marked (data-wait), the player
 * keeps them once the reel the page waited for opens, so the room stays as the wait had it (player.js, setWords).
 */
const waitRoom = (who) => [...waitingWords(who).map(wholeHtml), ...[READY, ROOM, STILL].map((words) => escapeHtml(words))];

/** A small picture for a key with no word on it: `rows` of pixels ('X' is one), drawn in the colour of the words round it. */
function keyIcon(rows, more = '') {
  let d = '';
  rows.forEach((row, y) => { for (const run of row.matchAll(/X+/g)) d += `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`; });
  return `<svg class="ico${more ? ` ${more}` : ''}" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
}

/**
 * The keys of the box: a paperclip (on a phone a camera, as what somebody there wants to show it is on paper in their hand),
 * a microphone, and the X that takes what was given with it (a link, a photo or a PDF)
 * out of it again; and beside Try one, an arrow round, that shows other things to try (12 Dec 2026).
 */
const NOTE_KEYS = {
  camera: ['....XXXX....', '...XXXXXX...', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXX....XXXX', 'XXX..XX..XXX', 'XX..XXXX..XX', 'XX..XXXX..XX', 'XXX..XX..XXX', 'XXXX....XXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX'],
  clip: ['..XXXXXX..', '.XXXXXXXX.', 'XX......XX', 'XX......XX', 'XX..XX..XX', 'XX..XX..XX', 'XX..XX..XX', 'XX..XX..XX', 'XX..XX..XX', 'XX..XX..XX', 'XX..XX..XX', '....XX..XX', '....XXXXXX', '.....XXXX.'],
  x: ['XX......XX', 'XXX....XXX', '.XXX..XXX.', '..XXXXXX..', '...XXXX...', '...XXXX...', '..XXXXXX..', '.XXX..XXX.', 'XXX....XXX', 'XX......XX'],
  turn: ['...XXXX..X', '.XXXXXXXXX', '.XX...XXXX', 'XX...XXXXX', 'XX........', 'XX......XX', 'XX......XX', '.XX....XX.', '.XXXXXXXX.', '...XXXX...'],
  voice: ['....XX....', '...XXX..X.', 'XXXXXX...X', 'XXXXXX.X.X', 'XXXXXX.X.X', 'XXXXXX.X.X', 'XXXXXX.X.X', 'XXXXXX...X', '...XXX..X.', '....XX....'],
  mic: ['...XXXX...', '...XXXX...', '...XXXX...', 'XX.XXXX.XX', 'XX.XXXX.XX', 'XX.XXXX.XX', 'XX.XXXX.XX', 'XX..XX..XX', 'XXX....XXX', '.XXXXXXXX.', '....XX....', '....XX....', '..XXXXXX..', '..XXXXXX..']
};

/**
 * Things to try in the box on the home page, each a first reel: the things people really wonder about, as
 * somebody would ask them, never a title from a textbook. Each can be told in about a minute with clear pictures, is as
 * true next year, is nobody's own health or money, names nobody living, and takes two lines at
 * most on a 360 phone (about 40 letters), as each place is as tall as the longest question it may hold (site.css). The main thing each
 * shows has a picture in the library or the bank (npm run bank -- find), and none hangs on just where things stand, such as a game's
 * board: made as reels, such ones were plain cards, or books for a board (17 Dec 2026).
 * They are offered with the box while nothing of the visitor's own is in it, where one press puts it in the box and plays it.
 * Two of the four are about real life, and popcorn is not first: with popcorn, songs, fireflies and traffic jams, 13 readers of 16 took
 * the page to be for children, and with these 4 did, as many choosing the one as the other (24 Dec 2026).
 */
export const TRY_ONE = [
  'How do supermarkets get you to buy more?', 'Why do songs get stuck in your head?', "Why can't a country just print more money?", 'Why does popcorn pop?'
];
/**
 * More things to try, with the box on the home page only, in the order the arrow round brings them up, four at a time (two
 * on a phone). Every ready reel was watched, a picture of each scene, and they stand by what was seen (23 Dec 2026): first
 * those whose pictures show the answer, down to the phone that knows which way is up, mixed so that each four are of
 * different kinds (animals, the body, tech, an everyday mystery, food, space and weather, the home, money or how to do
 * something); then the fair ones. Each is made ready once, by npm run ready -- make when a maintainer asks for it, and its
 * reel looked over: one whose words are wrong is taken off the list rather than offered (18 Dec 2026, eleven), and its kept
 * reel is then given to nobody. One whose pictures miss its answer goes to TRY_KEPT.
 */
export const TRY_MORE = [
  'Why does toothpaste ruin orange juice?', 'How does noise-cancelling work?', 'Why do stars twinkle?', 'Why do traffic jams come from nowhere?',
  'Why does shaken cola explode?', "Why can't you tickle yourself?", "Why don't spiders stick to their own webs?", 'How does soap actually clean things?',
  'Why do bananas ripen everything near them?', 'How does a QR code still work when torn?', 'How do fireflies glow?', 'Why do cables tangle themselves?',
  'Why do flamingos stand on one leg?', 'Why does your tummy rumble?', 'How does a compass know where north is?', 'Why does turning it off and on again work?',
  'How do the holes get into Swiss cheese?', 'Why can you hear the sea in a shell?', 'How do you open a stuck jar?', 'How do you make a strong password?',
  'How do bees make honey?', 'What actually is a hiccup?', 'How do touchscreens feel your finger?', 'What does a candle flame actually burn?',
  'Why does honey never go off?', 'How do banks make money from savings?', 'How does non-stick stick to the pan?', "How does a phone know it's your face?",
  'Why do onions make you cry?', 'Why do boomerangs come back?', 'How do pigeons find their way home?', 'How do vending machines know a coin?',
  'Why does chilli feel hot?', 'What actually is the cloud?', "Why don't microwaves heat the plate?", 'Why do old books smell so good?',
  'Why do eggs go hard when you boil them?', 'How does a video call cross the ocean?', 'How does a small debt grow so big?', 'How do you keep cut flowers alive longer?',
  'How do they get the caffeine out of coffee?', 'How does Wi-Fi get through walls?', 'How does insurance make any money?', 'Why do kettles go quiet before they boil?',
  'How does a whole song fit in a phone?', 'Why is a banknote worth anything?', 'How does a phone charge with no wire?', 'How does your phone know which way is up?',
  'Why does mint taste cold?', 'How did people wake before alarm clocks?', 'Why does rain smell so good?', 'Why does music give you goosebumps?',
  'Why do plane windows have a tiny hole?', 'Why is space dark if the Sun is so bright?', 'Why do prices end in 99?', 'Why does your voice sound odd recorded?',
  'Why does ice cream give you brain freeze?', 'What if you fell into a black hole?', 'How do you spot a fake email?', 'How does a plane stay up?',
  'Why is yawning catching?', 'Why is the sea salty?', 'How do woodpeckers avoid headaches?', 'Why do you walk in and forget why?',
  'Why does an hour have 60 minutes?', 'Why do your feet get pins and needles?', 'Why do floorboards creak at night?', 'What actually is inflation?',
  'Why do paper cuts hurt so much?', 'How do you grow a seedless grape?', "Why don't satellites fall down?", 'How does a fridge keep cold?',
  'How does a heavy ship float?', 'How does autocorrect guess your word?', "Why isn't Pluto a planet any more?", 'How does a key know its own lock?',
  'Why do you jolt awake as you fall asleep?', 'Why does the Tower of Pisa lean?', 'How does the Moon move the sea?', 'How do ants all find your picnic?',
  'Why do wheels spin backwards in films?', 'How does a toilet flush with no power?', 'Why do dreams vanish when you wake up?', 'Why do cut apples go brown?',
  'Why do zebras have stripes?', 'Why does time speed up as you get older?', 'Why is February so short?', 'Why does cling film cling?',
  'How do you stop a door squeaking?'
];

/**
 * Things to try that are not offered on the home page, as the pictures of their reels work against their answers: penguins on
 * ice in sunshine, a chameleon that never changes colour, a barcode reel with no barcode in it (23 Dec 2026). Their reels are
 * true and stay ready, so whoever asks one is still given it at once and at no cost. One made again and good goes back to TRY_MORE.
 */
export const TRY_KEPT = [
  'How do chameleons change colour?', 'Why do phones die faster in the cold?', 'Why does toast land butter side down?', "Why don't penguins' feet freeze?",
  'Why do fingers go wrinkly in the bath?', 'Why do radiators go under the window?', 'How did they keep ice before freezers?', 'Why does thunder come after lightning?',
  'Why do cats knead blankets?', 'Why does the Moon follow your car?', 'Why is the other queue always faster?', 'How do birds sleep without falling off?',
  "Why aren't keyboards in ABC order?", "Why don't clouds fall out of the sky?", 'How does a train steer round a bend?', 'Why can you see the Moon in the daytime?',
  'How does a barcode know the price?', 'Why do golf balls have dimples?', 'Why do cats always land on their feet?', "Why doesn't glue stick to its own bottle?",
  'How did sailors steer by the stars?', 'How did they move the pyramid stones?', 'Why is snow white when water is clear?', 'Why do sunsets turn red?'
];

/** A still out of the film of a question (npm run films), on its key. Only those in sight are fetched (site.css), a page at a time, and the next few as the arrow round is reached for (notes.js). */
const filmHtml = (name) => `<span class="film"><img src="/site/art/film-${name}.png" width="107" height="61" alt="" loading="lazy"></span>`;

/** The things to try as they stand under the box: those with a film of their own first, then those that are not drawn yet, each with its small picture off the sheet. */
export const TRY_ROWS = [...TRY_ONE, ...TRY_MORE].sort((a, b) => Boolean(filmOf(b)) - Boolean(filmOf(a)));

function tryRow(words) {
  const film = filmOf(words), [x, y] = tryPlace(words) ?? [];
  const own = film ? 'class="mynotes-try-one has-film"' : 'class="mynotes-try-one"', small = film || x === undefined ? '' : ` data-x="${x}" data-y="${y}"`;
  return `<li><button ${own} type="button" data-try-note="${escapeHtml(words)}"${small}>${film ? filmHtml(film.name) : ''}${escapeHtml(words)}</button></li>`;
}

/** What Pixel Reel promises whoever makes a reel, each with its picture (src/icons.js), under the box. */
const PROMISES = [['money', 'Free'], ['person', 'No sign-up'], ['bin', 'Delete any time']];

/**
 * What the home page's box says of money where there is a till: how many reels are free and what more cost, in one breath, "3 free a
 * month, or 40 for £3 a month", as without its last two words 5 readers in 8 took it for £3 once. "Free to try", with Prices in the bar over it, left 5 readers in 8 wondering when it would ask for money, and
 * the number alone, "3 free a month", did the same: they asked what came after it (24 Dec 2026). Its picture is a present, as a pound coin
 * "wants my money". The price is of the cheapest plan,
 * drawn as the first country it is sold in pays it, until the page knows where its visitor is (showCosts, place.js). `door` is
 * Door.page; nothing where there is no till, no plan on sale or no number set.
 */
export function costSays(door) {
  const { free, till } = door ?? {};
  if (!till?.least || !free?.most) return '';
  const { reels, prices } = till.least, [usual] = Object.values(prices);
  return `${free.most} free a ${free.period}<span data-costs="${escapeHtml(JSON.stringify(prices))}">, <span class="whole">or ${reels} for <span data-cost>${escapeHtml(usual)}</span> a month</span></span>`;
}

/** And in the room of How it works that says it: how many more, for what, and the way to the prices, all of it hidden where nothing is sold. "From £3 or $4 a month" said neither what that buys nor that it is sold in two countries (25 Dec 2026). */
const moreCosts = ({ least }) => {
  if (!least) return ' <a href="/plans">See the prices</a>';
  const [usual] = Object.values(least.prices);
  return `<span data-costs="${escapeHtml(JSON.stringify(least.prices))}"> <span class="whole">Want more?</span> <span class="whole">${least.reels} for <span data-cost>${escapeHtml(usual)}</span> a month.</span> <a href="/plans">See the prices</a></span>`;
};

/**
 * The account panel (door.js), where the front door is on: a button for each company somebody may sign in with (`door.ways`,
 * joining.mjs), or an email with a link and a number, and what they agree to. One line over them (account-says) says why it opened
 * and what a free account gives (`data-offer`, offerSays, from the plan's allowance as set). That line describes the panel, so a
 * screen reader says why it opened as it does: written while the panel was still closed, it was never heard (access hunt F3, 18
 * Dec 2026). Once signed in, everything of theirs is on a page of its own (/you, member.mjs). `door` is Door.page (door.mjs), and
 * where it has a till (`door.till`, till.mjs) the panel says so (`data-till`), for the page to lead to the plans (sayPlans, door.js).
 */
export function accountPanelHtml(door) {
  const offer = offerSays(door.free);
  return `<dialog class="comfort account" id="account" aria-labelledby="account-title" aria-describedby="account-top"${offer ? ` data-offer="${escapeHtml(offer)}"` : ''}${door.till ? ' data-till' : ''}>
  <div class="comfort-in">
    <div class="comfort-head">
      <h2><span id="account-title" tabindex="-1">${PANEL_SAYS.out}</span></h2>
      <button class="btn btn-paper btn-small" type="button" id="account-close">Close</button>
    </div>
    <div class="account-top" id="account-top"><p class="account-says" id="account-says" role="status"></p></div>
    <div class="account-ways" id="account-ways">${companiesHtml(door.ways)}
      <form class="account-form" id="account-email">
        <label for="account-address">Your email address</label>
        <input class="account-field" id="account-address" type="email" name="email" autocomplete="email" maxlength="254" spellcheck="false" aria-describedby="account-address-says" required>
        <p class="account-says" id="account-address-says" role="status"></p>
        <div class="account-check" id="account-check" hidden></div>
        <button class="btn ${door.ways?.length ? 'btn-paper' : 'btn-teal'}" type="submit">Email me a number</button>
      </form>
      <form class="account-form" id="account-number" hidden>
        <label for="account-digits">Number from the email</label>
        <input class="account-field account-digits" id="account-digits" name="number" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" aria-describedby="account-digits-says" required>
        <p class="account-says" id="account-digits-says" role="status"></p>
        <button class="btn btn-teal" type="submit">Sign in</button>
        <p class="number-help">Not there? Look in your spam too.</p>
        <div class="account-buttons">
          <button class="btn btn-paper btn-small" type="button" id="account-again">Send it again</button>
          <button class="btn btn-paper btn-small" type="button" id="account-other">Change address</button>
        </div>
      </form>
      <button class="btn btn-gold" type="button" id="account-link" hidden>Sign in</button>${joiningHtml()}
    </div>
  </div>
</dialog>`;
}

/**
 * The account in the bar, where the front door is on (door.js): for nobody signed in, Sign in, in words, which opens the account
 * panel; signed in (data-account on <html>, boot.js and door.js), a little person with a tick on them, and the one menu of the
 * site under it (startPerson, menu.js): how many new reels are left, then their reels, their account, how it works, Easier reading
 * and signing out. There is always one of the two in sight: it was in a menu alone, which a computer never showed, and nobody
 * signed in on one could sign out or close their account (access hunt F1, 18 Dec 2026). Without the scripts it is a link to /you.
 */
const personHtml = (path) => `
    <div class="top-person">
      <a class="top-account" href="/you" data-open="account">${spriteSvg(ICONS.person, { scale: 2 })}<span class="account-tick account-in" hidden data-styled>${spriteSvg(ICONS.tick, { scale: 1 })}</span><span class="account-out">Sign in</span><span class="sr-only account-in" hidden data-styled>${PANEL_SAYS.in}: signed in</span></a>
      <div class="person-menu" id="person-menu" hidden>
        <p class="person-left"><strong data-left-says></strong> <span data-left-more></span></p>
        <p class="person-whose"></p>
        <ul role="list">
          ${markHere(['/yours">Your reels', '/you">Your account', '/how">How it works and questions'].map((link) => `<li><a href="${link}</a></li>`).join('\n          '), path)}
          <li><button type="button" data-open="comfort" aria-haspopup="dialog">Easier reading</button></li>
          <li><button type="button" id="person-out">Sign out</button></li>
        </ul>
        <p class="account-says" id="person-says" role="status"></p>
      </div>
    </div>`;

/** What the bar has as well where there is a till: the prices, for somebody not signed in, and the way to more, for whoever could buy it (`data-more`, markLeft in site/js/door.js). */
const barTill = (door, path) => (door?.till
  ? { barprices: markHere('\n      <a class="top-prices" href="/plans">Prices</a>', path), barmore: '\n    <a class="btn btn-gold top-more" href="/plans">Get more<span class="top-more-what"> reels</span></a>' }
  : { barprices: '', barmore: '' });

/**
 * What the site says of itself (QUIET) as visits are counted (`counting`) and as the front door is (`door`, Door.page or
 * null): where it is on, the site keeps cookies (privacyDoor says which) and loads Cloudflare's robot check, so it never
 * says it has no cookies, or loads nothing from anywhere else; off, it says what it said before it.
 */
export function quietOf(counting, door) {
  const quiet = QUIET[counting ? 'on' : 'off'];
  if (!door) return quiet;
  if (counting) {
    const website = quiet.website.replace('- Apart from Google Analytics, it loads nothing', "- Apart from Google Analytics and Cloudflare's robot check, it loads nothing");
    return { ...quiet, website: website.replace('- Google is never sent', `${joinedSaid(door)}${door.counts ? ownCount(door, true) : ''}- Google is never sent`) };
  }
  return {
    quiet: '<p class="foot-small">No trackers. No adverts.</p>',
    website: `- It uses no trackers and no adverts. Apart from Cloudflare's robot check, it loads nothing from\n  anywhere else.${door.counts ? `\n${ownCount(door).trimEnd()} To stop it, choose Off under Count my\n  visits, in Easier reading.` : ''}`
  };
}

/** What the privacy page says is counted of accounts and paying (countJoined and countPaid, site/js/count.js, and the one question of startPlan, till.js). */
const joinedSaid = ({ till }) => `- It counts that an account was made${till ? `, or a plan paid for, with its name and price, and why
  people say they stopped paying` : ''}. Never whose.\n`;

/** And of the site's own count (site/js/came.js, service/numbers.mjs). */
const ownCount = ({ till }, google = false) => `- It keeps a count of its own too: how many people came, from which website, such as Google, on which of our pages, and
  whether on a phone or tablet, or a computer; how many pressed Make it, watched, sent or opened a reel, played one of ours, used their last free one, pressed the question ready in our box or one at the end of our film, or pressed the button in an email of ours${till ? `; how many looked at the prices and
  went to pay, and why people say they stopped paying` : ''}; how far into reels people watch, by what they are about; how long people
  wait, and where a page of ours broke. Never which reel somebody made, and nothing that says who you are.${google ? ' Google is told of these too, and which website or link of ours you came from.' : ''} Your device
  keeps the last day it did each, which reels it played, sent and made again, where you first came from, when
  you asked for a reel, until it comes, and which link of ours you pressed. If your device says it is in the EU,
  Iceland, Liechtenstein, Norway or Switzerland, or will not say, you are left out of this count, and it keeps nothing for it.
`;

/**
 * What the privacy page says that the front door changes (site/pages/privacy.md): off, exactly what it said before it,
 * and on, the robot check, the accounts and the day's counting, in plain words. `door` is Door.page, or null.
 */
export function privacyDoor(door) {
  if (!door) {
    return {
      keyscookie: '',
      nobody: '**It never asks who you are:** there are no accounts, so no names or email addresses.',
      counted: '**A count, to stop misuse:** your internet address is counted for up to a day. It is never\n  written down.',
      doorwho: '',
      cookies: '',
      waits: '',
      marked: '',
      listtoo: '',
      deletehere: 'was made on'
    };
  }
  return {
    keyscookie: '- One more cookie keeps the keys to the reels you made without an account, so that you can still\n  delete them if your browser forgets your list. Pixel Reel only hands them back to you.\n',
    nobody: `**An account, only if you make one:** your email address, how you sign in, the days you joined\n  and last signed in, how many reels you made in the day or month, which emails you want,${door.counts ? ' the last day\n  you made one, whether you made one a week and four weeks after you joined, one word\n  for where you first came from, such as Google, the name of the link of ours you pressed,' : ''} and\n  a list of your reels, so they are on every device you sign in on. [Delete it any\n  time](/account/delete): the address and the list go at once. A spare copy of every account\n  is made each day, in case something goes wrong, and goes after 14 days. What you\n  change or delete can be in one until then.\n${door.till ? '  If you press Pay: which plan, Stripe\'s number for that page, and your time zone, so our emails\n  name the right day. If you pay: until when, what you paid and when, which payment we last reminded you of, and Stripe\'s numbers for you.\n' : ''}${door.till?.own ? "  If your reels have your own ending: its name, web address and logo, until you take them off or\n  delete your account. A logo is shown to Anthropic's AI as you add it, to see that it is fit to show. A reel you made keeps its own until you delete it.\n" : ''}  When you delete your account a little stays, under a code made from your address, so we know it if you come back: how many reels you made\n  that day or month, how often you signed out, and when we last sent you a sign-in email. That last stays too if you ask for one and never sign in.${door.till ? ' If you paid, Stripe keeps its own record of it.' : ''}`,
    marked: ' If you have an account, a mark of it\n  is kept there, with the day. It goes after you delete the reel, or with your account.',
    listtoo: ' (kept with your\n  account too, if you have one)',
    counted: '**A count, to stop misuse:** your internet address is counted for up to a day. It is never\n  written down. Reels made without an account are counted on your device too.',
    doorwho: `- **[Cloudflare](https://www.cloudflare.com/privacypolicy/)** checks that a person, not a robot,\n  asks for a new reel or a sign-in email. It sees your internet address and your browser, not your words.\n${(door.ways ?? []).map(companySaid).join('')}- **[Resend](https://resend.com/legal/privacy-policy)** sends our emails: the number to sign\n  in with, a welcome, and a note if your reels run out${door.till ? ' or you pay' : ''}. It sees your email address,\n  and tells us whether an email arrived. We count how many, never whose. If it says\n  that no more can reach you, we keep that with your sign-in, to tell you, until one does\n  or you delete your account.${door.hello ? '\n  What you write to hello@pixelreel.pro goes through it too, and it keeps a copy.' : ''}\n${door.till ? '- **[Stripe](https://stripe.com/privacy)**, only if you press Pay, takes your payment on its own page. It is\n  given your email address as that page opens, paid or not, and it sees your card. We see only the\n  last four numbers, do not keep them, and put them in an email only if that card does not go through.\n' : ''}`,
    cookies: '- Two small cookies: one keeps you signed in, and one counts the reels this device made without\n  an account. Neither follows you to other websites.\n' + (door.ways?.length ? '- One more while you sign in with a company, gone within half an hour.\n' : '')
      + '- When you sign out, the reels you saved on that device to work with no internet go from it. A code\n  stays, which does not say which reels they were, so that they are saved again when you sign back in there.\n',
    waits: '\n  If you must sign in first, your words wait on your device, so that your reel can be made once you have.\n  They are used for half an hour at most, and go when you next open Pixel Reel after that.',
    deletehere: 'was made on or any you sign in on'
  };
}

/** On Your reels with none on this device, for somebody signed out: theirs may be on another, and come here once they sign in on both (site/js/together.js). */
const REELS_WITH_ACCOUNT = '\n      <p class="for-out" data-quiet><span data-out-says="Made some on another device?">Made some on another device?</span> <button class="plain-btn" type="button" data-open="account" aria-haspopup="dialog" data-out-says="Sign in on both to see them here" data-out-elsewhere="Sign in to see your reels">Sign in on both to see them here</button></p>';

/**
 * And over the list: that an account keeps it for good, as a browser may forget it (keys.mjs brings back only what was made here); or, where what
 * is saved on a phone stayed as they signed out somewhere else (sayElsewhere, site/js/door.js), why there is no more of it.
 */
const REELS_STAYED = '\n      <p class="for-out" data-out-keep>These are only on this device. <button class="plain-btn" type="button" data-open="account" aria-haspopup="dialog">Sign in to have them on all your devices</button></p>\n      <p class="for-out" data-out-why hidden>You signed out on another device. <button class="plain-btn" type="button" data-open="account" aria-haspopup="dialog">Sign in to see all your reels</button></p>';

/** What the privacy page says of a company somebody may sign in with: its own page, and all it tells Pixel Reel. */
const companySaid = (way) => `- **[${COMPANIES[way]}](${COMPANY_PRIVACY[way]})**, if you continue with it, tells Pixel Reel your email\n  address and a number of its own for you, and nothing else.\n`;
const COMPANY_PRIVACY = { google: 'https://policies.google.com/privacy', facebook: 'https://www.facebook.com/privacy/policy/', microsoft: 'https://www.microsoft.com/privacy/privacystatement' };

/** The second promise where the front door may ask somebody to sign in (door.mjs): a first reel still needs none. */
const NO_SIGN_UP_YET = 'No sign-up to start', NO_CARD_YET = 'No card or sign-up to start';

/**
 * The reels the website plays that say there are no accounts, and the copy of each that is played instead while the front door is on, as
 * doorWords says the pages' own words. Each copy is its reel with only those words changed, in the same voice; the privacy reel's tells who
 * you are in the privacy page's own words (privacyDoor).
 */
const DOOR_REELS = { 'site-privacy': 'site-privacy-door' };

/** The reels that say it is free and no more, each with the copy played in its place where there is a till, as tillWords says of the pages' own words. */
const TILL_REELS = { 'pixel-reel': 'pixel-reel-till', 'site-terms': 'site-terms-till' };

/** Where the file at `path` is really read from where there is a till: a reel's own copy for it, whichever page or poster names the reel. */
export const tillFile = (path) => path.replace(/^\/reels\/([a-z0-9-]+)\//, (all, name) => (Object.hasOwn(TILL_REELS, name) ? `/reels/${TILL_REELS[name]}/` : all));

/** The reel to play for `name` with the front door as it is (`door`, Door.page, or null): its copy for the door, or itself. */
export const doorReel = (name, door) => (door && Object.hasOwn(DOOR_REELS, name) ? DOOR_REELS[name] : name);

/**
 * What the other pages say of accounts and signing up, which the front door changes, as privacyDoor does the privacy
 * page's: off, exactly what they said before it; on, never that there are no accounts, as there are, and "no sign-up"
 * only where nobody is ever asked to sign in (`signUp`, Door.page), else that the start needs none (people hunt, 18 Dec
 * 2026: How it works, Add to your phone and the press kit said "No account" beside the Free account in the menu).
 * `door` is Door.page, or null.
 */
export function doorWords(door) {
  if (!door) {
    return {
      nosignup: 'No sign-up', noaccount: 'No account. No name. No email.',
      appsignup: 'No app shop, no sign-up, and it is still free.'
    };
  }
  const free = door.till?.from ? 'free to try' : 'free';   // where more is sold, as every other page says it (tillWords)
  return door.signUp
    ? {
        nosignup: NO_SIGN_UP_YET, noaccount: 'More need a free account: just an email.',
        appsignup: `No app shop, and it is still ${free}.`
      }
    : {
        nosignup: 'No sign-up', noaccount: 'An account only if you want one.',
        appsignup: `No app shop, no sign-up, and it is still ${free}.`
      };
}

/** What the foot of every page has as well where there is a till: the prices, for whoever asks what it costs, signed in or not (fresh eyes 5, 23 Dec 2026), and enough beside them to keep its rows whole. */
/* the address is under the longest name there, so that no column is wider for it: first in the row, it had that name on two lines at 1024 */
const footTill = (door, path) => (door?.till ? markHere(['mailto:hello@pixelreel.pro">hello@<wbr>pixelreel.pro', '/you">Your account', '/plans">Prices'].map((link) => `\n      <a href="${link}</a>`).join(''), path) : '');

/**
 * What the pages say it costs, which the till changes (till.mjs): off, that it is free, exactly as they said before there was
 * one; on, that it is free to try, and what more costs, from the cheapest plan on sale. With none on sale it is free again to
 * whoever does not pay, but the terms still say how paying goes, for whoever does. `till` is Door.page's, or null.
 */
export function tillWords(till) {
  if (!till?.from) {
    return {
      freepromise: 'Free', freefact: "It's free", freemore: 'No card needed.', freelead: 'It is free.',
      freepress: 'Nothing. It is free.', freeabout: 'Pixel Reel is free.', freehome: 'Free, and made for', freeterms: 'Pixel Reel is free, and offered as it is.', freefair: 'so it\n  works for everyone.', payterms: till ? payTerms(till) : '', whosells: whoSells(till), whoruns: whoRuns(till)
    };
  }
  const from = `from ${till.from.join(' or ')} a month`;
  return {
    freepromise: 'Free to try', freefact: 'Free to try', freemore: `You only pay if you want more new reels: ${from}.`,
    freelead: 'It is free to try.',
    freepress: `Nothing to try it. More new reels are ${from}.`, freeabout: 'Pixel Reel is free to try.', freehome: 'Free to try, and made for', freeterms: 'Pixel Reel is free to try, and offered as it is.',
    freefair: 'so it\n  works for everyone.', payterms: payTerms(till), whosells: whoSells(till), whoruns: whoRuns(till)
  };
}

/** The terms' last words, where there is a till that is told: whose name and address a buyer buys from (Till.page's `who`), which no other page, email or answer may say. */
const whoSells = (till) => (till?.who ? `### ${WHO_SAYS} {#who}\n\nYou buy Pixel Reel from [[${till.who}]].` : '');

/** The privacy page's way to who runs Pixel Reel, which is whoever sells it, where the terms say (whoSells). */
const whoRuns = (till) => (till?.who ? ` ([who that is](${WHO_AT}))` : '');

/** What stands over each rule of the terms, by its name there: its drawing (scripts/terms-art.mjs), and what that is for whoever hears the page. */
const RULE_ART = {
  'Use it for good.': ['good', "A wolf in a sheep's coat, grinning between two sheep"],
  'Your reels are yours.': ['yours', 'A hand holds the lead of a guilty dog, half a slipper in its mouth and a burst cushion behind it'],
  'Check what matters.': ['check', 'A baby looks at its birthday cake. The candles say 90'],
  'No promises.': ['promises', 'A snail with a parcel on its back'],
  'Fair use.': ['fair', 'A sign says 2 each. The shelf is empty, and one trolley is piled high with toilet rolls'],
  'If you pay.': ['pay', 'A finger on the red Stop button of a bus']
};
/** The terms as a page of a comic: each rule in a square of its own, its picture over its own words, not one of them changed; the last square is empty, for a question. A long rule (what is paid) stands in short pieces, each from its words in bold: all of eight readers called it a lump (25 Dec 2026). */
function termsComic(html) {
  const square = (_, name, words) => {
    const [art, is] = RULE_ART[name] ?? [];
    return `<li${art === 'pay' ? ' id="pay"' : ''}>${art ? `<img class="rule-art" src="/site/art/terms-${art}.png" width="107" height="61" alt="${escapeHtml(is)}">` : ''}<h2>${name}</h2>${words.split(/ (?=<strong>)/).map((part) => `<p>${part}</p>`).join('')}</li>`;
  };
  return html.replace(/<ul>(.*?)<\/ul>\s*<h2>Questions<\/h2>\s*(<p>.*?<\/p>)/s, (_, rules, write) => `<ol class="strip rules-strip">${rules.replace(/<li><strong>(.*?)<\/strong> (.*?)<\/li>/gs, square)}<li class="strip-yours rules-ask"><h2>Questions?</h2>${write}</li></ol>`);
}

/** The terms' own rule about paying, where there is a till: how it goes on, stops and is given back, who is paid, and whose name a plan's reels may end with. One rule, the sixth, as their reel counts them aloud (site-terms-till). */
const payTerms = (till) => `
- **If you pay.** **You pay by the month,** for a number of new reels each month, and it goes on until
  you stop it. **Stop any time,** in one press, on [your account](/you). You keep the month
  you paid for. Stop before the next payment, and nothing more is taken. Reels you do not make are not carried over. **We remind you**
  by email every ${REMIND.months} months, ${REMIND.last} to ${REMIND.first} days before a payment. **If you change your mind,** email
  [${till.seller.email}](mailto:${till.seller.email}) within 14 days of pressing Pay, and you get
  that money back, and your plan ends. It is the same each time you press Pay, for a bigger plan too. **If something is wrong,** write to
  [hello@pixelreel.pro](mailto:hello@pixelreel.pro). Nothing in these terms takes away rights you have by law. **You pay**
  [[${till.seller.name}]], through [Stripe](https://stripe.com).${till.own ? `
  **If your reels end with your own name,** only give a name and a logo that are yours to use.` : ''}`;

/**
 * The big words of the home page, which its box is made of (24 Dec 2026): `ask` is what stands in the line to write in, as
 * large, until something is, and `watch` is on its key. So a question typed there is the page's big words: "Why do cats
 * purr?" and, on the key, "Watch the answer". And, small under the first, what may go in it.
 */
const BIG_WORDS = { ask: 'Ask anything.', watch: 'Watch the answer' };
const BOX_HINT = 'Type it, paste a link, or attach a photo or file.';

/**
 * The box, as it stands before its script wakes it (site/js/notes.js): one box, as the chat boxes people know are. Its
 * name over it ("Make a reel" on the home page, "Ask more" beside a reel), then the box itself: what was given with it
 * (a link, a photo or a PDF, each one line with its X), the line to write in, which grows as it fills, and under them
 * its keys, a paperclip (a photo or a PDF) and a microphone where it can hear (site.css, as boot.js says), and the one
 * button, Make it. Enter makes the reel too; Shift and Enter is a new line. Every key is drawn ten pixels wide, half
 * the size of the page's pixel art, with strokes two of them wide (one --u). The three templates are pictures the
 * script puts in it: a PDF's, a link's, and the X.
 * On the home page who reads is beside its name (`voice`, voiceKeyHtml), in room that was empty: among the keys under the
 * line, on a phone, it sent Make it down to a row of its own. Beside a reel, the next is read by whoever read that one.
 * The same on every page that has it: `first` is the home page's, where there is no reel before this one and what is
 * written may be as long as a piece of writing. It is hidden until the script wakes it, except with `shown`, where the
 * service writes reels itself (`here`): there the script always wakes it, and sent showing it holds its room from the
 * start, so nothing under it (the page's foot, on a phone) jumps down when it does.
 * On the home page, while there is nothing of the visitor's own in it, it has things to try (TRY_ONE) with it: a
 * first-timer sees at once what can go in, and one press puts it in the box, ticked where it is, and plays its reel, which is
 * kept ready (one that is not waits for Make it: nothing a visitor picks makes a reel by itself, 26 Nov 2026). TRY_MORE wait under them, out of sight, for
 * someone who has made a reel of one already, or who presses the arrow round at the end of Try one's row: that shows the
 * next ones instead, and makes nothing (12 Dec 2026). What it shows is said, out of sight, to a screen reader.
 * Under its big words on a phone is one of the site's own questions, ready to press, in place of what may go in it (`idea`, today.mjs; 30 Dec 2026).
 * How much is drawn is chosen by nobody: Drawing (Low, Medium, High) under the box beside a reel had all five visitors of a
 * usability test stop on it, four asking whether the most cost money (12 Dec 2026), and with the bank and a blind test of
 * how to draw, every reel is drawn one way (16 Dec 2026; DRAW in service/drawer.mjs).
 * Straight under the box and what it says, the three promises (PROMISES), labels in
 * one line: the wary looked for them at the moment of making and found them three to six screens down the home page, or
 * not at all beside a reel they were sent (usability test, 12 Dec 2026: Sam, Jo, Maureen). Beside a reel only whoever
 * was sent it sees them (`mynotes-own`, as boot.js says). To whoever has reels here, that no sign-up is wanted to start is no news: the way to the day's
 * question (today.mjs) stands there for them, as seven of eight readers said they would never have scrolled as far as it (25 Dec 2026).
 */
export function notesHtml(first = false, { shown = false, again = ' hidden', voice = '', door = false, signUp = false, free = 'Free', cost = '', waiting = false, ask = '', asks = null, hint = null, guess = '', idea = '', rests = false } = {}) {
  // named by its title alone, which a mouse held over it shows too: with an aria-label of the same words as well, Chrome
  // gave the title as its description, and a screen reader could say it twice, "Speak, button, Speak" (round 139, Lee)
  const key = (name, id, label, more = '') => `<button class="mynotes-key mynotes-${name}" id="mynotes-${id}" title="${label}"${more}>${name === 'file' ? `${keyIcon(NOTE_KEYS.clip, 'by-mouse')}${keyIcon(NOTE_KEYS.camera, 'by-finger')}` : keyIcon(NOTE_KEYS[name])}</button>`;
  const name = `<h2 class="mynotes-title" id="mynotes-title">${first ? 'Make a reel' : asks ?? '<span class="mynotes-mine">Ask more about it</span><span class="mynotes-own">Make your own</span>'}</h2>`;
  const title = first && voice ? `<div class="mynotes-head">${name}${voice}</div>` : name;
  // who reads, in the keys' own row too: one of the two shows, by how the box is drawn (site.css)
  const inRow = first && voice ? voice.replace(' id="mynotes-voice"', '').replace('mynotes-voice', 'mynotes-voice in-row') : '';
  return `<aside class="mynotes" id="mynotes" aria-labelledby="mynotes-title"${first ? ' data-first' : ''}${shown ? '' : ' hidden'}>
  ${title}
  <form class="mynotes-add" id="mynotes-add" autocomplete="off">
    <ul class="mynotes-list" id="mynotes-list" aria-label="With it"></ul>
    <textarea class="mynotes-box" id="mynotes-box" rows="1" autocomplete="off" maxlength="${first || asks ? TEXT_MAX : NOTE_MAX}" enterkeyhint="send" aria-labelledby="${first ? 'mynotes-say' : 'mynotes-title'}" placeholder="${hint ?? (first || asks ? BOX_ASKS.first : BOX_ASKS.next)}"${first ? ` aria-describedby="mynotes-hint${voice && rests ? ' mynotes-away' : ''}"` : ''}></textarea>${first ? `
    <p class="mynotes-hint${idea ? ' has-idea' : ''}" id="mynotes-big"><span class="mynotes-big" id="mynotes-say" aria-hidden="true">${BIG_WORDS.ask}</span><span id="mynotes-hint">${BOX_HINT}</span>${idea}</p>` : ''}
    <div class="mynotes-keys">
      ${key('file', 'file', 'Add a photo or a document', ' type="button"')}
      ${key('mic', 'mic', 'Speak', ' type="button" aria-pressed="false"')}${inRow ? `
      ${inRow}` : ''}${first && signUp ? `
      <span class="mynotes-start promise-start">${signUpWhole(cost ? NO_CARD_YET : NO_SIGN_UP_YET)}</span>` : ''}${door ? `
      <a class="left-tag for-in" data-reels-left></a>` : ''}${first && voice && rests ? `
      <p class="mynotes-away" id="mynotes-away" hidden></p>` : ''}
      <button class="btn btn-gold mynotes-make" id="mynotes-make" type="submit" disabled>${!first ? 'Make it' : door ? `<span class="for-out">${BIG_WORDS.watch}</span><span class="for-in" hidden data-styled>Make it</span>` : BIG_WORDS.watch}</button>
    </div>
    <input id="mynotes-files" type="file" accept="application/pdf,image/*,${DOCX_TYPE},.docx" multiple hidden>
  </form>
  <div class="urgent" id="mynotes-urgent" role="alert" hidden></div>${door ? `
  <div class="mynotes-check" id="mynotes-check" hidden></div>` : ''}${first ? `
  <label class="mynotes-more" id="mynotes-more" hidden><input type="checkbox" id="mynotes-more-on"><span class="mynotes-more-box" aria-hidden="true"></span><span>${MORE_SAYS}</span></label>` : ''}
  <p class="mynotes-says" id="mynotes-says" role="status"></p>${first ? '\n  <p class="mynotes-says" id="mynotes-due" role="status"></p>' : ask}${first ? `
  <p class="mynotes-get" data-quiet>Pixel Reel turns anything wordy into <mark>a short cartoon</mark>, read to you in a warm voice.</p>` : ''}
  <ul class="promises${first ? '' : ' mynotes-own'}" aria-label="Good to know"${first ? ' data-quiet' : ''}>
    ${PROMISES.filter(([icon]) => !cost || icon !== 'bin').map(([icon, words]) => `<li${icon === 'person' && signUp ? ' class="promise-start"' : icon === 'person' && first ? ' class="promise-new"' : ''}>${spriteSvg(ICONS[icon === 'money' && cost ? 'gift' : icon], { scale: 2 })}<span>${icon === 'person' && signUp ? (cost ? NO_CARD_YET : NO_SIGN_UP_YET) : icon === 'money' ? cost || free : words}</span></li>`).join('\n    ')}${first && shown ? `
    <li class="promise-today">${spriteSvg(ICONS.calendar, { scale: 2 })}<a href="#examples">Today's question</a></li>` : ''}
  </ul>${first ? '' : `
  <div class="mynotes-again" id="watch-again"${again}>
    <button class="btn btn-teal" type="button" data-remake="simpler">Make a simpler one</button>
    <button class="btn btn-teal" type="button" data-remake="shorter">Make a shorter one</button>
    <p class="mynotes-again-says" id="watch-again-says" role="status"></p>
  </div>`}${first ? `
  <div class="mynotes-try" id="mynotes-try">
    <div class="mynotes-try-head" data-quiet>
      <p class="mynotes-try-title" id="mynotes-try-title">Try one</p>
      <button class="mynotes-key mynotes-turn" id="mynotes-turn" type="button" title="Show others">${keyIcon(NOTE_KEYS.turn)}</button>
      <button class="mynotes-comfort" type="button" data-open="comfort" aria-haspopup="dialog"><span class="aa" aria-hidden="true" translate="no">Aa</span><span>Easier reading</span></button>
    </div>
${guess && `    ${guess}
`}    <ul class="mynotes-try-list" aria-labelledby="mynotes-try-title">
      ${TRY_ROWS.map(tryRow).join('\n      ')}
    </ul>
    <p class="sr-only" id="mynotes-try-says" role="status"></p>
  </div>` : ''}
  <template id="mynotes-paper">${spriteSvg(ICONS.document, { scale: 2 })}</template>
  <template id="mynotes-link">${spriteSvg(ICONS.world, { scale: 2 })}</template>
  <template id="mynotes-cross">${keyIcon(NOTE_KEYS.x)}</template>${waiting && !first ? waitSideHtml() : ''}
</aside>`;
}

/**
 * What the panel beside a reel shows whoever asked for it while there is nothing to play yet: their question (waitSide in
 * notes.js) and what the reel will do for them, or in its place, over a question that is a moment to play, everyday people to find
 * themselves among, who are then the You of it (which.js). It held only the box that asks more about it, before there was anything to
 * ask about, and the rest of it was empty (23 Dec 2026).
 */
const WAIT_SIDE = [['star', 'It plays here when it is ready'], ['letter', 'Then send it to anybody'], ['book', 'It stays in Your reels']];
const waitSideHtml = () => `
  <div class="mynotes-wait mynotes-mine" id="mynotes-wait">
    <h2 class="mynotes-title" id="mynotes-wait-title">On its way</h2>
    <p class="mynotes-wait-asked" hidden></p>
    <ul class="mynotes-wait-says" role="list">
      ${WAIT_SIDE.map(([icon, words]) => `<li>${spriteSvg(ICONS[icon], { scale: 2 })}<span>${words}</span></li>`).join('\n      ')}
    </ul>
    <link rel="stylesheet" href="/site/css/which.css">
    <div class="which"></div>
  </div>`;

/** The picture for {{icon:name:scale}} (an everyday icon) or {{sprite:name:scale}} (one of the site's own); `named` where it stands for a word ("Press {{sprite:dots:1:the three dots}}"), for whoever hears the page. */
function art(kind, name, scale, values = {}, named = '') {
  // {{player:empty}} is for the script to fill in; {{player:named}} too, but it says the page's reel's name (`reeltitle`, already made safe) from the start, so the title is the same before and after
  // a made reel's page drawn while the reel is made keeps room in its words for all the wait may say (`reelwho` reads it:
  // a narrator chosen by name, or nobody, for the usual voice)
  const waiting = name === 'named' && ['queued', 'writing', 'recording'].includes(values.reelstate) ? { state: values.reelstate, who: values.reelwho || null } : null;
  // and it is drawn with its buttons off unless the page says its reel is made: one being made, or that could not be.
  // One made already keeps room, out of sight, for words as long as a scene's longest, as the player keeps it (`held`):
  // the page holds none of its words, and drawn with only its first line it grew a line as its script put them in,
  // moving its buttons and all under them 31 pixels down (round 108, 1280 x 800)
  const made = name === 'named' && values.reelstate === 'ready';
  if (kind === 'said') return saidHtml(name);
  if (kind === 'player') return name === 'empty' || name === 'named' ? playerHtml(null, { titleHtml: name === 'named' ? values.reeltitle ?? null : null, waiting, off: name === 'named' && !made, held: made ? [values.reellongest?.says || ROOM] : [], long: made ? values.reellong : null, longest: made ? values.reellongest : null }) : playerHtml(name);
  // in the last square of a comic: under one of the site's reels the whole square, and on an answer's page what stands in it, which its paper shares. With no scripts the box cannot ask, so what this is stands there instead (answer.css)
  if (kind === 'mynotes' && name === 'yours') return values.here === 'on' ? `<li class="strip-yours strip-box" lang="en">${art(kind, 'square', scale, values)}</li>` : '';
  if (kind === 'mynotes' && name === 'square') return values.here === 'on' ? `${art(kind, 'next', scale, { ...values, asks: values.yoursasks ?? YOURS_ASKS })}<a class="strip-still" href="/how"><span>${values.yoursasks ?? YOURS_ASKS}</span><strong class="btn btn-gold">See what it is</strong></a>` : yoursLink('/#make', values.yoursasks);
  if (kind === 'mynotes') return notesHtml(name === 'first', { guess: values.guess, idea: values.idea, asks: values.asks, hint: values.boxhint, shown: values.here === 'on', again: values.againshown, voice: values.voicekey, rests: values.voicerests === true, door: Boolean(values.door), signUp: values.doorsignup === 'on', free: values.freepromise, cost: name === 'first' ? values.doorcost : '', ask: values.doorask, waiting: ['queued', 'writing', 'recording'].includes(values.reelstate) });
  if (kind === 'banked') return spriteSvg(banked(name).rows, { colours: banked(name).colours, scale: Number(scale) || 4 });
  const sprite = kind === 'icon' ? ICONS[name] && { rows: ICONS[name] } : SPRITES[name];
  if (!sprite) throw new Error(`the site has no ${kind} called "${name}"`);
  return spriteSvg(sprite.rows, { colours: sprite.colours, scale: Number(scale) || 4, named });
}

/**
 * Puts `values` where `text` says {{name}}, pixel art where it says {{icon:name:scale}} or
 * {{sprite:name:scale}} (or {{sprite:name:scale:what it is}}), a player where it says {{player:reel-name}}, and the box where it
 * says {{mynotes:next}} ({{mynotes:first}} on the home page, {{mynotes:yours}} and {{mynotes:square}} in the last square of a comic). A name with no value is left as it
 * is, to be noticed.
 */
const fill = (text, values) => text.replace(/\{\{([a-z]+)(?::([A-Za-z0-9-]+))?(?::(\d+)(?::([A-Za-z .]+))?)?\}\}/g, (all, key, name, scale, named) =>
  (name ? art(key, name, scale, values, named) : key in values ? values[key] : all));

/**
 * What is shown under a made reel's player from the first (site/pages/reel.html), as its script would show it once it heard
 * how the reel stands, which the service knows already: Send it once it is written; once it is made, Save, to keep it on
 * this device, with room for the longest it says (KEPT_HERE_SAYS in kept.js), and who it is kept for; and in the box
 * beside it, where reels are made here, Make a simpler one and Make a shorter one, for whoever made it, which only their
 * device knows (boot.js says so, for site.css). Where reels are made here, Want one of your own? is not under it: whoever was
 * sent it has the box beside it, to make one of their own (`ownshown`). As a made reel's page opened, they came in four goes over half a second, Keep last, between
 * two that were there, and the section under them moved down 169 pixels (round 108). On the page of a reel still being
 * made, Send it is there out of sight, keeping its room, until the reel can be played (watch.js): while its voice was
 * added it was the big gold under the reel on a phone, the one thing on the screen asking for a press while there was
 * nothing to do but wait (flow round 1216d, Tia). Those that come once it is made are there from the first too, out of
 * sight, keeping their room (`data-coming`,
 * site.css): they came
 * as Peter's last line was recorded, while the reel could already be played, and the section under them moved down 169
 * pixels again (round 126, Priya).
 */
function reelFoot({ reelstate = '', here = 'off', reelchecked = '', reelhelp = '', reelofficial = '', ownpaper = false }) {
  const made = reelstate === 'ready', making = ['queued', 'writing', 'recording'].includes(reelstate);
  const shown = (on, coming = false) => (on ? '' : coming && making ? ' data-coming' : ' hidden');
  return {
    // over a reel of a bill, "Send it" by "Pay £84.10" read as sending the money, or the letter, to somebody: eight made-up readers of eight (25 Dec 2026)
    sendsays: ownpaper ? 'Send this reel' : 'Send it',
    sendshown: shown(!making && reelstate !== 'failed'), keeproom: 'Saved. It plays here with no internet.',
    keepshown: shown(made, true), ownshown: here === 'on' ? ' hidden' : '', yours: here === 'on' ? YOURS : '',
    againshown: shown(made && here === 'on', here === 'on'), checkedshown: shown(Boolean(reelchecked)), officialshown: shown(Boolean(reelofficial)), helpshown: shown(Boolean(reelhelp)), whatshown: shown(!reelhelp), keptshown: shown(made, true)
  };
}

/**
 * What a reel that looked something up on the web says under its player (`checked`, from its status: site/js/checked.js),
 * as HTML: the day it was checked, and the pages it took its facts from, each a link to its page. Empty for any other reel.
 */
export function checkedHtml(checked) {
  const sure = checkedOf(checked);
  if (!sure) return '';
  const { day, from, sources, end } = checkedParts(sure);
  const links = sources.map((source) => `${escapeHtml(source.join)}<a href="${escapeHtml(source.url)}" rel="nofollow noopener noreferrer">${escapeHtml(source.site)}</a>`).join('');
  return `<span class="whole">${escapeHtml(day)}</span>${sources.length ? ` ${escapeHtml(from)} ${links}${end}` : ''}`;
}

const officialLink = (page) => `${OFFICIAL_SAYS} <a href="${escapeHtml(page.url)}" rel="noopener noreferrer">${escapeHtml(officialName(page))}</a>.`;

/**
 * What the page of a reel about somebody's health, money, rights or safety says over its player (`help`, helpOf in official.mjs), as HTML,
 * until its facts are checked: who to ring, each number a link that rings it, or where there is nobody to ring the official
 * page; and that nobody has checked it yet. Empty for any other reel.
 */
export function helpHtml(help) {
  const part = ({ text, ring, why, page }) => (ring ? `<span class="ring-key"><a href="${ringHref(ring)}">${escapeHtml(ring)}</a>${why ? ` ${escapeHtml(why)}` : ''}</span>` : page ? `<span>${officialLink(page)}</span>` : `<span>${escapeHtml(text)}</span>`);
  return helpLines(help).map(({ name, parts }) => `<p class="${name}">${parts.map(part).join(' ')}</p>`).join('');
}

/** The official page a reel about somebody's health, money or rights has under its player, whether or not it was checked, as HTML. Empty for any other reel. */
export const officialHtml = (help) => (help?.page ? officialLink(help.page) : '');

const dropComments = (html) => html.replace(/<!--[\s\S]*?-->\n?/g, '');

/** The lists siteModules has read, by the script each begins from, and the version of the code they are of. */
let modulesOf = { version: null, lists: null };

/**
 * Every script the site's pages load, as addresses: site/js/main.js and all it imports, and
 * all they import. A page names them all (scriptsAhead), so a browser does not have to
 * fetch one to learn about the next. Read once, until a script changes (codeVersion): a made reel's page is put together for
 * everybody who opens it, and reading 97 files again for each was two thirds of that work, on the one thread all share (24 Dec 2026).
 */
export function siteModules(entry = '/site/js/main.js') {
  const version = codeVersion();
  if (modulesOf.version !== version) modulesOf = { version, lists: new Map() };
  if (!modulesOf.lists.has(entry)) modulesOf.lists.set(entry, modulesFrom(entry));
  return modulesOf.lists.get(entry);
}

function modulesFrom(entry) {
  const found = new Set();
  const visit = (path) => {
    if (found.has(path)) return;
    found.add(path);
    const code = readFileSync(new URL(`..${path}`, import.meta.url), 'utf8');
    for (const [, from] of code.matchAll(/^import [^'\n]*'(\.[^']+)';$/gm)) visit(new URL(from, `http://site${path}`).pathname);
  };
  visit(entry);
  return [...found].sort();
}

/**
 * The lines that name every script the page's own (`entries`) load, for boot.js to have asked for all at once, as soon as the styles are in.
 * `ahead` is a word no browser knows, so none asks sooner: asked for beside the styles, 90 scripts shared the line with them, and on a slow
 * phone the 27 kilobytes that draw the page took 3.5 of its 4 seconds to come (24 Dec 2026). They stay in the page for the keeper of pages
 * to read (keepNamed in site/js/sw.js), and a browser that runs none of this still finds each script by the one that imports it.
 */
const scriptsAhead = (...entries) => [...new Set(entries.filter(Boolean).flatMap((entry) => siteModules(entry)))].map((module) => `<link rel="ahead" href="${module}">`).join('\n');

/**
 * What a phone needs to know to keep Pixel Reel on its home screen as an app: its name and
 * icons, that it opens on a screen of its own, the things to offer when its icon is pressed
 * and held, and that things can be shared to it from the phone's Share menu, which sends
 * them to /share (site/js/sw.js takes them there). A "maskable" icon keeps Reelie well
 * inside the middle, as a phone may cut its icons into a circle. With `files`, a PDF, a
 * picture or some writing can be shared to it as well as a link or words: only where the
 * service can make a reel of one itself (Make it right here), or the phone would offer
 * Pixel Reel for things it cannot take.
 */
export function appManifest({ files = false } = {}) {
  const night = '#0b1220';
  const icon = (size, purpose) => ({ src: `/site/art/icon-${purpose === 'maskable' ? 'maskable-' : ''}${size}.png`, sizes: `${size}x${size}`, type: 'image/png', purpose });
  return {
    name: 'Pixel Reel',
    short_name: 'Pixel Reel',
    description: 'Short cartoons with a warm voice, each explaining one thing. Ask anything. Watch the answer.',
    id: '/',
    start_url: '/',
    scope: '/',
    lang: 'en-GB',
    dir: 'ltr',
    display: 'standalone',
    background_color: night,
    theme_color: night,
    categories: ['education', 'productivity'],
    icons: [icon(192, 'any'), icon(512, 'any'), icon(192, 'maskable'), icon(512, 'maskable')],
    shortcuts: [
      { name: 'Make a pixel reel', short_name: 'Make a reel', url: '/#make' },
      { name: 'Watch an example', short_name: 'Examples', url: '/examples' },
      { name: 'Add Pixel Reel to Claude', short_name: 'Add to Claude', url: '/claude' }
    ],
    share_target: {
      action: '/share',
      method: 'POST',
      enctype: 'multipart/form-data',
      params: {
        title: 'title', text: 'text', url: 'url',
        ...(files ? { files: [{ name: 'file', accept: ['application/pdf', 'image/*', 'text/plain', DOCX_TYPE, '.pdf', '.txt', '.md', '.docx'] }] } : {})
      }
    }
  };
}

/** The link that opens Claude's own "add a connector" box with Pixel Reel's name and address filled in. */
export const addToClaudeLink = (baseUrl) =>
  `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${encodeURIComponent('Pixel Reel')}&connectorUrl=${encodeURIComponent(`${baseUrl}/mcp`)}`;

/** A file of the site's own reel `name`: of the copy that is played in its place where there is a till (tillFile). */
const siteReel = (name, { file = 'reel.json', till = false } = {}) => { const path = `/reels/${name}/${file}`; return JSON.parse(readFileSync(new URL(`..${till ? tillFile(path) : path}`, import.meta.url), 'utf8')); };
const reelTitle = (name) => siteReel(name).title;

/** An everyday icon as the first screen for somebody signed in has it (front.mjs). */
const picture = (name) => spriteSvg(ICONS[name], { scale: 2 });

/** The big words at the top of the home page, but for somebody signed in (frontTitleHtml, front.mjs). Where its box is there they are the box itself: BIG_WORDS. */
const HERO_TITLE = `${BIG_WORDS.ask} <span>${BIG_WORDS.watch}.</span>`;

/** The examples somebody who has made all their new reels is offered on the home page, to watch until more come (frontSideHtml). */
const WATCH_WHILE = ['pension-letter', 'volcano', 'gas-meter', 'blue-sky'];

/** The example the home page has someone new watch first, over the rest ({{player:pension-letter}} in home.html). */
export const FIRST_EXAMPLE = 'pension-letter';
/** And the one that has its place among the rest for them, so that no row of posters is left with a hole at its end: of the hard questions, the one most would press (24 Dec 2026). */
export const SPARE_EXAMPLE = 'how-chatgpt-talks';

/**
 * Reels as posters, each named by its reel. On the home page they are the examples, and a
 * poster plays its reel over the page; the one someone new is to watch first is marked, and is
 * not among the rest for them, nor the one in its place for anybody else (site.css). With `links` each is a link to its reel's own page,
 * six of them, whole rows of three on a computer and of two on a phone (of eight, the last row had a hole in it): the reel that explains
 * Pixel Reel, and then those that come after `except` (the page they are on), round and round, so that every reel is on the pages of some
 * others however many there are.
 */
/**
 * What there is to watch under the front page's first film, for {{more}}: a cut of the examples' wall (cutHtml), each question of which plays as it is pressed;
 * or, where no reels are made here (`here` off), the posters of the site's own reels. To someone coming back they are something new; to someone new, more after
 * the first (site.css).
 */
const moreHtml = ({ here, lasts, today, besides }) => (here === 'on' ? cutHtml({ lasts, today, besides }) : `<section class="section night cinema" id="examples" aria-labelledby="examples-title">
  <canvas class="scene" data-scene="cinema" aria-hidden="true"></canvas>
  <div class="wrap">
    <div class="head" data-quiet>
      <h2 id="examples-title"><span class="examples-more">More to watch</span><span class="examples-new">Something new to watch</span></h2>
    </div>
    <ul class="posters">
${postersHtml()}
    </ul>
    <p class="home-all" data-quiet><a href="/how">How it works and questions<span aria-hidden="true">&gt;</span></a></p>
  </div>
</section>`);

export function postersHtml({ links = false, except = null } = {}) {
  const ring = [...EXAMPLES, ...HARD], at = ring.findIndex(({ name }) => name === except);
  const others = [EXPLAINER, ...ring.slice(at + 1), ...ring.slice(0, Math.max(at, 0))].filter(({ name }) => name !== except);
  const only = links ? {} : { [FIRST_EXAMPLE]: ' class="poster-first"', [SPARE_EXAMPLE]: ' class="poster-spare"' };
  return (links ? others.slice(0, 6) : [...EXAMPLES, HARD.find(({ name }) => name === SPARE_EXAMPLE)]).map(({ name, scene, kind }) => {
    const called = ` aria-label="${escapeHtml(posterName(reelTitle(name), kind, 'About a minute'))}"`;   // shots.js says how long once it knows
    return `      <li${only[name] ?? ''}>
        ${links ? `<a class="poster" href="/watch/${name}"${called}>` : `<button class="poster" type="button" data-reel="${name}" data-kicker="Now showing"${called}>`}
          <canvas class="shot" data-reel="${name}" data-scene="${scene}" data-hover width="960" height="540" aria-hidden="true"></canvas>
          <span class="poster-title">${escapeHtml(reelTitle(name))}</span>
          <span class="poster-meta"><span class="poster-kind">${kind}</span> <span class="poster-length" data-length="${name}">About a minute</span></span>
        ${links ? '</a>' : '</button>'}
      </li>`;
  }).join('\n');
}

/**
 * The QR code a page shows where it says {{name}}: made only for a page that asks for it,
 * and nothing at all for an address too long to make one of (site/js/qr.js says how long),
 * where the page goes without (site.css hides the words that went with it).
 */
function scanCode(body, name, address, label) {
  if (!body.includes(`{{${name}}}`)) return '';
  try {
    return qrSvg(address, { label });
  } catch (err) {
    if (err instanceof RangeError) return '';
    throw err;
  }
}

/** What has been handed in to lost property (lost.mjs), for the page of an address with nothing at it. */
function lostValues(body) {
  if (!body.includes('{{lostthings}}')) return {};
  const { asks, label, things, shelves } = lostHtml(spriteSvg, escapeHtml, SPRITES.reelie);
  return { lostasks: asks, lostlabel: label, lostthings: things, lostshelves: shelves };
}

/** The privacy page's line on the search company a question about now may go to, where it does (ENGINE in lookup.mjs). Its terms: never used to train a generative model; how long it keeps a search it does not say. */
const LOOKS_SAID = `- **[Perplexity](https://www.perplexity.ai/hub/legal/perplexity-api-terms-of-service)**, a search company, may be sent a
  few words to search for, if you ask about today or lately, such as a score or the news. It may keep them for a time. Its terms say it never trains generative AI on them.
`;

/**
 * The privacy page's line on the companies a visitor's words go to where `other`, the model of another writer besides
 * Claude, writes reels here (null for none), ending in a new line (PLAINLY in openrouter.mjs: whose computers run it, what
 * they may keep). `looks` says whether a question about now is looked up for it (lookup.mjs), with whose search. It names
 * the companies, whose terms a visitor may want to read, and never the model; the other pages
 * say only that an AI writes a reel made here, which is true whoever writes it.
 */
export function writersSaid(other = null, { looks = false } = {}) {
  if (!other) return '';
  const said = PLAINLY[other] ?? { runs: 'the computers of other companies', keeps: null };
  return `- **[OpenRouter](https://openrouter.ai/privacy)** passes your words, a page you
  link to, a photo or a file to another AI for some reels, on ${said.runs}. They are never used to train an AI, and they are not kept${said.keeps ? `, except that ${said.keeps}` : ''}.
${looks ? LOOKS_SAID : ''}`;
}

/** The privacy page's line on who reads the reels aloud, ending in a new line: Speechify where its voices are offered (`narrators`), and nobody outside otherwise. */
export const voiceSaid = (narrators = []) => (narrators.some((narrator) => NARRATORS[narrator]?.from === 'speechify')
  ? `- **[Speechify](https://speechify.com/privacy/)**, a voice company, is sent the words a reel says, to read them aloud.
`
  : '');

/**
 * The bank's pictures a page itself shows (`{{banked:<name>:<how big>}}`), and the group each is in: only that group's file is read, and once,
 * as reading the whole bank holds every visitor up for a second or two.
 */
const BANKED = {
  photo: 'school-art', clipboard: 'money-work', 'chess-knight': 'sport-play', 'wheelie-bin': 'home', 'cassette-tape': 'music-stage', 'film-reel': 'music-stage', 'sticky-note': 'money-work', rainbow: 'weather-earth', letterbox: 'home',
  // the apps on the drawn phone (service/pocket.mjs)
  'storm-cloud': 'weather-earth', 'bank-book': 'money-work', dumbbell: 'sport-play', 'alarm-clock': 'home', salad: 'food-made', shoe: 'clothes', croissant: 'food-made', torch: 'travel-outdoors', 'film-camera': 'music-stage', compass: 'science',
  // what goes and what stays as an account is deleted (service/leave.mjs)
  list: 'school-art', abacus: 'school-art', 'bin-lorry': 'vehicles'
};
const bankedRead = new Map();
const banked = (name) => {
  if (!bankedRead.has(name)) {
    const line = readFileSync(join(BANK_DIR, 'pictures', `${BANKED[name]}.jsonl`), 'utf8').split('\n').find((one) => one.includes(`"name":"${name}"`));
    bankedRead.set(name, JSON.parse(line));
  }
  return bankedRead.get(name);
};

/**
 * What the privacy page's shredder and shelf say (site/pages/privacy.html) that is not the same on every service: whose AI reads a letter (`other`,
 * as writersSaid has it), and the email address an account is kept with (`door`, Door.page or null).
 */
export const shredSays = ({ door = null, other = null } = {}) => ({
  airuns: `Anthropic${other ? ` or ${PLAINLY[other]?.whose ?? 'another company'}` : ''} runs the AI that reads it. <strong>Its copy goes within 30 days</strong>, unless its safety checks flag it or the law says to keep it.`,
  keepsemail: door ? `\n      <li><span class="keeps-pic">${spriteSvg(banked('letterbox').rows, { colours: banked('letterbox').colours, scale: 4 })}</span><h3>Your email address</h3><p>Only if you make an account, with your list of reels. <strong>Close it, and they go at once. Our spare copies go within 14 days.</strong> A few numbers stay.</p></li>` : ''
});

/**
 * What the rooms of How it works say (site/pages/how.html) that is not the same on every service: whether it makes reels itself (`here`), the
 * front door and its till (`door`, Door.page or null) and who reads (`narrators`, `usual`). An answer of a few words is said big in its room and on the board over them all, so it is never a sentence.
 */
export function houseSays({ here = false, door = null, narrators = [], usual = 'peter', rests = false, tongues = [] } = {}) {
  const { free, till } = door ?? {}, said = doorWords(door), costs = tillWords(till ?? null), voices = narratorsHtml(narrators, usual, rests), asked = till?.from && door.signUp;
  return {
    // the number that are free, wherever there is one and more can be paid for, as "Free to try" left people asking how many
    costs: asked && offerSays(free) ? `${free.most} free every ${free.period}.` : `${costs.freefact}.`,
    // and that they want an account, but not to start: with the number alone, whoever had made one was surprised to be asked (25 Dec 2026)
    costsmore: asked
      ? `${offerSays(free) ? `That is with a free account. ${NO_SIGN_UP_YET}.` : ''}${moreCosts(till)}`
      : `${costs.freemore} ${said.noaccount}`,
    checks: here ? 'An AI writes it.' : 'Claude, an AI, writes it.',
    // what the wait itself says (reels.js), as new reels on the live site played 10 to 14 seconds after the press (23 Dec 2026)
    waits: here ? 'About half a minute.' : 'A minute or two.',
    reader: voices && !rests ? 'You choose.' : 'Peter.', whoreads: voices && rests ? RESTS : whoReads(narrators, usual),
    // the box has nothing to choose a language with, and nothing on the site said it could be typed (wishes.mjs)
    intongues: here && tongues.length ? ` Want it all in ${languageName(tongues[0])}? Type "in ${languageName(tongues[0])} please" after your question.${tongues.length > 1 ? ` ${allOf(tongues.slice(1).map(languageName))} ${tongues.length > 2 ? 'work' : 'works'} too. Peter reads them all.` : ' Peter reads it.'}` : '',
    // whoever will read theirs says hello, and voice.js keeps the key to whoever they choose: it said "Hear the first line", and that was always Peter's (25 Dec 2026)
    hearone: voices ? ((first) => `<button class="btn btn-teal" type="button" data-hear="${NARRATORS[first].hello}" data-hear-mine><span>Hear <span data-reader>${named(first)}</span></span></button>`)(rests ? 'peter' : readers(narrators, usual)[0]) : '<button class="btn btn-teal" type="button" data-hear="pension-letter">Hear the first line</button>',
    readers: voices ? `\n    <details class="floor-voices">\n      <summary>Choose who reads yours</summary>\n${voices}\n    </details>` : '',
    sees: here ? 'The AI that reads it.' : 'Claude does.',
    // a letter's pasted words are kept beside its reel (cutNote, reels.mjs), so "never" is a photo's and a file's alone
    nophotos: here ? ' We never keep a photo or a PDF. If you paste the words, we keep the start of them until you delete the cartoon.' : '',
    pen: here ? ' On a photo, a black pen helps you.' : '',
    sharing: here ? ' Ask "Why is the sky blue?", and others may get the same cartoon. Never one made from your letter.' : '',
    deletereel: here ? 'Delete it any time, on the device you made it on.' : 'Ask Claude to delete it any time, in the chat where it was made.'
  };
}

/**
 * What <html> says of a reel's name (`title`, as HTML) that takes two lines on a small laptop even in the smaller letters names
 * have there (--less in site.css), some 45 to a line: its page is laid out for two before anything is drawn (boot.js).
 */
export const namedLong = (title = '') => (String(title).replace(/&#?\w+;/g, "'").length > 44 ? ' data-named="long"' : '');

/**
 * One of the site's pages, for a service at `baseUrl`. `listed` says whether search engines
 * may list it: until Pixel Reel is open to everyone, every page asks them not to. `values`
 * fills names of the page's own (already safe to put in HTML), such as `here` ("on" when the
 * service can write a reel for a visitor itself) and `languages` (the choices of language it
 * can write one in, as HTML); `tongues` is their names in English, for How it works to say; `title`, `description`, `path`, `image` (a
 * whole address), `imagealt` and `fetch` (files to ask for early) replace the page's own,
 * for a page that stands for many, such as a reel's. `shared` is what a link to it is called in a message, where that is not its `title`. `video` ({ url, width, height }) names
 * a made reel's MP4 for a link's preview, where a message app plays one (ogVideo). `told` is what a search engine is told of it in its own form (found.mjs).
 */
export function sitePage(name, baseUrl, { listed = false, values = {}, title = null, shared = null, description = null, path = null, image = null, imagealt = null, link = null, video = null, end = null, fetch = null, narrators = [], usual = 'peter', rests = false, tongues = [], counting = null, other = null, looks = false, theirs = false, door = null, told = name === 'home' ? siteFacts(baseUrl) : null } = {}) {
  // the front door (door.mjs) where it is on: its robot check's key on <html>, the account panel and the bar's way to it;
  // off, none of it is there, and every page is as it was to the letter
  const doorOn = door && values.here === 'on' ? door : null;
  const quiet = quietOf(counting, doorOn);
  const pages = pagesAt(doorOn);
  path ??= name === 'owner' ? '/owner' : Object.keys(pages).find((p) => pages[p] === name) ?? '/';   // the owner's page is in no list of them (owner.mjs)
  // the privacy page is a shredder with all its words under it (privacy.html), and only those words (privacy.md) where no letter is ever sent here
  const markdown = !existsSync(siteFile(`pages/${name}.html`)) || (name === 'privacy' && values.here !== 'on');
  const { facts, body } = pageFacts(readFileSync(siteFile(`pages/${name}.${markdown ? 'md' : 'html'}`), 'utf8'));
  // the connector's address is long and has no spaces: <wbr> lets a narrow screen break it before "/mcp", not mid-word
  const doorValues = doorOn
    ? { door: ` data-door="${escapeHtml(door.sitekey)}"`, doorsignup: door.signUp ? 'on' : 'off', doorpanel: `${accountPanelHtml(door)}\n`, doorbar: personHtml(path), herotitle: frontTitleHtml(HERO_TITLE, { till: Boolean(door.till) }), heropaid: door.till ? `\n    ${justPaidHtml()}` : '', herosignedin: `\n    ${frontSideHtml(WATCH_WHILE.map((name) => ({ ...EXAMPLES.find((reel) => reel.name === name), title: escapeHtml(reelTitle(name)) })), { till: Boolean(door.till), picture })}`, justjoined: `\n    ${justJoinedHtml({ picture })}`, doorask: door.signUp ? askHtml(door) : '', doorcost: costSays(door), doorreels: REELS_WITH_ACCOUNT, doorstayed: REELS_STAYED, ...(name === 'you' ? { youcards: youHtml(door, { reelie: spriteSvg(SPRITES.reelie.rows, { colours: SPRITES.reelie.colours, scale: 1 }) }) } : {}), ...(name === 'plans' ? { plans: plansHtml(door, { escape: escapeHtml }) } : {}) }
    : { door: '', doorsignup: 'off', doorpanel: '', doorbar: '', herotitle: HERO_TITLE, heropaid: '', herosignedin: '', justjoined: '', doorask: '', doorcost: '', doorreels: '', doorstayed: '' };
  const links = { ...doorValues, ...(name === 'app' ? { homescreen: homeScreen(spriteSvg, banked), homefirst: APPS[FIRST][1], homesends: APPS[FIRST][2] } : {}), more: name === 'home' ? moreHtml(values) : '', onwall: onWall(), today: '', letters: name === 'examples' ? lettersHtml() : '', wall: name === 'examples' ? wallHtml({ lasts: values.lasts, besides: values.besides, free: doorOn?.signUp ? `<span class="asked-free promise-start">${NO_SIGN_UP_YET}</span>` : '<span class="asked-free">No sign-up</span>' }) : '', examples: '/#examples', url: escapeHtml(baseUrl), mcp: `${escapeHtml(baseUrl)}<wbr>/mcp`, add: escapeHtml(addToClaudeLink(baseUrl)), here: 'off', mic: 'off', languages: '', reellang: '', reelstate: '', reelplayful: '', reelchecked: '', reelhelp: '', reelofficial: '', reelby: reelBy(end, values.reelid), posters: postersHtml(), firstfilm: name === 'home' ? firstFilmHtml() : '', ownletter: ownLetterHtml, voicekey: voiceKeyHtml(narrators, usual, rests), voicerests: rests, voicepanel: values.here === 'on' ? voicePanelHtml(narrators, usual, rests) : '', who: whoChoices(narrators), pressframe: escapeHtml(embedCode(baseUrl, 'pixel-reel', 'What is Pixel Reel?', '/watch/pixel-reel')), scan: scanCode(body, 'scan', `${baseUrl}/app`, 'A QR code. It opens Pixel Reel on a phone.'), scanthis: scanCode(body, 'scanthis', `${baseUrl}${path}`, 'A QR code. It opens this page on a phone.'), daft: body.includes('{{daft}}') ? daftHtml(values.cartoon ?? undefined) : '', ...lostValues(body), ...quiet, ...values };
  // "Want one of your own?" (under a reel, and in the theatre) leads to the form where the service makes reels itself,
  // which needs no Claude and no account. Where it does not, it leads to adding Pixel Reel to Claude, the only way to make one.
  // (ownnow is its words under Play again as the theatre's reel ends: 11 Dec 2026)
  Object.assign(links, links.here === 'on' ? { examples: '/examples', ownhref: '/#make', owndo: 'Make a pixel reel', ownnow: 'Make your own now' } : { ownhref: '/claude', owndo: 'Add Pixel Reel to Claude', ownnow: 'Add Pixel Reel to Claude' });
  Object.assign(links, reelFoot(links));
  if (name === 'owner') Object.assign(links, { ownerrange: rangeHtml(), ownernumbers: numbersHtml({ mails: doorOn?.mails }), ownerall: ownerHtml() });
  // what the pages say of accounts and signing up, as the front door is (doorWords), as the privacy page's own words are
  const said = doorWords(doorOn), costs = tillWords(doorOn?.till ?? null);
  Object.assign(links, said, costs);
  // what the press kit says Pixel Reel is: something for Claude, unless the website makes reels itself
  const reelIs = 'it comes back as a pixel reel: a short pixel-art cartoon with one idea in each scene, big plain captions, and a warm voice reading it to you.';
  Object.assign(links, links.here === 'on'
    ? { pressabout: `${costs.freeabout} Give it a letter, an article or a plan, on its website or by asking Claude, and ${reelIs}` }
    : { pressabout: `Pixel Reel is a free add-on for Claude. Ask Claude to explain something, such as a letter, an article or a plan, and ${reelIs}` });
  if (name === 'how') Object.assign(links, houseSays({ here: links.here === 'on', door: doorOn, narrators, usual, rests, tongues }));
  if (name === 'offline') Object.assign(links, { offlinetitle: escapeHtml(reelTitle('site-offline')), offlineposter: escapeHtml(posterName(reelTitle('site-offline'), '', 'Under a minute')) });
  if (name === 'claude') Object.assign(links, {
    long: longHtml(escapeHtml), shown: shownHtml(reelTitle, escapeHtml), watched: `${ASKED.seconds} seconds`, longread: `${LONG_MINUTES} minutes`,
    claudefree: 'It is free on every Claude plan. At work? <a href="#at-work">Whoever runs Claude there adds it</a>.',
    noclaude: links.here === 'on' ? ' Never used it? <a href="/#make">Make a reel right here</a>.' : '',
    nocomputer: links.here === 'on' ? '<p class="add-none">No computer? <a href="/#make">Make a reel right here</a>.</p>' : ''
  });
  const heading = /^# (.+)$/m.exec(body)?.[1];
  title ??= facts.title ?? (heading && heading !== 'Pixel Reel' ? `${heading} - Pixel Reel` : 'Pixel Reel');
  // a plain page that has a reel of itself offers it straight under its heading
  // and every plain page offers to be read out, in full (aloud.js shows the button where the browser has a voice)
  const watch = `\n<p class="doc-reel">${facts.reel ? `<button class="btn btn-reel" type="button" data-reel="${escapeHtml(doorReel(facts.reel, doorOn))}">Make a pixel reel about this</button>` : ''}<button class="btn btn-paper" type="button" data-read-page data-needs-speech>Read this page to me</button></p>`;
  // an email address has no spaces either: it breaks after its @, never mid-word (the terms' was cut in two on a phone at the biggest letters, 24 Dec 2026)
  const inWords = (words) => markdownHtml(fill(words, { url: baseUrl, mcp: `${baseUrl}/mcp`, website: quiet.website, writers: writersSaid(links.here === 'on' ? other : null, { looks }), voice: voiceSaid(narrators), ...privacyDoor(doorOn), ...costs }));
  if (name === 'privacy' && !markdown) Object.assign(links, shredSays({ door: doorOn, other }), { docreel: watch, inwords: inWords(pageFacts(readFileSync(siteFile('pages/privacy.md'), 'utf8')).body.replace(/^# .+$/m, '')) });
  if (name === 'delete') Object.assign(links, leaveSays({ door: doorOn, spriteSvg }));
  if (name === 'credits') Object.assign(links, { crowd: crowdHtml(NARRATORS, links.here === 'on' ? readers(narrators, usual) : [], spriteSvg), docreel: watch, inwords: inWords(pageFacts(readFileSync(siteFile('pages/credits.md'), 'utf8')).body.replace(/^# .+$/m, '')) });
  // A page names its own styles where they are used, and they go in its head. Safari and Firefox paint what stands under a stylesheet that is still coming, without
  // it: Examples was a bare list of underlined words till its own came, and Back to the front page landed 1,100 pixels over where it was left (25 Dec 2026).
  const styles = [];
  const main = (markdown
    ? (name === 'terms' ? `<link rel="stylesheet" href="/site/css/answer.css">\n<link rel="stylesheet" href="/site/css/terms.css">\n<article class="doc rules">\n${termsComic(inWords(body))}\n</article>` : `<article class="doc">\n${inWords(body)}\n</article>`).replace('</h1>', () => `</h1>${watch}`)
    : fill(dropComments(body), links)).replace(/(>[\w.]+@)([\w.]+<\/a>)/g, '$1<wbr>$2')
    .replace(/[ \t]*(<link rel="stylesheet" href="[^"]+">)\n?/g, (line, style) => { if (!styles.includes(style)) styles.push(style); return ''; });
  const ahead = (fetch ?? facts.fetch ?? '').split(/\s+/).filter(Boolean).map((file) => `<link rel="preload" as="fetch" crossorigin href="${escapeHtml(file)}">`);
  const code = codeVersion();
  return ofVersion(fill(markHere(dropComments(readFileSync(siteFile('layout.html'), 'utf8')).replaceAll('{{examples}}', links.examples), path), {
    ...links,
    code,   // the version of its scripts and styles, which each is asked for by (static.mjs); boot.js knows a page without one for an old one
    foottill: footTill(doorOn, path),
    ...barTill(doorOn, path),
    count: (counting ? ` data-count="${escapeHtml(counting)}"` : '') + (doorOn?.counts && name !== 'owner' ? ` data-came${theirs ? '="sent"' : ''}` : ''),   // count.js counts the page's visits with Google Analytics, and came.js people, for the owner's numbers
    // a reel's page opened while its reel is made, which needs more room on a short screen than one made (boot.js)
    opened: ['queued', 'writing', 'recording'].includes(links.reelstate) ? ' data-opened="making"' : name === 'answer' || name === 'watch' ? ' data-beside' : namedLong(links.reeltitle),
    countedwith: counting ? (doorOn?.counts ? ', itself and with Google Analytics' : ' with Google Analytics') : '',
    // and those of the page's own script; before them all, the script of what the page is a picture of, and its pictures, which run and come before the rest of it is awake
    scripts: (facts.art ?? '').split(' ').filter(Boolean).map((file) => `<link rel="ahead" ${file.endsWith('.png') ? 'as="image"' : 'as="fetch" crossorigin'} fetchpriority="high" href="${escapeHtml(file)}">\n`).join('') + scriptsAhead(facts.first, '/site/js/main.js', facts.module),
    first: facts.first ? `<script type="module" src="${escapeHtml(facts.first)}"></script>\n` : '',
    styles: styles.map((style) => `${style}\n`).join(''),
    ahead: ahead.join('\n'),
    // the owner's note button, but not on the page for no internet: its script is kept by nobody, and where a request hangs, as on wifi whose line is
    // down, Reelie, his aerial and the picture all waited for it, as scripts run in the order they are named (25 Dec 2026)
    bottle: name === 'offline' ? '' : '<script src="/bottle/bottle.js" defer></script>\n',
    title: escapeHtml(title),
    shared: escapeHtml(shared ?? title),
    description: escapeHtml(description ?? (facts.description && fill(facts.description, { ...said, ...costs })) ?? `Pixel Reel turns anything wordy into a short cartoon, read to you in a warm voice. ${costs.freehome} anyone who would rather watch than read.`),
    image: escapeHtml(image ?? `${baseUrl}/site/art/${facts.image ?? 'share.png'}`),
    imagealt: escapeHtml(imagealt ?? facts.imagealt ?? 'Pixel Reel. Ask anything. Watch the answer. A pixel-art film reel with a smiling face stands under a night sky.'),
    ogtype: video ? 'video.other' : 'website',
    ogvideo: ogVideo(video),
    told: listed ? toldHtml(told) : '',
    page: escapeHtml(name),
    watchable: WATCH.join(' '),
    thennext: name === 'home' && links.here === 'on' ? firstThenHtml() : '',
    canonical: escapeHtml(`${baseUrl}${path}`),
    link: escapeHtml(link ?? `${baseUrl}${path}`),   // its address as one sent: Facebook takes all with the same for one thing, and shows them all as the first
    robots: listed && !NOTHING_THERE.has(name) && !isUnlisted(path, doorOn) ? 'index, follow' : 'noindex, nofollow',
    main
  }), code);
}

/**
 * What a reel's page has over its last picture where its maker has an ending of their own (`end` in its status, ending.mjs): their
 * logo, on a white card but for one made for the dark, their name, and their web address, which is words and no link, as nobody
 * here has looked at where it goes. Nothing for a reel that ends as every other does, or has nothing in its ending.
 */
export function reelBy(end, id) {
  if (!end || !(end.logo || end.name || end.web)) return '';
  return `
        <div class="reel-by">${end.logo ? `<img${end.light ? ' class="is-light"' : ''} src="/r/${escapeHtml(id)}/end.png" alt="">` : ''}${end.name ? `<strong>${escapeHtml(end.name)}</strong>` : ''}${end.web ? `<span>${escapeHtml(end.web)}</span>` : ''}</div>`;
}

/** The way to Pixel Reel under a reel on another website, for whoever watches it there and would like one of their own: in a tab of its own, as the website stays where it is. */
const EMBED_FROM = '<p class="embed-from"><a href="{{home}}" target="_blank" rel="noopener">{{sprite:reelie:1}}<span>Made with Pixel Reel</span></a></p>';

/**
 * The page a made reel plays in on another website, in that website's frame (site/embed.html, embed.js): only its player,
 * named `title` (its words in `lang`, when it is not English, as a code such as "fr"), and a line that leads to Pixel Reel.
 * Its player is drawn with its buttons off, and its script wakes them once it has the reel. Only one of the site's own (`ours`) is
 * named outside the page, in its tab and on a phone's lock screen (isOurOwn in next.mjs).
 */
export function embedPage(baseUrl, { id, title, ours = false, lang = null, end = null, at = `/r/${id}` }) {
  const named = escapeHtml(title), by = reelBy(end, id), code = codeVersion();
  return ofVersion(fill(dropComments(readFileSync(siteFile('embed.html'), 'utf8')), {
    code,
    title: ours ? `${named} - Pixel Reel` : 'Pixel Reel',
    ours: ours ? ' data-ours' : '',
    canonical: escapeHtml(`${baseUrl}${at}`),
    at: escapeHtml(at),
    // an ending of its maker's own (ending.mjs) is over the last picture, and there is no line of ours under it unless it has ours too
    reelend: by && `\n<div class="reel-end" hidden>${by}\n  <button class="btn btn-paper" type="button" data-again>Play again</button>\n</div>`,
    from: end && !end.ours ? '' : fill(EMBED_FROM, { home: `${escapeHtml(baseUrl)}/` }),
    reelid: escapeHtml(id),
    // no Play to press yet, so nothing is said of it ("Sound will start.")
    player: playerHtml(null, { titleHtml: named, off: true, held: [ROOM], reel: { intro: 'One moment.' } }).replace('<p class="reel-title"', `<p class="reel-title"${lang ? ` lang="${escapeHtml(lang)}"` : ''}`),
    scripts: scriptsAhead('/site/js/embed.js')
  }), code);
}

/**
 * The tags that name a made reel's MP4 for a link's preview, its picture (og:image) the poster: where a message app plays
 * a video in a link's preview (Apple's Messages and Discord do, from these; Telegram may; WhatsApp shows the picture
 * alone), the reel plays there. None for a page with no video.
 */
export function ogVideo(video) {
  if (!video) return '';
  const url = escapeHtml(video.url);
  return [
    `<meta property="og:video" content="${url}">`,
    `<meta property="og:video:secure_url" content="${url}">`,
    '<meta property="og:video:type" content="video/mp4">',
    `<meta property="og:video:width" content="${video.width}">`,
    `<meta property="og:video:height" content="${video.height}">`
  ].map((tag) => `${tag}\n`).join('');
}

/**
 * The layout with every link to the page it is drawn for marked as the page someone is on: in the bar, the account's menu and
 * the foot. Marked here, it is there when the page is first shown, rather than changing the bar after.
 */
const markHere = (layout, path) => layout.replace(/<a ([^>]*?)href="([^"]*)"([^>]*)>/g, (tag, before, href, after) => (leadsHere(href, path) ? `<a ${before}href="${href}"${after} aria-current="page">` : tag));

/**
 * The robots that read a link's page and its picture once, as somebody posts the link, to draw it there: X, LinkedIn,
 * Facebook, Slack, Discord, Telegram and WhatsApp. They list nothing. X's obeys robots.txt, and draws no picture for a
 * page it may not read (its guide to cards says to name it so): every reel posted there was a bare address (23 Dec 2026).
 */
const PREVIEW_ROBOTS = ['Twitterbot', 'LinkedInBot', 'facebookexternalhit', 'Slackbot-LinkExpanding', 'Discordbot', 'TelegramBot', 'WhatsApp'];

/**
 * The search engines that leave out a page that says `noindex`, as every reel does, but only one they may read: kept from it by
 * robots.txt, they never see that, and may list a reel's bare address where somebody has posted it (Google's and Bing's guides).
 */
const SEARCH_ROBOTS = ['Googlebot', 'Bingbot', 'DuckDuckBot', 'Applebot'];

/** What the site tells robots: search engines keep out, until it is listed, and then read reels only to learn not to list them, and no other robot looks at one; a link's picture may always be drawn where it is posted. */
export function robotsTxt(baseUrl, listed = false) {
  const previews = PREVIEW_ROBOTS.map((name) => `User-agent: ${name}\nDisallow:\n\n`).join('');
  const search = `${SEARCH_ROBOTS.map((name) => `User-agent: ${name}\n`).join('')}Disallow: /mcp\n\n`;
  return `${previews}${listed ? `${search}User-agent: *\nDisallow: /r/\nDisallow: /mcp\n\nSitemap: ${baseUrl}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n'}`;
}

/** The key search engines know the site's own word by (IndexNow: scripts/tell-search.mjs), shown at /<key>.txt: anybody may read it. */
export const INDEXNOW_KEY = /^[A-Za-z0-9-]{8,128}$/;

/** The pages a search engine may list, once the site is listed. */
export function sitemapXml(baseUrl, door = null, { lasting = false } = {}) {
  const pages = [...Object.keys(pagesAt(door)).filter((path) => !isUnlisted(path, door)), ...[...WATCH, ...LETTERS, ...(lasting ? LASTING : [])].map((name) => `/watch/${name}`)].map((path) => `  <url><loc>${escapeHtml(`${baseUrl}${path}`)}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.join('\n')}\n</urlset>\n`;
}

/**
 * The page of one of the reels in WATCH, to send to someone: the reel, as large as the
 * screen allows, a way to pass it on, and the other examples. A message that is sent its
 * address shows the reel's own picture (/watch/<name>/card.png).
 */
/**
 * The scenes of a reel in reels/, as sheet.js writes them in the comic under it: each its picture (drawn by the script) and all that is
 * said over it, and on paper its number, title and few words. A watch page has them from the start, so the part is there when the page
 * first shows, rather than pushing what is under it down when the reel has loaded.
 */
function sheetStepsHtml(reel) {
  return reel.scenes.map((scene, i) => `<li class="step"><canvas class="shot" width="960" height="540" aria-hidden="true"></canvas><p class="step-n" aria-hidden="true">${i + 1}</p><h3>${escapeHtml(scene.title ?? '')}</h3><p class="on-screen">${escapeHtml(scene.say ?? scene.caption ?? '')}</p>${onlyShown(scene) ? `<p class="on-screen strip-shown">${escapeHtml(scene.caption)}</p>` : ''}<p class="on-paper">${escapeHtml(scene.caption ?? '')}</p></li>`).join('');
}

/** What the empty square asks, at the end of every comic on the site: the last picture of a reel is whoever is reading. */
const YOURS_ASKS = 'What have you always wondered?';

/** What stands in that square where the box itself does not: the way `to` it. */
function yoursLink(to, asks = YOURS_ASKS) { return `<a href="${to}"><span>${asks}</span><strong class="btn btn-gold">Ask your own</strong></a>`; }

/** The comic's last square under a reel somebody was sent: the way back up to the box beside it. Under one of our own it is the box itself ({{mynotes:yours}}). */
const YOURS = `<li class="strip-yours" lang="en">${yoursLink('#mynotes-box')}</li>`;

/** Whether `title` ends a sentence itself, as a question does ("Why do cats purr?"), so nothing is put after it but a space. */
const endsItself = (title) => /[.?!…]["'”’)]?$/.test(String(title).trim());

/** What a message says under a link to a reel that has its own name and picture there: what it is, and what it asks of whoever was sent it. */
export const LINK_SAYS = 'A short cartoon with voice and captions. Free, and no need to sign in.';
/** The same for one that nobody may name (mayName): how long it takes, which its own picture says of any other. `seconds` is null until its voice is recorded. */
export const linkSaysOf = (seconds) => `Press to watch${seconds ? `: ${seconds < 55 ? 'under a minute' : seconds < 90 ? 'about a minute' : `about ${Math.round(seconds / 60)} minutes`}` : ''}. Free, and no need to sign in.`;

/** What a picture of a reel is, said for anyone who cannot see it: "Tea: a pixel reel. Press Play.", or "Why do cats purr? A pixel reel. Press Play." */
export const reelPictureAlt = (title) => (endsItself(title) ? `${title} A pixel reel. Press Play.` : `${title}: a pixel reel. Press Play.`);

/** The public reels about something nobody wants made light of: a cartoon in its title made a pension letter look like a joke, or a scam (24 Dec 2026). What is said under it still says so. */
const SERIOUS = ['pension-letter'];

/**
 * Public reel `name`'s title, where a search and a shared link show it: with what it is, as people search for a cartoon and not for a reel (24 Dec 2026),
 * and in the words they search with (SEARCHED). "How to read your gas meter: a short cartoon - Pixel Reel", or "How does a volcano work? A short
 * cartoon - Pixel Reel". On its page it is only its name.
 */
export function watchTitle(name) {
  const title = SEARCHED[name].search ?? reelTitle(name);
  return `${title}${SERIOUS.includes(name) ? '' : endsItself(title) ? ' A short cartoon' : ': a short cartoon'} - Pixel Reel`;
}

export function watchPage(name, baseUrl, { listed = false, here = false, mic = false, counting = null, door = null } = {}) {
  const till = Boolean(door?.till), reel = siteReel(name, { till }), { title } = reel, next = WATCH[(WATCH.indexOf(name) + 1) % WATCH.length], { says, since } = SEARCHED[name], repo = name === REPO.name ? REPO : null;
  return sitePage('watch', baseUrl, {
    listed,
    counting,
    door,
    path: `/watch/${name}`,
    title: watchTitle(name),
    description: says,
    told: cartoonFacts(baseUrl, { name, title, says, since, scenes: reel.scenes, seconds: lengthOf(reel, siteReel(name, { file: 'audio/manifest.json', till })) }),
    image: `${baseUrl}/watch/${name}/card.png`,
    imagealt: reelPictureAlt(title),
    fetch: `/reels/${name}/reel.json /reels/${name}/audio/manifest.json`,
    values: {
      here: here ? 'on' : 'off', mic: here && mic ? 'on' : 'off',   // whether the service makes reels itself, for the box in the comic's last square, or where "Want one of your own?" leads; and whether it hears
      ownshown: here ? ' hidden' : '',
      ...ownWay(here, door, repo?.row), yoursasks: repo?.asks ?? YOURS_ASKS, boxhint: repo?.hint, reelasks: escapeHtml(SEARCHED[name].search ?? title), answersays: escapeHtml(saysOnly(says)),
      reeltitle: escapeHtml(title), theplayer: playerHtml(name).replace('<div class="reel ', `<div data-asks="${OR_WATCH}" class="reel `).replace(`<p class="reel-title">${escapeHtml(title)}</p>`, `<p class="reel-title">${OR_WATCH}</p>`), also: repo ? alsoHtml(repo.also, repo.over) : '', others: postersHtml({ links: true, except: name }), sheetsteps: sheetStepsHtml(reel),
      // when it ends it offers the next one round: after the last example, the reel that explains Pixel Reel
      nextname: next, nexttitle: escapeHtml(reelTitle(next))
    }
  });
}

/** What people type next (`also`, lastingOf), each answered where it is asked, or nothing: whoever searched for one of them finds it here in its own words. */
const alsoHtml = (also, over = 'And the next thing you\'d ask.') => (also.length ? `<section class="section also-part" aria-labelledby="also-title">
  <div class="wrap">
    <h2 id="also-title">${escapeHtml(over)}</h2>
    <div class="also">
${also.map(({ question, answer, name, url }) => `      <div><h3>${escapeHtml(question)}</h3><p>${escapeHtml(answer)}</p>${url ? `<p class="also-from">From <a href="${escapeHtml(url)}">${escapeHtml(name)}</a>${endsItself(name) ? '' : '.'}</p>` : ''}</div>`).join('\n')}
    </div>
  </div>
</section>` : '');

/** What the player of a page that says its answer itself is called before Play. */
const OR_WATCH = 'Or watch it';
/** What the empty square asks after a letter: whoever came from a search for one has one of their own in their hand. */
const YOUR_LETTER = 'What does your letter say?';
/** A day as it is written: "26 December 2026". */
const dayWritten = (day) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** What a reel answers, for the page it is on, which has its player under it: what a search shows under its name (SEARCHED), less what says there that it is a cartoon. */
const saysOnly = (says) => says.replace(/ A short cartoon, read aloud(?:\.|, for anybody who has to explain it\.)/, '');

/** The way to a question of somebody's own, on the first screen of a page they came to for another: where the box is (`here`), its words, and what they get there. A page about something else than a question says its own in `words` (turn, ownsays). */
const ownWay = (here, door, words = {}) => ({ askhref: here ? '#mynotes-box' : '/#make', turn: 'Ask your own', ownsays: 'Any question, in a cartoon like this.', ownstart: signUpWhole(doorWords(door).nosignup), ...words });

/**
 * One key of an answer's (letter-pages.mjs): a line of official.mjs's by its name, whose number is a key with what it is for before it and its hours after, which the page itself puts "Shut now" in the
 * place of (sayWhenShut, answer.js), as one page is kept for everybody; or [words, address], a way to go. 'emergency' is 999.
 */
function goKey(key) {
  if (Array.isArray(key)) return `<a class="btn btn-paper" href="${escapeHtml(key[1])}">${escapeHtml(key[0])}</a>`;
  if (key === 'emergency') return `<a class="btn btn-paper" href="${ringHref(EMERGENCY.GB)}">Ring ${EMERGENCY.GB}</a>`;
  const { says, open, off, days, shut, hours } = LINES[key], { first, rings: [{ ring }], then } = ringParts(says);
  return `<span class="go-ring">${escapeHtml(first)} <a class="btn btn-paper" href="${ringHref(ring)}">${ring}</a> <span${open ? ` data-hours="${escapeHtml(JSON.stringify({ open, off, days, shut }))}"` : ''}>${escapeHtml(hours ? `${hours}${off ? ', but not on bank holidays' : ''}.` : then)}</span></span>`;
}
/** Where an answer sends somebody, to press there and then, under its words: without it 18 answers of 18 said "on GOV.UK" and "tell them", and had no way to either (30 Dec 2026). */
const keysHtml = (keys) => (keys?.length ? `<div class="go-keys">${keys.map(goKey).join(' ')}</div>` : '');
const keyRow = ([says, keys]) => `<p><span>${escapeHtml(says)}</span> ${keys.map(goKey).join(' ')}</p>`;
/** Of a letter's page, what is said over its answer: who must ring 999 (`first`, with that key). */
const dangerHtml = ({ first = [] }) => first.filter(([, keys]) => keys.includes('emergency')).map((row) => `<div class="answer-danger" data-quiet>${keyRow(row)}</div>`).join('');
/** And under its answer, over its film: what else cannot wait (the rest of `first`), and the one page to go to (`go`). */
function firstKeysHtml({ first = [], go = null }) {
  const rows = first.filter(([, keys]) => !keys.includes('emergency'));
  return rows.length || go ? `<div class="answer-go" data-quiet>${rows.map(keyRow).join('')}${go ? `<p>${goKey(go)}</p>` : ''}</div>` : '';
}

/** What somebody in danger, or just robbed, must read without looking for it. */
const AT_ONCE = /\b999\b|\bring your bank now\b/i;
/**
 * What else a letter may say, or people ask of it (`over`, `more`: letter-pages.mjs), straight under its film: a line for each, whose answer opens under it as it is pressed. One that says to ring 999,
 * or your bank now, is open already (AT_ONCE). Two stacks side by side where there is room, so that one opened moves only what is under it. All of it is in the page, for a search, for paper (main.js) and for a link to one (answer.js).
 */
function besidesHtml({ over, more }) {
  const all = more.map(([asks, words, keys], i) => `<details id="also-${i + 1}"${AT_ONCE.test(words) ? ' open' : ''}><summary>${escapeHtml(asks)}</summary><p>${escapeHtml(words)}</p>${keysHtml(keys)}</details>`), half = Math.ceil(all.length / 2);
  return `<section class="section besides" aria-labelledby="besides-title">
  <link rel="stylesheet" href="/site/css/besides.css">
  <div class="wrap">
    <h2 id="besides-title">${escapeHtml(over)}</h2>
    <div class="besides-all">
      ${[all.slice(0, half), all.slice(half)].map((stack) => `<div>${stack.join('\n      ')}</div>`).join('\n      ')}
    </div>
  </div>
</section>`;
}

/** More pages than this under a comic are folded behind how many they are: 23 links in one paragraph stood between somebody and what they came for. */
const FEW_PAGES = 6;
/** Where a page's words are `from`, and, for a letter, the day they were held to it (`on`). */
function sourcesHtml(from, on = null) {
  const pages = from.map(({ name, url }) => `<a href="${escapeHtml(url)}">${escapeHtml(name)}</a>`).join('; ') + (endsItself(from.at(-1).name) ? '' : '.');
  if (from.length > FEW_PAGES) return `<details class="strip-from"><summary>${on ? `As it was on ${dayWritten(on)}. ` : ''}See all ${from.length} pages it is from</summary><p>${pages}</p></details>`;
  return `<p class="strip-from">${on ? `As it was on ${dayWritten(on)}` : 'See for yourself'}: ${pages}</p>`;
}

/** Words that promise there is no sign-up, with that word never broken at the end of a line. */
const signUpWhole = (words) => words.replace('sign-up', '<span class="whole">sign-up</span>');

/**
 * The lasting page of drawn answer `name` (lasting.mjs): the question, its answer in a sentence and who says so, its cartoon, one press to play, then all the rest of it as a comic strip whose last picture is
 * empty, for whoever is reading, with the box that makes one in it, and more of the questions. `lasts` is how many seconds each question's reel is (Saved.lengths).
 * And that of a letter people search for (letter-pages.mjs), laid out as those are: with what else it may say straight under its film, the day it was held to its pages, and the other letters.
 */
export function lastingPage(name, baseUrl, { listed = false, here = false, mic = false, counting = null, door = null, lasts = null } = {}) {
  const letter = letterOf(name), { question, search = question, scenes, from, also = [] } = letter ?? lastingOf(name), reel = letter?.reel ?? lastingReel(name), pictures = reel.scenes.map(({ picture }) => picture);
  const seconds = letter?.seconds ?? lasts?.get(question) ?? null, says = scenes[0].say, saysSo = from.find(({ aside }) => !aside);
  const player = playerHtml(name, { reel: { title: question, intro: reel.intro ?? lastingIntro, scenes }, long: seconds ? lengthSaid(seconds * 1000) : null })
    .replace('<canvas', `<img class="reel-still" src="/watch/${name}/1.png" width="856" height="488" alt="" fetchpriority="high"><canvas`)
    // the question is the page's own, over it: before Play the player says what it is instead (player.js)
    .replace('<div class="reel ', `<div data-asks="${OR_WATCH}" data-opens="drawn" class="reel `)
    .replace(`<p class="reel-title">${escapeHtml(question)}</p>`, `<p class="reel-title">${OR_WATCH}</p>`);
  return sitePage('answer', baseUrl, {
    listed,
    counting,
    door,
    path: `/watch/${name}`,
    title: `${search}${letter ? '' : ' A short cartoon'} - Pixel Reel`,   // nobody wants a letter they are afraid of made light of (SERIOUS)
    shared: question,
    description: letter?.says ?? says,
    told: cartoonFacts(baseUrl, { name, title: question, says: letter?.says ?? says, since: letter?.since ?? ANSWERS_SINCE, scenes, seconds }),
    image: `${baseUrl}/watch/${name}/card.png`,
    imagealt: `${question} ${scenes[letter ? 0 : filmOf(question)?.scene ?? 0].caption}`,
    fetch: `/reels/${name}/reel.json /reels/${name}/audio/manifest.json`,
    values: {
      here: here ? 'on' : 'off', mic: here && mic ? 'on' : 'off',   // whether the service makes reels itself, for the box in the comic's last square, and whether it hears
      ...ownWay(here, door, letter && !letter.own ? { turn: 'Put your letter in', ownsays: 'What yours says, in a cartoon like this.' } : {}), boxed: here ? ' strip-box' : '',
      reeltitle: escapeHtml(question), theplayer: player, answersays: escapeHtml(says),
      answerfrom: saysSo ? `<p class="answer-from" data-quiet>From <a href="${escapeHtml(saysSo.url)}">${escapeHtml(saysSo.name)}</a>${endsItself(saysSo.name) ? '' : '.'}</p>` : '',
      answerdanger: letter ? dangerHtml(letter) : '', answergo: letter ? firstKeysHtml(letter) : '',
      strip: scenes.map(({ caption, say }, i) => `<li${i ? '' : ' class="on-paper"'}><div class="strip-shows"><img src="/watch/${name}/${i + 1}.png" width="856" height="488"${i ? ' loading="lazy"' : ''} decoding="async" alt="${escapeHtml(caption)}">${overStill(pictures[i])}</div><p>${escapeHtml(say)}</p></li>`).join('\n      '),
      yoursasks: letter ? letter.own?.asks ?? YOUR_LETTER : YOURS_ASKS,
      onpaper: letter ? ['What I need to do:', 'By when:'].map((words, i) => `<p>${words}</p><p class="strip-line"></p>${i ? '' : '<p class="strip-line"></p>'}`).join('') : `<p>In your own words: ${escapeHtml(question[0].toLowerCase() + question.slice(1))}</p><p class="strip-line"></p><p class="strip-line"></p><p>What would you ask next?</p><p class="strip-line"></p>`,
      straight: letter ? besidesHtml(letter) : '',
      also: letter ? '' : alsoHtml(also),
      from: from.length ? sourcesHtml(from, letter?.on) : '',
      nexttitle: letter ? letter.own?.next ?? 'Got a different letter?' : 'Somebody had to ask these too.',
      others: letter ? lettersHtml({ besides: name, here, lasts }) : moreAsked(question, { lasts })
    }
  });
}
