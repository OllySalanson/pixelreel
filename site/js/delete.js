// The page an account is deleted on (/account/delete, site/pages/delete.html), where the front door is on. What goes stands in a skip,
// and what stays on a ledge: a tick puts the reels they made in the skip too. It was three steps to another page, which called it closing,
// and said only under them that the reels stay (24 Dec 2026). door.js brings this in, and gives it `door` (startDoor).
import { notDoneSays, OUT_SAYS, UNSURE_SAYS } from './door.js';
import { forgetReel } from './kept.js';
import { deleteMine, MINE_TOGETHER, mineStorage, readAway, readMine, readWith, unreached } from './mine.js';
import { reach } from './older.js';
import { sameAgain, SHAKY_PX } from './onepress.js';
import { toClose } from './stored.js';

/** How many reels are deleted at once. */
const AT_ONCE = 4;
/** How long the key waits for whose account it is, and what they pay, before it is shown without. */
const SETTLES_MS = 3000;

/** "reel" or "4 reels", as they follow "your". */
export const many = (n) => (n === 1 ? 'reel' : `${n} reels`);
/** What deleting the account does to what they pay, by how that stands (`pay.state`, Till.shown); not known, what it would. */
export const PAY_SAYS = { on: 'Nothing more will be taken. The month you paid for ends.', late: 'Nothing more will be taken.', ends: 'The month you paid for ends.', unknown: 'If you pay, nothing more will be taken, and the month you paid for ends.' };
/**
 * What is said of the reels, beside the tick that says whether they go. One that showed who to ring is on no list (AWAY in mine.js), goes with the rest, and is told of in the same words whether
 * there is one or not, or this page would tell whoever has the tablet that there is: it stayed up, unsaid, after "delete my reels too" (25 Dec 2026). So with none listed (`n` 0) the tick is there too.
 */
export const staySays = (n, too) => (too
  ? `${n === 1 ? 'Its link stops' : 'Their links stop'} working at once${n ? ', and so do any made here that are not in Your reels' : ''}. Our spare copy goes in 7 days.`
  : `Not ticked, ${n === 1 ? 'it stays' : n ? 'they stay' : 'any you made stay'} up: anybody with ${n === 1 ? 'its' : 'a'} link can still watch.`);
/** What is said over the answers while the reels their account has are not on this device: deleted now, nobody has the way to delete them. */
export const UNLISTED_SAYS = 'The list of your reels did not load. Delete your account now, and any you made stay up, with no way for you to delete them.';
/** What is said of money where deleting an account got no answer, and it has gone: what they paid ended before it did. */
const UNHEARD_SAYS = { paid: 'Nothing more will be taken.', unknown: 'If you paid, nothing more will be taken.' };
/** The question, which says again what becomes of the reels. */
export const sureSays = (n, too) => (too ? `Delete your account and ${n ? `your ${many(n)}` : 'any reels made here'}?` : n ? `Delete your account, and leave your ${many(n)} up?` : 'Delete your account?');
/** Said once it is done, where they asked for their reels to go and none was listed. */
const ANY_SAYS = ' Any reels made here are deleted too. Our spare copy goes in 7 days.';

