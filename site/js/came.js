// The site's own count of people, for its owner's page (service/numbers.mjs, /owner): how many came, pressed Make it, and watched what
// they made. On only where the service has an owner to tell (<html data-came>). A device keeps the last day it did each thing, and tells
// the service only how many days ago that was, so nobody is counted twice and nothing says who anybody is. Nobody who asks not to be
// tracked is counted, nor who chose Off in Easier reading (count.js), nor a browser a program works, nor the owner's own.
//
// A robot opens a page and does nothing, so somebody came once they moved, scrolled, pressed or typed, or stayed ten seconds with
// the page in front of them.
//
// Where the law wants somebody asked before a device keeps a thing only for counting (ASK_FIRST, count.js), nothing is kept, so nobody
// is counted.
import { ASK_FIRST, countedOff, mayCount, OURS } from './count.js';
import { mineStorage, readMine } from './mine.js';
import { currentPlace } from './place.js';

/** Where a device keeps the last day it did each thing: { opened, came, pressed, watched }, each a day. */
export const CAME = 'pixelreel-came';

/** A gap as long as this or longer, or never before (GAP_MOST, numbers.mjs). */
const MOST = 30;
/** How long somebody is there, with the page in front, before staying says that they are a person. */
const STAYED_MS = 10_000;

const dayAt = (at) => new Date(at).toISOString().slice(0, 10);

/** How many days before `today` a device last did a thing, `last` a day: 0 for today, and MOST for so long ago as never. */
export function gapOf(last, today) {
  const days = Math.round((Date.parse(today) - Date.parse(last)) / 86_400_000);
  return days >= 0 && days < MOST ? days : MOST;
}

/** The sites somebody may come from, by name (FROM, numbers.mjs), the first that fits: nothing else of an address is ever sent. */
const SITES = [
  ['google', /(^|\.)google\.[a-z.]+$|^com\.google\.android/], ['search', /(^|\.)(bing|duckduckgo|yahoo|ecosia|brave|qwant|startpage|yandex|baidu)\.[a-z.]+$/],
  ['facebook', /(^|\.)(facebook|fb)\.(com|me)$/], ['instagram', /(^|\.)instagram\.com$/], ['reddit', /(^|\.)reddit\.com$|^com\.reddit/], ['x', /(^|\.)(twitter|x)\.com$|^t\.co$/],
  ['linkedin', /(^|\.)linkedin\.com$|^lnkd\.in$/], ['youtube', /(^|\.)(youtube\.com|youtu\.be)$/], ['tiktok', /(^|\.)tiktok\.com$/], ['whatsapp', /(^|\.)whatsapp\.(com|net)$|^wa\.me$/],
  ['claude', /(^|\.)(claude\.(ai|com)|anthropic\.com)$/], ['chatgpt', /(^|\.)(chatgpt|openai)\.com$/], ['github', /(^|\.)github\.(com|io)$/]
];

/** Where somebody was before they came, in one of the words FROM has (numbers.mjs): by the page they came from (`referrer`), a campaign's utm_source, or a reel's page they were sent. */
export function fromOf({ referrer = '', href }) {
  const here = new URL(href), named = (here.searchParams.get('utm_source') ?? '').toLowerCase();
  let host = '';
  try { host = new URL(referrer).hostname; } catch { /* they came straight here, or it is not said */ }
  if (host === here.hostname) host = '';
  const site = SITES.find(([name, fits]) => name === named || (host && fits.test(host)))?.[0];
  if (site) return site;
  if (/^\/r\//.test(here.pathname)) return 'reel';
  return host || named ? 'site' : 'straight';
}

const read = (storage) => { try { return JSON.parse(storage.getItem(CAME)) ?? {}; } catch { return {}; } };
/** Keeps them. True if they are kept, which some browsers only seem to do. */
const write = (storage, kept) => { const said = JSON.stringify(kept); try { storage.setItem(CAME, said); return storage.getItem(CAME) === said; } catch { return false; } };

/** Counts this page, and what is done on it. `tell` sends one thing to the service; `now` is for a test. */
export function startCame({ storage = mineStorage(), now = () => Date.now(), tell = null } = {}) {
  if (!storage || navigator.webdriver || ASK_FIRST.includes(currentPlace(storage)) || !mayCount({ gpc: navigator.globalPrivacyControl === true, dnt: navigator.doNotTrack ?? globalThis.doNotTrack })) return;
  const send = tell ?? ((given) => fetch('/came', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(given) }).catch(() => { /* not counted */ }));
  const from = fromOf({ referrer: document.referrer, href: location.href });

  const did = (step) => {
    const kept = read(storage), today = dayAt(now()), gap = gapOf(kept[step], today);
    if (gap === 0 || countedOff() || storage.getItem(OURS)) return;
    // a browser that keeps nothing would be somebody new on every page
    if (write(storage, { ...kept, [step]: today })) send({ step, gap, ...(step === 'came' ? { from } : {}) });
  };

  // somebody, not a robot: any of these, once
  const signs = ['pointerdown', 'wheel', 'touchstart', 'keydown', 'pointermove'];
  let stayed = 0, since = null, at = null;
  const person = () => {
    for (const sign of signs) removeEventListener(sign, seen, true);
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', look);
    did('came');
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

  // what they press and watch, as the rest of the page says it (count, count.js) and the player does
  document.addEventListener('counted', ({ detail: { name, params } }) => {
    if (name === 'make_step' && params.step === 'make_pressed') { did('came'); did('pressed'); }
  });
  document.addEventListener('reelend', ({ detail }) => { if (readMine(mineStorage()).some((reel) => reel.id === detail.name && reel.key)) { did('came'); did('watched'); } });
}
