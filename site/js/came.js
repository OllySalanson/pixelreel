// The site's own count of people, for its owner's page (service/numbers.mjs, /owner): how many came, pressed Make it, and watched what
// they made; whether a reel somebody sends brings anybody: how many are sent, who opens one, and what those who were never here
// before do then; how far into a reel people watch, and whether it is sent or made again, by what it is about, how long it is and who
// reads it, never which reel; how long whoever asked for one waited, and where in our own scripts a page went wrong; how far people get in the shop; and what they do once their free reels are used up. On only where the
// service has an owner to tell (<html data-came>). A device keeps the last day it did each thing, and tells the service only how many
// days ago that was, so nobody is counted twice and nothing says who anybody is. Nobody who asks not to be
// tracked is counted, nor who chose Off in Easier reading (count.js), nor a browser a program works, nor the owner's own.
//
// A robot opens a page and does nothing, so somebody came once they moved, scrolled, pressed or typed, or stayed ten seconds with
// the page in front of them.
//
// Where somebody first came from is kept on their device in one word (`first`), and told once more as they make an account, which keeps it
// (Accounts.cameBy, accounts.mjs): what a reel sent, or a place, is worth in the end is who paid, and that is known only of an account.
// So it is of a link with a name (utm_campaign: a post, an advert or an email of the owner's), the last of which their device keeps too.
//
// Where the law wants somebody asked before a device keeps a thing only for counting (ASK_FIRST, count.js), nothing is kept, so nobody
// is counted.
import { deviceName } from './app.js';
import { count, countedOff, mayCount, onCounted, OURS } from './count.js';
import { madeHere as madeOn, mineStorage } from './mine.js';
import { askFirst } from './place.js';

/**
 * Where a device keeps the last day it did each thing, by its name (STEPS and ONCE, service/numbers.mjs), such as { opened, came, pressed }; `first`, where whoever
 * has it first came from: { from, sent }, `sent` where that was a reel somebody sent them; `sent`, the reels sent from it, by their ids; `seen`, the reels
 * played on it, each [id, how much of WATCHED has been told of it]; `again`, those made again; `asked`, when a reel was last asked for, until it comes; `broke`, what went wrong on its last day of any: [day, [what...]]; and `links`, the names of the links they came by, the last of them last.
 */
export const CAME = 'pixelreel-came';

/** A gap as long as this or longer, or never before (GAP_MOST, numbers.mjs). */
const MOST = 30;
/** How long somebody is there, with the page in front, before staying says that they are a person. */
const STAYED_MS = 10_000;
/** The most reels sent that a device remembers, the latest: one older, sent again, is counted again. So it is of those played, and made again. */
const SENT_MOST = 200;
/** The longest wait for a reel that is told, in seconds: past it something else was going on. */
const WAITED_MOST = 3600;
/** And the most things that went wrong, in a day. */
const BROKE_MOST = 10;
/** And the most names of links. */
const LINKS_MOST = 30;

const dayAt = (at) => new Date(at).toISOString().slice(0, 10);

/** How many days before `today` a device last did a thing, `last` a day: 0 for today, and MOST for so long ago as never. */
export function gapOf(last, today) {
  const days = Math.round((Date.parse(today) - Date.parse(last)) / 86_400_000);
  return days >= 0 && days < MOST ? days : MOST;
}

