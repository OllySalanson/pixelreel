// An account's own page (/you, site/pages/you.html), where the front door is on: how many new reels are left, the plan (till.js,
// where there is a till), which emails they are sent, their newest reels, signing out, and the way to delete the account (delete.js). What it says of
// the numbers is on it before it is first drawn (leftHere in door.js, boot.js); who is signed in is asked for as it opens, and
// kept nowhere on the device. door.js brings this in, and gives it `door` (startDoor).
import { COMPANIES, DOOR_LOST_SAYS, ELSEWHERE_SAYS } from './door.js';
import { MINE_TOGETHER, mineStorage, readMine, unreached } from './mine.js';
import { reach } from './older.js';
import { restsOn } from './onepress.js';
import { toStop } from './stored.js';

/** An email address to put on the page: too long for its line, it breaks after its @, and before a dot where that is not enough, not in the middle of a word. */
function addressBits(email) {
  const at = email.lastIndexOf('@') + 1, where = document.createElement('span');
  const parts = (words) => (words.match(/\.?[^.]+|\./g) ?? []).flatMap((bit, n) => (n ? [document.createElement('wbr'), bit] : [bit]));
  where.className = 'whole'; where.append(...parts(email.slice(at)));
  return [...parts(email.slice(0, at)), where];
}

/** How they sign in, in words: "with Google", or by the number emailed to them. */
export const waySays = (via) => (Object.hasOwn(COMPANIES, via) ? `with ${COMPANIES[via]}` : 'by email');

/** How long the lines under the first wait for how what they pay stands, before they are shown without it. */
const SETTLES_MS = 3000;

/** What it says to somebody who pressed Stop paying where they were signed in no more: until they are, and where they came in as somebody else, for as long as that is the same sitting. */
export const TO_STOP_SAYS = { first: 'You have not stopped paying yet. Sign in, and it stops.', still: 'You have not stopped paying yet. Open this page again, and it stops.', other: 'This is another account, so nothing has stopped. Sign out, and sign in as you did before.' };
const SITTING_MS = 30 * 60_000;
/** Back from paying where nobody is signed in any more: what the plan says is out of sight until they are. */
const PAID_OUT_SAYS = 'Your payment is on its way. Sign in to see it.';

/** How many of their newest reels it names: a phone shows only the first (site.css). */
export const NEWEST = 3;

