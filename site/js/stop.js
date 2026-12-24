// The page an email's Stop these emails goes to (/stop, site/pages/stop.html), where the front door is on: one press, with nobody
// to sign in, and they are sent no more of them. Never as it opens: many offices open every link in an email, in a real browser, to
// see that it is safe, and theirs were stopped with nobody pressing anything (24 Dec 2026). The words that say whose they are come
// after the # (stopsOf, service/letters.mjs), so they are in no log, and are taken out of the address at once, and kept with this
// page for a reload before the press. door.js brings this in.
import { unreached } from './mine.js';
import { within } from './older.js';

export const STOP_SAYS = {
  done: ['Emails stopped.', 'You will still get a number when you sign in, and a note if you pay. Want the others back? Tick them in your account.'],
  gone: ['That link does not work.', 'You can stop your emails in your account.'],
  not: 'That did not work.',
  now: 'Stopping your emails...',
  again: 'Try again'
};

export async function startStop() {
  const $ = (id) => document.getElementById(id), key = $('stop-go'), account = $('stop-you'), who = location.hash.slice(1) || history.state?.who || '';
  history.replaceState({ who }, '', location.pathname);
  const say = ([title, words], { retry = false } = {}) => {
    const held = document.activeElement === key;
    $('stop-title').textContent = title;
    $('stop-says').textContent = words;
    if (retry) key.textContent = STOP_SAYS.again;
    key.hidden = !retry;
    account.hidden = retry;
    if (held && !retry) account.focus();   // the keyboard goes on from what it pressed, never from the top of the page
  };
  if (!who) { say(STOP_SAYS.gone); return; }
  let asking = false;   // a second press while the first is on its way is nothing: the key is not turned off, or the keyboard would lose it
  key.addEventListener('click', async () => {
    if (asking) return;
    asking = true;
    $('stop-title').textContent = STOP_SAYS.now;
    const res = await within(15_000, (signal) => fetch(`/account/stop?who=${encodeURIComponent(who)}`, { method: 'POST', signal })).catch(() => null);
    asking = false;
    if (res?.ok) say(STOP_SAYS.done);
    else if (res?.status === 404) say(STOP_SAYS.gone);
    else say([STOP_SAYS.not, unreached(navigator.onLine)], { retry: true });
  });
  key.hidden = false;
}
