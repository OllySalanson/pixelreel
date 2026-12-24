// An account's own page (/you, site/pages/you.html), where the front door is on: how many new reels are left, the plan (till.js,
// where there is a till), which emails they are sent, their newest reels, and signing out or closing the account. What it says of
// the numbers is on it before it is first drawn (leftHere in door.js, boot.js); who is signed in is asked for as it opens, and
// kept nowhere on the device. door.js brings this in, and gives it `door` (startDoor).
import { COMPANIES, DOOR_LOST_SAYS } from './door.js';
import { MINE_TOGETHER, mineStorage, readMine, unreached } from './mine.js';

/** How they sign in, in words: "with Google", or by the number emailed to them. */
export const waySays = (via) => (Object.hasOwn(COMPANIES, via) ? `with ${COMPANIES[via]}` : 'by email');

/** What Close account says before it is pressed again: what goes, and what does not. */
export const CLOSE_SAYS = 'Your email address goes, and the list of your reels.\nThe reels on this device stay on it.';

export function startYou(door) {
  const $ = (id) => document.getElementById(id), page = $('you-in');
  const lost = $('you-lost'), cards = $('you-cards'), says = $('you-says'), mailSays = $('mail-says');
  const out = $('you-out'), close = $('you-close'), keep = $('you-keep'), ticks = { used: $('mail-used'), news: $('mail-news') };
  // the till's part of it, where there is one: how what they pay stands, and the keys to it
  const plan = $('till') ? import('./till.js').then(({ startPlan }) => startPlan({ changed: () => door.now({ fresh: true }) })) : null;

  /** Their newest reel, a way to its own page, and how many more, as this device has them (together.js brings in the account's). */
  const reels = () => {
    const [reel, ...more] = readMine(mineStorage()), row = $('you-reels'), link = row.querySelector('a');
    if (reel) Object.assign(link, { href: `/r/${reel.id}`, textContent: reel.name || reel.title });
    row.querySelector('span').textContent = more.length ? `And ${more.length} more.` : '';
    row.hidden = !reel;
    $('you-all').hidden = !more.length;
    $('you-none').hidden = $('you-first').hidden = Boolean(reel);
  };

  /** What is said of a press is said on the line it was pressed on. */
  const sayAt = (key) => key.closest('li').firstElementChild.append(says);

  const sure = (is) => {
    sayAt(close);
    $('you-close-says').hidden = is;
    close.textContent = is ? 'Yes, close it' : 'Close account';
    if (is) close.dataset.sure = 'yes'; else delete close.dataset.sure;
    keep.hidden = !is;
    says.textContent = is ? CLOSE_SAYS : '';
    if (is) plan?.then((one) => { if (one.closing() && close.dataset.sure) says.textContent = `${one.closing()}\n${CLOSE_SAYS}`; });
  };

  const paint = (now) => {
    cards.hidden = !now;
    lost.textContent = now ? '' : unreached(navigator.onLine);
    if (!now?.signedIn) return;
    $('you-email').textContent = now.email;
    $('you-way').textContent = waySays(now.via);
    $('you-emails').hidden = Boolean(now.unchecked);
    $('you-unchecked').hidden = !now.unchecked;
    for (const [what, tick] of Object.entries(ticks)) tick.checked = Boolean(now.emails?.[what]);
    if (now.owner && !$('you-owner')) out.before(Object.assign(document.createElement('a'), { id: 'you-owner', className: 'btn btn-gold btn-small', href: '/owner', textContent: 'Your numbers' }));   // the way to the page of whoever owns the site
    reels();
    plan?.then((one) => one.show());
  };
  const look = (fresh) => door.now({ fresh }).then(paint);

  // each tick is kept as it is pressed, and put back where that could not be done
  for (const [what, tick] of Object.entries(ticks)) tick.addEventListener('change', async () => {
    tick.disabled = true;
    mailSays.textContent = '';
    const done = await fetch('/account/emails', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ [what]: tick.checked }) }).catch(() => null);
    tick.disabled = false;
    if (!done?.ok) tick.checked = !tick.checked;
    mailSays.textContent = done?.ok ? 'Saved.' : done ? DOOR_LOST_SAYS : unreached(navigator.onLine);
    tick.focus();
  });
  $('you-check').addEventListener('click', async (e) => {
    const key = e.currentTarget;
    key.disabled = true;
    mailSays.textContent = '';
    try { mailSays.textContent = await door.prove({ from: key }); } finally { key.disabled = false; }
  });

  const leave = async (closing) => {
    for (const key of [out, close, keep]) key.disabled = true;
    if (!closing) sayAt(out);
    says.textContent = 'One moment.';
    const { out: gone, said } = await door.leave({ closing });
    for (const key of [out, close, keep]) key.disabled = false;
    sure(false);
    if (!gone) { if (!closing) sayAt(out); says.textContent = said; return; }
    // the page is the way in again now: what was done is said there, and the keyboard goes to it
    $('you-out-says').textContent = said;
    page.previousElementSibling.querySelector('[data-open="account"]').focus();
  };
  out.addEventListener('click', () => leave(false));
  close.addEventListener('click', () => { if (close.dataset.sure) leave(true); else sure(true); });
  keep.addEventListener('click', () => { sure(false); close.focus(); });

  addEventListener('pixelreel-account', (e) => { if (e.detail?.signedIn) { $('you-out-says').textContent = ''; look(true); } });
  addEventListener(MINE_TOGETHER, reels);
  addEventListener('online', () => { if (cards.hidden) look(true); });
  look(false);
}