export function startYou(door) {
  const $ = (id) => document.getElementById(id);
  const lost = $('you-lost'), cards = $('you-cards'), says = $('you-says'), mailSays = $('mail-says');
  const out = $('you-out'), ticks = { used: $('mail-used'), news: $('mail-news') };
  // the till's part of it, where there is one: how what they pay stands, and the keys to it
  const plan = $('till') ? import('./till.js').then(({ startPlan }) => startPlan({ changed: (what) => { if (what) seenTo(); return door.now({ fresh: true }); }, out: (what) => signIn(what) })) : null;
  let whose = null, stopping = null, unstopped = false;   // the account this page shows, by the service's own mark for it, the stop on its way, and whether it says that they have not stopped yet
  /** Stopped, or started again, by whoever is in: their own wish to stop is done with, and what was said of it. */
  const seenTo = () => {
    if (toStop.of() === whose) toStop.done();
    if (unstopped) { unstopped = false; lost.textContent = ''; }
  };

  /** Their newest reels, each a way to its own page, as this device has them (together.js brings in the account's). */
  const reels = () => {
    const mine = readMine(mineStorage()), row = $('you-reels');
    row.replaceChildren(...mine.slice(0, NEWEST).map((reel) => {
      const item = document.createElement('li');
      item.append(Object.assign(document.createElement('a'), { href: `/r/${reel.id}`, textContent: reel.name || reel.title }));
      return item;
    }));
    row.hidden = !mine.length;
    $('you-all').hidden = mine.length < 2;
    $('you-all').textContent = `See all ${mine.length}`;
    $('you-none').hidden = $('you-first').hidden = mine.length > 0;
  };

  const paint = (now) => {
    cards.hidden = !now;
    lost.textContent = now ? '' : unreached(navigator.onLine);
    unstopped = false;
    if (!now?.signedIn) {
      if (now && toStop.of()) $('you-out-says').textContent = TO_STOP_SAYS.first;
      else if (now) plan?.then((one) => { if (one.waits()) $('you-out-says').textContent = PAID_OUT_SAYS; });
      return;
    }
    whose = now.of ?? null;
    $('you-email').replaceChildren(...addressBits(now.email));
    $('you-way').textContent = waySays(now.via);
    $('you-emails').hidden = Boolean(now.unchecked);
    $('you-unchecked').hidden = !now.unchecked;
    for (const [what, tick] of Object.entries(ticks)) tick.checked = Boolean(now.emails?.[what]);
    if (now.owner && !$('you-owner')) out.before(Object.assign(document.createElement('a'), { id: 'you-owner', className: 'btn btn-gold btn-small', href: '/owner', textContent: 'Your numbers' }));   // the way to the page of whoever owns the site
    reels();
    // Every key on it answers from here on, and none moves again. Shown before that, a press on one as it came was lost: nothing heard it, or the
    // words over it came meanwhile, and it was let go of on the key above (18 of 20, 24 Dec 2026).
    const settled = () => { cards.dataset.settled = ''; }, late = setTimeout(settled, SETTLES_MS);
    Promise.resolve(plan?.then((one) => one.show(now.of))).catch(() => {}).then(() => { clearTimeout(late); settled(); if (whose === now.of) stops(); });
  };
  // in again, by whoever pressed Stop paying where they no longer were: it stops now, without another press
  const stops = async () => {
    if (stopping) return;   // back from a company the page is drawn twice, a moment apart
    if (whose && toStop.of() === whose) {
      stopping = plan?.then((one) => one.stop());
      const done = await stopping;
      stopping = null;
      if (done) { seenTo(); return; }
      unstopped = true;
      lost.textContent = TO_STOP_SAYS.still;
      return;
    }
    if (toStop.of(SITTING_MS)) lost.textContent = TO_STOP_SAYS.other;
  };
  const look = (fresh) => door.now({ fresh }).then(paint);

  // the page is the way in again now: `said` of it is there, and the keyboard goes to it. From the page's top: brought
  // to the key, a small phone had the words of a closed account that paid begin above the screen
  const wayIn = (said) => {
    $('you-out-says').textContent = said;
    restsOn($('you-out-says'), { preventScroll: true });
    $('you-title').scrollIntoView({ block: 'start', behavior: 'instant' });
  };
  // Signed out on another device as this page stood open, nothing on it can be done any more: it said "Try again in a minute" at each tick, for
  // ever (24 Dec 2026). Asked afresh who is signed in, and where nobody is, the page is the way in: whether it is.
  const gone = async () => {
    const now = await door.now({ fresh: true });
    if (now?.signedIn !== false) return false;
    wayIn(now.elsewhere ? ELSEWHERE_SAYS.out : 'You are signed out.');
    return true;
  };
  // the same for a key of what they pay, with the way in opened over the page. Told only "Sign in first." beside Stop paying, they went on paying (24 Dec 2026)
  const signIn = async (what) => {
    const of = whose;
    if (!(await gone())) return false;
    if (what === 'stop' && of) { toStop.keep(of); $('you-out-says').textContent = TO_STOP_SAYS.first; }
    door.signUp('', { from: $('you-out-says').parentElement.querySelector('[data-open]'), said: what === 'stop' ? TO_STOP_SAYS.first : 'You are signed out. Sign in first.' });
    return true;
  };

  // each tick is kept as it is pressed, and put back where that could not be done
  for (const [what, tick] of Object.entries(ticks)) tick.addEventListener('change', async () => {
    tick.disabled = true;
    mailSays.textContent = '';
    const done = await reach('/account/emails', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ [what]: tick.checked }) }).catch(() => null);
    tick.disabled = false;
    if (!done?.ok) tick.checked = !tick.checked;
    if (done?.status === 401 && await gone()) return;
    mailSays.textContent = done?.ok ? 'Saved.' : done ? DOOR_LOST_SAYS : unreached(navigator.onLine);
    tick.focus();
  });
  $('you-check').addEventListener('click', async (e) => {
    const key = e.currentTarget;
    key.disabled = true;
    mailSays.textContent = '';
    try {
      const said = await door.prove({ from: key });
      if (!said || !(await gone())) mailSays.textContent = said;
    } finally { key.disabled = false; }
  });

  out.addEventListener('click', async () => {
    out.disabled = true;
    says.textContent = 'One moment.';
    const { out: gone, said } = await door.leave();
    out.disabled = false;
    says.textContent = gone ? '' : said;
    if (gone) wayIn(said); else out.focus();
  });

  addEventListener('pixelreel-account', (e) => { if (e.detail?.signedIn) { $('you-out-says').textContent = ''; look(true); } });
  addEventListener(MINE_TOGETHER, reels);
  addEventListener('online', () => { if (cards.hidden) look(true); else if (whose) plan?.then((one) => { if (!one.known()) look(true); }); });
  look(false);
}