/** The sites somebody may come from, by name (FROM, numbers.mjs), the first that fits: nothing else of an address is ever sent. */
const SITES = [
  ['email', /^(mail|outlook|webmail|email)\.|^com\.google\.android\.gm$/],   // first, as Gmail is at mail.google.com
  ['google', /(^|\.)google\.[a-z.]+$|^com\.google\.android/], ['search', /(^|\.)(bing|duckduckgo|yahoo|ecosia|brave|qwant|startpage|yandex|baidu)\.[a-z.]+$/],
  ['facebook', /(^|\.)(facebook|fb)\.(com|me)$/], ['instagram', /(^|\.)instagram\.com$/], ['reddit', /(^|\.)reddit\.com$|^com\.reddit/], ['x', /(^|\.)(twitter|x)\.com$|^t\.co$/],
  ['linkedin', /(^|\.)linkedin\.com$|^lnkd\.in$/], ['youtube', /(^|\.)(youtube\.com|youtu\.be)$/], ['tiktok', /(^|\.)tiktok\.com$/], ['whatsapp', /(^|\.)whatsapp\.(com|net)$|^wa\.me$/],
  ['claude', /(^|\.)(claude\.(ai|com)|anthropic\.com)$/], ['chatgpt', /(^|\.)(chatgpt|openai)\.com$/], ['github', /(^|\.)github\.(com|io)$/]
];

/** The kind of email of ours whose button opened a page, as its address says it (`tag`, service/letters.mjs), or null. */
const mailOf = (href) => /^[a-z]{1,20}$/.exec(new URL(href).searchParams.get('mail') ?? '')?.[0] ?? null;