export function startLeaving(door, { clock = () => performance.now(), forget = forgetReel, ask = (...how) => fetch(...how) } = {}) {
  const $ = (id) => document.getElementById(id), page = $('leaving'), part = $('leave-in'), says = $('leave-says');
  const first = $('leave-first'), question = $('leave-ask'), too = $('leave-too'), go = $('leave-go'), yes = $('leave-yes'), no = $('leave-no'), reel = $('leave-reel');
  let asked = 0, pressed = null, busy = false, pay = null, back = '', whose = null;

  /** The reels on their list that they made: one they were only sent is not theirs to delete. */
  const theirs = () => readMine(mineStorage()).filter(({ key }) => key);
  /** And those on no list, which go with them and are never counted in what is said. */
  const away = (listed) => readAway(mineStorage()).filter(({ id }) => !listed.some((one) => one.id === id));

  /** Whether the list of their reels has not come to this device. */
  const unlisted = () => Boolean(whose) && readWith(mineStorage()).of !== whose;
  const money = () => [[unlisted() ? UNLISTED_SAYS : '', pay ? PAY_SAYS[pay.state] ?? '' : pay === undefined ? PAY_SAYS.unknown : ''].filter(Boolean).join(' '), back];

  const paint = () => {
    const n = theirs().length, none = !n && unlisted(), all = too.checked && !none;   // a list that did not come cannot be deleted from here: UNLISTED_SAYS
    if (!question.hidden) [$('leave-pay').textContent, $('leave-back').textContent] = money();
    $('leave-reels').hidden = none;
    $('leave-named').textContent = n ? `Your ${many(n)}` : 'Any reels you made';
    $('leave-which').textContent = `Delete ${n ? `my ${many(n)}` : 'any reels made here'} too`;
    $('leave-stay').textContent = staySays(n, all);
    $('leave-sure').textContent = sureSays(n, all);
    yes.textContent = all ? 'Yes, delete it all' : 'Yes, delete it';
    const into = $(all ? 'leave-goes' : 'leave-stays');
    if (reel.parentElement === into) return;
    if (all) into.append(reel); else into.replaceChildren(reel, ...into.children);
    reel.classList.add('is-in');
  };
  too.addEventListener('change', paint);

  /** The question, in the place of the key that asks it, or that key again. The keyboard goes to the question, never to its answer. */
  const sure = (is) => {
    asked = clock();
    first.hidden = is;
    question.hidden = !is;
    says.textContent = '';
    if (is) [$('leave-pay').textContent, $('leave-back').textContent] = money();
    (is ? $('leave-sure') : go).focus({ preventScroll: true });
    (is ? question : go).scrollIntoView?.({ block: 'nearest' });   // both answers in sight
  };
  go.addEventListener('click', (e) => { pressed = e; sure(true); });
  no.addEventListener('click', () => { if (!busy) sure(false); });

  /** Deletes every reel of theirs, a few at a time: how many on the list went, and what is said of the first that did not. */
  const reels = async () => {
    const list = theirs(), waiting = [...list, ...away(list)], failed = [];
    let went = 0;
    const next = async () => {
      for (let one = waiting.shift(); one; one = waiting.shift()) {
        const how = await deleteMine(mineStorage(), one, { ask });
        if (how === 'deleted' || how === 'gone') {
          if (list.includes(one)) went++;
          await forget(one.id).catch(() => {});   // and any copy kept here to play with no internet
          if (list.length > 1 && went) says.textContent = `One moment. ${went} of ${list.length} reels gone.`;
        } else { failed.push(how); waiting.length = 0; }
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, next));
    return { went, left: list.length - went, why: failed[0] };
  };

  /** It is done: what went is said at the top of the page, where the keyboard goes, and the lorry has the skip. */
  const gone = (went, left, { said, back: until = '' }, any = false) => {
    page.dataset.gone = '';
    says.textContent = '';
    $('leave-title').textContent = 'It is gone.';
    const lead = $('leave-lead'), one = went === 1;
    lead.textContent = said;   // one that paid is told what becomes of that, as they can look no more (closedSays, till.js)
    if (went) lead.append(` Your ${many(went)} ${one ? 'is' : 'are'} deleted too. ${one ? 'Its link no longer works' : 'Their links no longer work'}. Our spare copy goes in 7 days.`);
    else if (left) lead.append(` Your ${many(left)} ${left === 1 ? 'is' : 'are'} still up. Want ${left === 1 ? 'it' : 'them'} gone too? Go to `, Object.assign(document.createElement('a'), { href: '/yours', textContent: 'Your reels' }), '.');
    else if (any) lead.append(ANY_SAYS);
    if (until) lead.append(' ', Object.assign(document.createElement('span'), { className: 'tip-money', textContent: until }));
    $('leave-title').focus({ preventScroll: true });
    page.scrollIntoView({ block: 'start', behavior: 'instant' });
  };

  /** `done` (Door.leave), where no answer came and the account has gone, with what is so of their money. */
  const unheard = (done) => ({ ...done, said: [pay ? UNHEARD_SAYS.paid : pay === undefined ? UNHEARD_SAYS.unknown : '', done.said].filter(Boolean).join(' '), back });

  yes.addEventListener('click', async (e) => {
    if (busy || sameAgain(e, pressed, clock() - asked, SHAKY_PX)) return;   // a double tap on the key that asks: on a laptop with the biggest letters this one opens under the finger
    busy = true;
    for (const key of [yes, no]) key.disabled = true;
    says.textContent = 'One moment.';
    // the reels first: once the account is gone, one that would not go is on this device's list alone
    const all = too.checked && (theirs().length > 0 || !unlisted()), { went, left, why } = all ? await reels() : { went: 0, left: theirs().length };
    const done = why ? null : await door.leave({ closing: true });
    busy = false;
    for (const key of [yes, no]) key.disabled = false;
    if (done?.closed) { if (!all) paint(); gone(went, all ? 0 : left, done.unheard ? unheard(done) : done, all); return; }
    sure(false);
    paint();
    const so = went ? `${went === 1 ? 'One reel is' : `${went} reels are`} gone. ` : '';
    // with none on the list still up, it is one on no list that would not go: what the account itself would be answered with is said, or whoever has the tablet, its signal turned off, learns that there is one
    says.textContent = left && why ? `${so}${left === 1 ? 'One reel' : `${left} reels`} would not go, so your account is still here. ${why === 'unreached' ? unreached(navigator.onLine) : 'Try again in a minute.'}`
      : `${so}${done?.said ?? (why === 'unreached' ? UNSURE_SAYS : notDoneSays('failed', { closing: true }))}`;
  });

  /** What they pay, and until when they may have it back, in words (`back`); null where it could not be asked. */
  const paying = async () => {
    const { ok, answer } = await reach('/account/plans', { cache: 'no-store' }).catch(() => ({}));
    return ok ? { ...answer, back: answer.pay ? await import('./till.js').then(({ backSays }) => backSays(answer.pay, undefined, { closing: true }).trim(), () => '') : '' } : null;
  };

  /** Asks for the list of their reels again, and draws the page once it has come. */
  const listed = (of) => import('./together.js').then(({ startTogether }) => startTogether(of)).catch(() => {}).then(() => { if (!busy && !('gone' in page.dataset)) paint(); });

  /** Who is signed in, as the page opens and whenever that changes; `pay` is what they pay, null for nothing, and undefined where it could not be asked. */
  const look = async (fresh) => {
    const late = setTimeout(() => { part.dataset.ready = ''; }, SETTLES_MS);
    const [first, plans] = await Promise.all([door.now({ fresh }), 'till' in page.dataset ? paying() : { pay: null }]);
    // a device that found out on another page is not asked again who is in, and Yes was pressed here
    const now = first && !first.signedIn && !first.closed && toClose.of() ? await door.now({ fresh: true }) ?? first : first;
    clearTimeout(late);
    if (busy || 'gone' in page.dataset) return;
    // Yes was pressed here, and the account went without an answer: said now, and not that they are signed out
    if (now?.closed && toClose.of() === now.closed) {
      toClose.done();
      if (!plans?.pay && !pay) pay = 'till' in page.dataset ? undefined : null;
      paint();
      gone(0, theirs().length, unheard({ said: OUT_SAYS.close }));
      return;
    }
    whose = now?.signedIn ? now.of ?? null : null;
    if (unlisted()) await Promise.race([listed(whose), new Promise((done) => setTimeout(done, SETTLES_MS))]);
    if (busy || 'gone' in page.dataset) return;
    part.hidden = !now?.signedIn && document.documentElement.dataset.account !== 'in';
    pay = plans ? plans.pay ?? null : undefined;
    back = plans?.back ?? '';
    paint();
    part.dataset.ready = '';
    if (!now) says.textContent = unreached(navigator.onLine);
  };
  addEventListener('pixelreel-account', (e) => { if (!busy) look(true).then(() => { if (e.detail?.signedIn && !part.hidden && question.hidden) go.focus({ preventScroll: true }); }); });
  addEventListener(MINE_TOGETHER, () => { if (!busy && !('gone' in page.dataset)) paint(); });
  addEventListener('online', () => { if (says.textContent || unlisted()) { says.textContent = ''; look(true); } });
  return look(false);
}
