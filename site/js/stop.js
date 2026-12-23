// The page an email's Stop these emails goes to (/stop, site/pages/stop.html), where the front door is on: whoever opens it is
// sent no more of them, with nothing else to press and nobody to sign in. The words that say whose they are come after the #
// (stopsOf, service/letters.mjs), so they are in no log, and are taken out of the address at once. door.js brings this in.
import { unreached } from './mine.js';

export const STOP_SAYS = {
  done: ['Emails stopped.', 'You will still get a number when you sign in, and a note if you pay. Want the others back? Tick them in your account.'],
  gone: ['That link does not work.', 'You can stop your emails in your account.'],
  not: 'That did not work.'
};

export async function startStop() {
  const $ = (id) => document.getElementById(id), again = $('stop-again'), who = location.hash.slice(1);
  history.replaceState(null, '', location.pathname);
  const say = ([title, words], { retry = false } = {}) => {
    $('stop-title').textContent = title;
    $('stop-says').textContent = words;
    again.hidden = !retry;
    $('stop-you').hidden = retry;
  };
  const stop = async () => {
    again.disabled = true;
    const res = await fetch(`/account/stop?who=${encodeURIComponent(who)}`, { method: 'POST', signal: AbortSignal.timeout(15_000) }).catch(() => null);
    again.disabled = false;
    if (res?.ok) say(STOP_SAYS.done);
    else if (res?.status === 404) say(STOP_SAYS.gone);
    else say([STOP_SAYS.not, unreached(navigator.onLine)], { retry: true });
  };
  again.addEventListener('click', stop);
  await stop();
}
