// An account's own page (/you, site/pages/you.html), where the front door is on: how many new reels are left, the plan (till.js,
// where there is a till), which emails they are sent, their newest reels, and signing out or closing the account. What it says of
// the numbers is on it before it is first drawn (leftHere in door.js, boot.js); who is signed in is asked for as it opens, and
// kept nowhere on the device. door.js brings this in, and gives it `door` (startDoor).
import { COMPANIES, DOOR_LOST_SAYS, ELSEWHERE_SAYS } from './door.js';
import { MINE_TOGETHER, mineStorage, readMine, unreached } from './mine.js';
import { reach } from './older.js';

/** An email address to put on the page: too long for its line, it breaks after its @, and before a dot where that is not enough, not in the middle of a word. */
function addressBits(email) {
  const at = email.lastIndexOf('@') + 1, where = document.createElement('span');
  const parts = (words) => (words.match(/\.?[^.]+|\./g) ?? []).flatMap((bit, n) => (n ? [document.createElement('wbr'), bit] : [bit]));
  where.className = 'whole'; where.append(...parts(email.slice(at)));
  return [...parts(email.slice(0, at)), where];
}

/** How they sign in, in words: "with Google", or by the number emailed to them. */
export const waySays = (via) => (Object.hasOwn(COMPANIES, via) ? `with ${COMPANIES[via]}` : 'by email');

/** What closing an account does, before it is done, in two short lists. What it does to what they pay goes first (closing, till.js). */
export const CLOSE_SAYS = { goes: ['Your email address', 'The list of your reels'], stays: ['The reels on this device'] };

/** How long the question rests once asked: Close account pressed twice, as many hands do, had the second press answer it (24 Dec 2026). */
export const RESTS_MS = 700;

/** How long the lines under the first wait for how what they pay stands, before they are shown without it. */
const SETTLES_MS = 3000;

/** How many of their newest reels it names: a phone shows only the first (site.css). */
export const NEWEST = 3;

export function startYou(door) {
  const $ = (id) => document.getElementById(id), page = $('you-in');
  const lost = $('you-lost'), cards = $('you-cards'), says = $('you-says'), mailSays = $('mail-says');
  const out = $('you-out'), close = $('you-close'), yes = $('you-yes'), keep = $('you-keep'), ticks = { used: $('mail-used'), news: $('mail-news') };
  // the till's part of it, where there is one: how what they pay stands, and the keys to it
  const plan = $('till') ? import('./till.js').then(({ startPlan }) => startPlan({ changed: () => door.now({ fresh: true }) })) : null;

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

  // the question has the place of the line it was pressed on, and the keyboard goes to it, and back to the key where it is kept
  const asking = $('you-closing');
  let asked = 0;
  const sure = async (is) => {
    says.textContent = $('you-closing-says').textContent = '';
    const pays = is ? (await plan)?.closing() : null;
    $('you-in-line').hidden = is;
    asking.hidden = !is;
    if (!is) return;
    asked = performance.now();
    for (const [which, all] of [['goes', [...pays?.goes ?? [], ...CLOSE_SAYS.goes]], ['stays', CLOSE_SAYS.stays]]) $(`you-${which}`).replaceChildren(...all.map((words) => Object.assign(document.createElement('li'), { textContent: words })));
    $('you-closing-back').textContent = pays?.back ?? '';
    asking.scrollIntoView?.({ block: 'nearest' });
    $('you-closing-title').focus({ preventScroll: true });
  };

  const paint = (now) => {
    cards.hidden = !now;
    lost.textContent = now ? '' : unreached(navigator.onLine);
    if (!now?.signedIn) return;
    for (const at of [$('you-email'), document.querySelector('[data-you-email]')]) at.replaceChildren(...addressBits(now.email));
    $('you-way').textContent = waySays(now.via);
    $('you-emails').hidden = Boolean(now.unchecked);
    $('you-unchecked').hidden = !now.unchecked;
    for (const [what, tick] of Object.entries(ticks)) tick.checked = Boolean(now.emails?.[what]);
    if (now.owner && !$('you-owner')) out.before(Object.assign(document.createElement('a'), { id: 'you-owner', className: 'btn btn-gold btn-small', href: '/owner', textContent: 'Your numbers' }));   // the way to the page of whoever owns the site
    reels();
    // Every key on it answers from here on, and none moves again. Shown before that, a press on one as it came was lost: nothing heard it, or the
    // words over it came meanwhile, and it was let go of on the key above (18 of 20, 24 Dec 2026).
    const settled = () => { cards.dataset.settled = ''; }, late = setTimeout(settled, SETTLES_MS);
    Promise.resolve(plan?.then((one) => one.show())).catch(() => {}).then(() => { clearTimeout(late); settled(); });
  };
  const look = (fresh) => door.now({ fresh }).then(paint);

  // the page is the way in again now: `said` of it is there, and the keyboard goes to it. From the page's top: brought
  // to the key, a small phone had the words of a closed account that paid begin above the screen
  const wayIn = (said) => {
    $('you-out-says').textContent = said;
    page.previousElementSibling.querySelector('[data-open="account"]').focus({ preventScroll: true });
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

  const leave = async (closing) => {
    const keys = closing ? [yes, keep] : [out, close], at = closing ? $('you-closing-says') : says;
    for (const key of keys) key.disabled = true;
    at.textContent = 'One moment.';
    const { out: gone, said } = await door.leave({ closing });
    for (const key of keys) key.disabled = false;
    at.textContent = gone ? '' : said;
    if (!gone) { keys[0].focus(); return; }
    await sure(false);
    wayIn(said);
  };
  out.addEventListener('click', () => leave(false));
  close.addEventListener('click', () => sure(true));
  yes.addEventListener('click', () => { if (performance.now() - asked > RESTS_MS) leave(true); });
  keep.addEventListener('click', async () => { await sure(false); close.focus(); });

  addEventListener('pixelreel-account', (e) => { if (e.detail?.signedIn) { $('you-out-says').textContent = ''; look(true); } });
  addEventListener(MINE_TOGETHER, reels);
  addEventListener('online', () => { if (cards.hidden) look(true); });
  look(false);
}