/** Where somebody was before they came, in one of the words FROM has (numbers.mjs): by the page they came from (`referrer`), a campaign's utm_source, or a reel's page they were sent. */
export function fromOf({ referrer = '', href }) {
  const here = new URL(href), named = (here.searchParams.get('utm_source') ?? '').toLowerCase();
  let host = '';
  try { host = new URL(referrer).hostname; } catch { /* they came straight here, or it is not said */ }
  if (host === here.hostname) host = '';
  if (mailOf(href)) return 'email';
  const site = SITES.find(([name, fits]) => name === named || (host && fits.test(host)))?.[0];
  if (site) return site;
  if (/^\/r\//.test(here.pathname)) return 'reel';
  return host || named ? 'site' : 'straight';
}

/** The ways a reel is sent that have its link in them (count's `method` of reel_shared): not printed, saved as a video, or put on a website. */
const SENDS = ['share', 'video', 'copy', 'whatsapp', 'email'];

/** How far into a reel somebody watched, as it is told: each once for a reel, on each device. */
export const WATCHED = ['played', 'quarter', 'half', 'three', 'ended'];

/** What is told of a reel (Player.facts, player.js), each in one word: its topic, whether it is as long as reels are (45 to 75 seconds), and who reads it. Never which reel it is, nor its name. */
export const factsOf = ({ topic, seconds, narrator } = {}) => ({ topic: topic || 'other', length: seconds < 45 ? 'short' : seconds > 75 ? 'long' : 'usual', voice: String(narrator || 'Peter').toLowerCase() });

/** A reel somebody made, by its id (service/reels.mjs): the site's own go by a name, in small letters with a dash between its words, and three of those are as long as an id. */
const isMade = (name) => /^[A-Za-z0-9_-]{22}$/.test(name ?? '') && !/^[a-z]+(?:-[a-z]+)+$/.test(name);

/** The link the owner puts in a post, an advert or an email they call `name`, to the front page of `origin`: { link, href }, its name as it is counted and its address; or null, where nothing in the name can be counted. A place in the name that we know (SITES) is said too, as many an app says nothing of where it was pressed. */
export function linkFor(name, origin) {
  const at = (given) => `${origin}/?${new URLSearchParams(given)}`, link = linkOf(at({ utm_campaign: name })), from = SITES.find(([site]) => link?.split('_').includes(site))?.[0];
  return link && { link, href: at({ ...(from ? { utm_source: from } : {}), utm_campaign: link }) };
}

/** Where something went wrong in a script of ours, by what its browser says of it (an 'error' or 'unhandledrejection' event), as it is told: "notes_1229", the script and its line. Null for anything not ours, as a browser's own extensions break on every page, or where the internet was what went. */
export function brokeAt({ filename = '', lineno = 0, reason, error } = {}) {
  if (reason instanceof TypeError && /fetch|network|load failed/i.test(reason.message)) return null;
  const [, script, line] = /\/v\/[^/\s]+\/(?:site\/js|src)\/([a-z0-9-]{1,30})\.js:(\d{1,5})/.exec(`${filename}:${lineno} ${(reason ?? error)?.stack ?? ''}`) ?? [];
  return script ? `${script.replaceAll('-', '_')}_${line}` : null;
}

/** The page at `path`, in a word of at most `most` letters: the front page, a reel's (never which), `lost` for one that is not there (its address may be a reel's, broken), or its own address. */
const pageOf = (path, most = 24) => (document.getElementById?.('lost') ? 'lost' : path === '/' ? 'front' : /^\/r\//i.test(path) ? 'reel' : path.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, most) || 'front');

/** The name of the link a page was opened by, as it is counted: its utm_campaign in small letters and numbers, "Reddit post, 28 December" as "reddit_post_28_december"; or null. */
export function linkOf(href) {
  const name = (new URL(href).searchParams.get('utm_campaign') ?? '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 40).replace(/^_|_$/g, '');
  return name || null;
}

/** Whether a program works this browser. One started by hand with no window says no to webdriver, and was somebody new each time a tool of ours opened the live site with it (30 Dec 2026); its name says what it is. */
const worked = ({ webdriver, userAgent }) => Boolean(webdriver) || /headless/i.test(userAgent ?? '');

const read = (storage) => { try { return JSON.parse(storage.getItem(CAME)) ?? {}; } catch { return {}; } };
/** Keeps them. True if they are kept, which some browsers only seem to do. */
const write = (storage, kept) => { const said = JSON.stringify(kept); try { storage.setItem(CAME, said); return storage.getItem(CAME) === said; } catch { return false; } };

/**
 * Counts this page, and what is done on it. `link` says the page was opened by the link in an email to sign in, as somebody may on another
 * device than the one they first came on: it says nothing of where they came from. `tell` sends one thing to the service; `now` is for a test.
 */
export function startCame({ storage = mineStorage(), now = () => Date.now(), link = false, tell = null } = {}) {
  // what was kept here before we knew where they are, or on a day in another country, goes; and so where somebody has said not to count them
  if (storage && (askFirst(storage) || countedOff())) { try { storage.removeItem(CAME); } catch { /* nothing is kept here */ } return; }
  if (!storage || worked(navigator) || !mayCount({ gpc: navigator.globalPrivacyControl === true, dnt: navigator.doNotTrack ?? globalThis.doNotTrack })) return;
  const send = tell ?? ((given) => fetch('/came', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(given) }).catch(() => { /* not counted */ }));
  const from = fromOf({ referrer: document.referrer, href: location.href }), name = linkOf(location.href);
  // the reel of this page, where a visitor made it on the website: only then is whoever has no key to it somebody it was sent to (sitePage, site.mjs)
  const on = deviceName(navigator) === 'computer' ? 'computer' : 'phone';
  const reel = document.documentElement.dataset.came === 'sent' ? /^\/r\/([^/]+)$/.exec(location.pathname)?.[1] ?? null : null;
  const madeHere = (id) => Boolean(madeOn(mineStorage(), id));
  const quiet = () => countedOff() || storage.getItem(OURS);

  /** Keeps `kept`, and tells the service of `given`, and Google the same step, so that the two can be laid side by side. A browser that keeps nothing would be somebody new on every page. */
  const say = (kept, given) => {
    if (!write(storage, kept)) return;
    send(given);
    if (given.step !== 'opened') for (const step of given.did ? given.did.map((one) => `reel_${one}`) : [given.step]) count('site_step', { step });
  };
  const did = (step) => {
    const kept = read(storage), today = dayAt(now()), gap = gapOf(kept[step], today);
    if (gap === 0 || quiet()) return;
    const sent = Boolean(reel && !madeHere(reel)), first = step === 'came' && !kept.came && !link ? { from, ...(sent ? { sent } : {}) } : null;
    const out = step === 'used' ? { out: kept.out ?? kept.used ?? today } : {};   // the day their free reels first ran out: said again on every page after, it was always today, and nobody ever "came back another day" (25 Dec 2026)
    say({ ...kept, ...out, [step]: today, ...(first ? { first } : {}) }, { step, gap, ...(step === 'came' ? { on, page: pageOf(location.pathname, 40) } : {}), ...(step === 'came' && !link ? { from, ...(first?.sent ? { sent } : {}) } : {}) });
  };
  /** They came by a link with a name: told once for each, and the last is what brought them. */
  const byLink = () => {
    const kept = read(storage), links = Array.isArray(kept.links) ? kept.links : [];
    if (links.at(-1) === name || quiet()) return;
    const now = { ...kept, links: [...links.filter((one) => one !== name), name].slice(-LINKS_MOST) };
    if (links.includes(name)) write(storage, now);
    else say(now, { step: 'link', link: name });
  };
  /** They pressed the button in an email of ours: told once a day for each kind. */
  const byMail = () => {
    const mail = mailOf(location.href), kept = read(storage), at = `mail_${mail}`, today = dayAt(now());
    if (mail && kept[at] !== today && !quiet()) say({ ...kept, [at]: today }, { step: 'mail', mail });
  };
  /** This page's reel went to somebody, or was copied for them: once for each reel. */
  const sentOne = () => {
    const kept = read(storage), sent = Array.isArray(kept.sent) ? kept.sent : [];
    if (!reel || sent.includes(reel) || quiet()) return;
    say({ ...kept, sent: [...sent, reel].slice(-SENT_MOST) }, { step: 'sent' });
    if (facts) send({ step: 'reel', did: ['sent'], ...facts });
  };
  let facts = null;   // of this page's reel, once it is here
  let away = document.visibilityState === 'hidden';   // whether the page was ever left for another, as a phone put away stops it, and its wait is then not the reel's
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') away = true; });
  /** Reel `id` was watched as far as `far` (WATCHED): whatever of it their device has not told of yet. */
  const watching = (id, far, about) => {
    const kept = read(storage), seen = Array.isArray(kept.seen) ? kept.seen : [], told = seen.find(([one]) => one === id)?.[1] ?? 0, did = WATCHED.slice(told, WATCHED.indexOf(far) + 1);
    if (isMade(id) && did.length && !quiet()) say({ ...kept, seen: [...seen.filter(([one]) => one !== id), [id, told + did.length]].slice(-SENT_MOST) }, { step: 'reel', did, ...factsOf(about) });
  };
  /** Whoever made this page's reel had another made from it: once for each reel. */
  const madeAgain = () => {
    const kept = read(storage), again = Array.isArray(kept.again) ? kept.again : [];
    if (reel && facts && !again.includes(reel) && !quiet()) say({ ...kept, again: [...again, reel].slice(-SENT_MOST) }, { step: 'reel', did: ['again'], ...facts });
  };
  /** The reel somebody asked for can be played: how long they waited for it, where they had the page in front of them all along. */
  const waited = () => {
    const { asked, ...kept } = read(storage), secs = Math.round((now() - asked) / 1000);
    if (!asked) return;
    if (away || quiet() || !(secs >= 0 && secs <= WAITED_MOST)) write(storage, kept);
    else say(kept, { step: 'waited', on, secs });
  };
  /** Something of ours went wrong on this page: told once a day for each line of a script, and at most BROKE_MOST of them. */
  const broke = (event) => {
    const what = brokeAt(event), kept = read(storage), today = dayAt(now()), all = kept.broke?.[0] === today ? kept.broke[1] : [], here = `${pageOf(location.pathname)}__${what}`;
    if (what && !all.includes(here) && all.length < BROKE_MOST && !quiet()) say({ ...kept, broke: [today, [...all, here]] }, { step: 'broke', on, what: here });
  };
  /** Tells of `step` the first time only, and only of whoever `is(kept)`, by what their device keeps. */
  const once = (step, is) => {
    const kept = read(storage);
    if (is(kept) && !kept[step] && !quiet()) say({ ...kept, [step]: dayAt(now()) }, { step });
  };
  const usedUp = (kept) => Boolean(kept.used);   // their free reels, some time before

  // somebody, not a robot: any of these, once
  const signs = ['pointerdown', 'wheel', 'touchstart', 'keydown', 'pointermove'];
  let stayed = 0, since = null, at = null;
  const person = () => {
    for (const sign of signs) removeEventListener(sign, seen, true);
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', look);
    did('came');
    if (reel && !madeHere(reel)) did('guest');
    if (name) byLink();
    byMail();
    once('then_back', ({ used, out = used }) => out && out !== dayAt(now()));
    if (location.pathname === '/plans') { did('prices'); once('then_prices', usedUp); }
  };
  const seen = (e) => {
    if (!e.isTrusted) return;
    // a pointer says it moved as a page opens under it: it has moved once it is somewhere else
    if (e.type === 'pointermove') {
      const was = at;
      at = `${e.screenX} ${e.screenY}`;
      if (was === null || was === at) return;
    }
    person();
  };
  let timer = null;
  const look = () => {
    clearTimeout(timer);
    if (since !== null) stayed += now() - since;
    since = document.visibilityState === 'visible' ? now() : null;
    if (since !== null) timer = setTimeout(person, Math.max(0, STAYED_MS - stayed));
  };
  for (const sign of signs) addEventListener(sign, seen, { capture: true, passive: true });
  document.addEventListener('visibilitychange', look);
  look();
  did('opened');
  // what has gone wrong already (boot.js), then whatever does
  const already = globalThis.pixelreelBroke;
  globalThis.pixelreelBroke = { push: broke };
  for (const event of Array.isArray(already) ? already : []) broke(event);

  // what they press and watch, as the rest of the page says it (count, count.js) and the player does
  onCounted((name, params) => {
    if (name === 'make_step' && params.step === 'make_pressed') { did('came'); did('pressed'); if (!quiet()) write(storage, { ...read(storage), asked: now() }); }
    if (name === 'make_step' && params.step === 'next_pressed' && params.how === 'film') { did('came'); did('next'); }   // a question at the end of the front page's film
    if (name === 'make_step' && params.step === 'next_pressed' && params.how === 'idea') { did('came'); did('idea'); }   // the one ready in its box, on a phone
    if (name === 'reel_here') { facts = factsOf(params); if (params.waited && reel && madeHere(reel)) waited(); }
    if (name === 'reel_shared' && SENDS.includes(params.method)) sentOne();
    if (name === 'make_step' && params.step === 'reel_begun' && reel && madeHere(reel)) madeAgain();
    if (name === 'reel_made') once('made', ({ first }) => first?.sent);   // whom a reel brought
    if (name === 'shop') { did('came'); did(params.step); }
    if (name === 'last_free') did('used');
    if (name === 'why_stopped' && !quiet()) send({ step: 'why', why: params.why });   // what they pressed, and nothing else of them
    if (name === 'purchase') once('then_paid', usedUp);
    if (name === 'sign_up' && !quiet()) {
      const { first, links } = read(storage), by = { ...first, ...(links?.length ? { link: links.at(-1) } : {}) };
      count('site_step', { step: 'joined' });
      if (Object.keys(by).length) send({ step: 'joined', ...by });
      once('then_joined', usedUp);
    }
  });
  /** One of the site's own is played, on whichever page: what most press first. */
  const playsOurs = (name) => { if (name && !isMade(name)) { did('came'); did('ours'); } };
  for (const reel of document.querySelectorAll?.('.reel.is-playing') ?? []) playsOurs(reel.dataset.reel);   // begun before this had come, on a slow phone
  document.addEventListener('reelplay', ({ detail }) => {
    watching(detail.name, 'played', detail);
    playsOurs(detail.name);
  });
  document.addEventListener('reelquarter', ({ detail }) => watching(detail.name, WATCHED[detail.quarter], detail));
  document.addEventListener('reelend', ({ detail }) => { watching(detail.name, 'ended', detail); if (madeHere(detail.name)) { did('came'); did('watched'); } });
}
