// The page a shared reel is watched on (/r/<id>): asks the service for the reel, waits with
// Reelie while Claude is still writing it or Peter is still recording it, saying which and
// how far along, Reelie drawing its pictures as they come (making.js), then hands it to the
// player, which plays it by itself if it was asked for here or on the page before and someone
// is at the page (otherwise it waits with its Play, and a soft chime).
import { calm, onComfortChange } from './calm.js';
import { checkedOf, checkedParts } from './checked.js';
import { callsNow, helpLines, helpSaid, OFFICIAL_SAYS, officialName, ringHref, rungAlready } from './official.js';
import { paperLines } from './onpaper.js';
import { reelie } from './landscape.js';
import { aboutReel, count, firstTime, forgetCounted, mention } from './count.js';
import { leftMeanwhile } from './leave.js';
import { awayMine, deleteMine, forgetMine, keepAway, keyHeaders, madeHere, MINE_TOGETHER, mineStorage, openedMine, putAway, readAway, rememberMine, startAway, takeKey, unreached, updateMine, WRITING_TITLE } from './mine.js';
import { askedBeside, askedFor, askedHere, failedSays, forgetAsked, helpHere, keepHelp, keepWanted, ownHere, PAUSED_HREF, pausedLink, TRY_AGAIN, readyHref, readyRequest, rememberTried, saidFor, sayWithReady, settleAsked, startNotes, startOwn, stopAsked, takeWanted, triedHere, waitSide } from './notes.js';
import { keepLast, sayJoined, sayPlans, SIGN_UP_SAYS, startDoor, STILL_SAYS, throughDoor, TICK_SAYS } from './door.js';
import { startSendIt } from './sendit.js';
import { currentPlace, placeHeaders } from './place.js';
import { saidIn, sayIn } from './says.js';
import { asker, reach } from './older.js';
import { deviceStorage, tabStorage } from './stored.js';
import { alsoOf, emergencyNumber, grownOf, noteUrgent, sayUrgent, urgentOf } from './urgent.js';
import { refusalSays } from './given.js';
import { startWebsite } from './website.js';
import { startLines } from './line.js';
import { startSlips } from './slip.js';
import { BOW_LASTS, castOf, paintBow, reelieHome } from './bow.js';
import { letterEnd } from './letterend.js';
import { lastStrip } from './laststrip.js';
import { windUpThen } from './windup.js';
import { askFirst } from './guess.js';
import { pictureFor } from './nextup.js';
import { startCast } from './cast.js';
import { drawersOf, Easel, paintMaking, thingsOf } from './making.js';
import { drawnAs, NOBODY, readYou, youAs } from './looks.js';
import { startWhich } from './which.js';
import { sad } from './gentle.js';
import { MAYBE_MS, Moment, paintQuiet } from './quiet.js';
import { alsoIn, goesUnder, grownUpTells, PROMISED, promiseOnly, troubleIn } from './trouble.js';
import { MAYBE_UNDER, sayAgain, sayMaybe, sayTrouble, sayUrgentToo } from './trouble-lines.js';
import { DEBTS } from './debts.js';
import { fitCanvas, PRESSED, ReelPlayer } from './player.js';
import { askAgainIn, askedToPlay, askToPlay, CANNOT_PLAY, endOf, LONG_NAME, readable, readReel, readyWords, showOf, steadyReady, stepOf, tellUnheard, waitingFor, wholeSentences, youIn } from './reels.js';
import { createKit, H, W } from '../../src/kit.js';
import { INTRO } from '../../src/reel.js';
import { LANG_CODES } from '../../src/words.js';
import { readNarrator } from './voice.js';


const HEARS_MS = [2500, 9000, 20_000, 30_000, 45_000, 60_000, 90_000];   // and, while a film plays that nobody has said yet what it is about, when to ask again
const DONE_MS = 1400;    // how long the bar under the picture shows the making done, filled to its end, before it goes
/** Who can watch a reel and how long it stays, as whoever made it is told; anybody else reads what reel.html says. */
const MINE_KEPT = ['Only people you send its link to can watch.', 'It stays until you delete it.'];
const GONE_SAYS = 'This reel has gone: whoever made it has deleted it.';
const GONE_MS = 1500;    // how long a reel's page says it is deleted before it gives way to the front one
const GOING_MS = 600;    // and how long it takes to go (site.css)
const SKIM_MS = 1200;    // how long the end has to have been there before Next goes on from it

/**
 * How far the making has got, in gold along the bar under the picture: a layer over the player's
 * own bar, as the player's starts empty when the reel opens, and it emptied in a moment as if the
 * making had gone backwards (round 45). Once the reel can be played, `done` fills it to its end
 * and then lets it go, leaving the player's bar marked with the scenes; at once if it showed
 * nothing (the reel was made when the page opened), or when the reel plays.
 */
export function madeBar(seek) {
  const bar = seek.ownerDocument.createElement('div');
  bar.className = 'reel-seek-made';
  seek.append(bar);
  let part = 0, going = null;
  const gone = () => { clearTimeout(going); bar.remove(); };
  return {
    show(now) {
      part = now;
      bar.style.width = `${Math.round(part * 1000) / 10}%`;
    },
    done() {
      if (!part || !bar.isConnected) return gone();
      bar.style.width = '100%';
      going = setTimeout(() => { bar.classList.add('is-going'); going = setTimeout(gone, GOING_MS); }, DONE_MS);
    },
    gone
  };
}

/** How long after a reel is ready somebody may come back to its page, in ms, and have it start by itself. Later than that they have come for something else, or are somebody else. */
export const BACK_MS = 5 * 60_000;

/** Does `fn` now if the page is in view, or as soon as it is: a reel does not start by itself in a tab nobody is looking at. */
function whenSeen(fn) {
  if (!document.hidden) { fn(); return; }
  const seen = () => {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', seen);
    fn();
  };
  document.addEventListener('visibilitychange', seen);
}

/**
 * How long since the page was last pressed, scrolled or typed in, for a reel to start by itself: no longer, and nobody is watching.
 * A minute: the wait says "about half a minute", and at 20 seconds a visitor who sat and waited as told was asked to press
 * Play for a reel that took 35 (flow round, 16 Dec 2026, Tia). One still left alone for longer waits with its Play and a chime.
 */
export const WATCHED_MS = 60000;

/** What a reel's page says to a member who asked for their logo in it and has not chosen one yet (cannotOf in service/ending.mjs). */
export const ADD_LOGO = 'Your logo is not in it yet. Choose it under Your name and logo in your account, and your next reel ends with it.';

/** What it says, to whoever made it, of each thing asked for that was not done (cannotSays). */
const CANNOT_SAYS = {
  addlogo: ADD_LOGO,
  photo: 'We cannot show a picture of your own in a reel yet. We draw them all.',
  music: 'We cannot put music in a reel yet.',
  ownvoice: 'We cannot use your own voice yet. The voice key on the home page has ours.',
  long: 'We cannot make a reel that long yet. None is over four minutes.',
  language: 'We cannot make reels in the language you asked for yet.',
  voice: 'We cannot choose a voice from what you asked for. The voice key on the home page does.'
};
/**
 * The words for `cannot` (play.cannot), or null for a logo, whose words the page comes with. A language's name is one they may have asked for,
 * or may have been telling us their letter is in: how to have the reel in it (wishIn in service/wishes.mjs).
 */
export function cannotSays(cannot) {
  if (cannot === 'logo') return null;
  if (CANNOT_SAYS[cannot]) return CANNOT_SAYS[cannot];
  const named = cannot[0].toUpperCase() + cannot.slice(1);
  return `For this reel in ${named}, type "in ${named} please" in the box on this page.`;
}

/**
 * What the page says when Stop did not work, in the wait's words while it is shown: each no longer than what the wait says
 * while it writes, so the line kept free under them for Stop stays free (.reel-stop in site.css).
 */
/**
 * What the gold button says over the name of the reel kept ready that it plays, on the page of a reel no one could make
 * (playInstead): that it is another reel than the one asked for, which a fresh marker's Maureen asked of "Watch one that is
 * ready" over How does a plane stay up?, having asked how planes land in fog (flow round, 16 Dec 2026).
 */
export const INSTEAD_LINK = 'Watch this one instead';

/**
 * The questions the end of a reel somebody was sent offers to tap, one for each of the service's places (`next`, nextQuestions in
 * service/next.mjs): the first of each this device has had no reel of (`tried`), and never the same one twice. [{ on, question }].
 */
export function nextOf(next, tried = []) {
  const picked = [];
  for (const place of Array.isArray(next) ? next : []) {
    const question = (Array.isArray(place?.questions) ? place.questions : []).find((one) => typeof one === 'string' && !tried.includes(one) && !picked.some((had) => had.question === one));
    if (question) picked.push({ on: place.on === 'same' ? 'same' : 'other', question });
  }
  return picked;
}

/** What the end of a reel somebody was sent says over its questions to tap, and its way to the box under them. */
export const NEXT_SAYS = { title: 'Your turn.', own: 'Ask my own' };

/**
 * Whether the end of a reel may leave Send it to the one under the reel (`box`, where it is on a screen `width` by `height`):
 * only on a phone (narrower than 40rem, as site.css has it), out of a full screen (`full`, which covers it, or it is not
 * shown), and with its words whole on the screen, which end three quarters of the way down it. On a short phone, waited on
 * from the first, the room kept under the picture for a long name while Claude wrote (LONG_NAME) leaves its foot under the
 * screen's, 10 pixels at 375 x 667: as a page goes on under its foot, it is plainly there.
 */
export function sendInSight(box, { width, height, full = false }) {
  return width < 40 * 16 && !full && box.top >= 0 && box.top + (box.bottom - box.top) * 3 / 4 <= height;
}

export const STOP_SAYS = { offline: 'You are not online. Try again.', unreached: 'That did not reach Pixel Reel.', failed: 'That did not work. Try again.' };

/** Whether someone was at the page lately: pressed, scrolled or typed in it in the last WATCHED_MS (or opened it then). */
export function watched(touched, now) {
  return now - touched < WATCHED_MS;
}

/** What the reel being made is called under its picture until Claude names it, for whoever asked for it here. */
const MAKING = 'Making your reel';

/**
 * A soft chime, two quiet notes going up, for a reel that is ready while nobody is at the page: it waits with its Play
 * instead of talking to an empty room (Sam was at the sink and came back to two thirds of it gone), and the chime says so.
 * Heard only where the browser lets the page make a sound by now, as the reel itself would have, and never with the sound turned off.
 */
export function chime(Context = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  if (!Context || globalThis.document?.documentElement.dataset.sound === 'off') return;
  try {
    const sound = new Context(), at = sound.currentTime + 0.05;
    sound.resume?.()?.catch?.(() => {});
    for (const [hz, after] of [[660, 0], [990, 0.18]]) {
      const note = sound.createOscillator(), loud = sound.createGain();
      note.type = 'sine';
      note.frequency.value = hz;
      loud.gain.setValueAtTime(0.0001, at + after);
      loud.gain.exponentialRampToValueAtTime(0.12, at + after + 0.02);
      loud.gain.exponentialRampToValueAtTime(0.0001, at + after + 0.9);
      note.connect(loud).connect(sound.destination);
      note.start(at + after);
      note.stop(at + after + 1);
    }
    setTimeout(() => sound.close?.()?.catch?.(() => {}), 1500);
  } catch { /* no chime: the page says Ready, and the tab does */ }
}

export function startWatching() {
  const holder = document.getElementById('watch');
  if (!holder) return;
  const id = holder.dataset.watch, root = holder.querySelector('.reel');
  const player = new ReelPlayer(root), says = document.getElementById('watch-says');
  player.takePageKeys();   // the page is this reel's: Space plays it wherever the keyboard is
  const big = root.querySelector('.reel-big'), words = root.querySelector('.reel-words p');
  const heading = document.getElementById('watch-title'), name = root.querySelector('.reel-title');
  const mine = mineStorage();
  // Make it was pressed for it a moment ago, on the page before (the box), or its poster was (Your reels): that press
  // asked for the reel, as a press on an example's poster plays it over the home page, so it plays as it comes, with no
  // second Play to find, where the browser lets a sound start so (it is asked now, while the reel is fetched): after a
  // press on the page before, in most browsers. Where it does not, or the page was opened any other way, it waits for
  // Play as ever: nothing makes a sound that was not asked for.
  let pressed = false;
  try { pressed = askedToPlay(sessionStorage, id); } catch { /* a browser that keeps nothing */ }
  const mayPlay = pressed ? player.soundAllowed() : Promise.resolve(false);
  let may = false;
  mayPlay.then((yes) => { if (yes) may = true; });
  // Safari lets a page make a sound only after a press on that page: any press here while the reel it asked for is made
  // (a reader taps, scrolls the box into view, turns the big letters up) lets it play by itself, sound and all, after all
  const woken = () => {
    if (!waiting || !pressed || may) return;
    player.unlock();
    may = true;
  };
  for (const kind of ['click', 'keydown']) addEventListener(kind, woken, true);
  // when the page was last pressed, scrolled or typed in, or opened: a reel made while nobody is at it does not start by itself
  let touched = performance.now();
  // When the page last went out of sight, till somebody has pressed something on it since: a phone locked while a reel about somebody's own trouble was made read it out as soon as it
  // was next unlocked, hours on, whoever was holding it (25 Dec 2026). So it starts by itself only soon after (BACK_MS), and only one known to be nobody's own trouble. By the time of
  // day, as the page's own clock may stand still while the phone sleeps; and asked as it would start, not only while the page is hidden, as a page on a locked phone does nothing at all:
  // it finds its reel ready once it is unlocked
  let left = document.hidden ? Date.now() : null;
  document.addEventListener('visibilitychange', () => { if (document.hidden) left = Date.now(); });
  const returns = () => left === null || (Date.now() - left < BACK_MS && moment.returns);
  // (a page can scroll by itself, so that says nothing of who is there)
  const cameAt = touched, touch = (e) => { touched = performance.now(); if (!document.hidden && e.type !== 'scroll') left = null; };
  for (const kind of ['pointerdown', 'keydown', 'wheel', 'scroll', 'input']) addEventListener(kind, touch, { capture: true, passive: true });
  // boot.js kept the big Play out of sight for that moment: it is back as soon as the reel will not start by itself
  const unasked = () => { delete document.documentElement.dataset.asked; };
  mayPlay.then((may) => { if (!may) unasked(); });
  // a reel the Pixel Reel button began comes with its key after the "#": kept with the list, and gone from the address, which may be shared
  if (/(^#|&)key=/.test(location.hash)) {
    if (takeKey(mine, { id, title: heading.textContent }, location.hash)) count('make_step', { step: 'reel_begun', from: 'button' });
    history.replaceState(history.state, '', location.pathname + location.search);
  }
  // whoever made this reel has one of their own already: "Want one of your own?" is for whoever they send it to, and so is
  // what the reel's end offers. There whoever made it is offered to send it on, and whoever was sent it to make one of their
  // own (round 57: sent a reel, Jo was offered only to send it on, as the gold button under it did too)
  const maker = Boolean(madeHere(mine, id));
  if (maker) document.getElementById('own')?.setAttribute('hidden', '');
  for (const offer of holder.querySelectorAll(maker ? '.reel-end [data-own]' : '.reel-end :is([data-send], [data-another], [data-cast-watch], #cast)')) offer.remove();
  // what was asked in this tab sounds like an emergency (urgent.js): 999 over the reel, while it is made and after. What the rules
  // were not sure of is said only once there will be no reel, as its writer judges that better (sayAbove)
  let urgent = null;
  const said = saidFor(tabStorage(), id);   // what it was asked, for the panel beside it while there is nothing to play
  try { urgent = urgentOf(sessionStorage, id); } catch { /* a browser that keeps nothing: the reel says it itself */ }
  // and where it is somebody's own trouble, who to ring stands there instead, first and from the first moment, and nothing on the page
  // plays: not until it is known to be an ordinary question (quiet.js)
  const above = document.getElementById('watch-urgent'), maybe = document.getElementById('watch-maybe'), own999 = callsNow(urgent);
  const promised = urgent === PROMISED || (!urgent && promiseOnly(said));   // a school's letter that promises nobody will be left out: the tab says, as `said` is not all of it
  const rule = promised ? 'child' : urgent?.startsWith('own-') ? urgent.slice(4) : urgent === 'harm' ? 'die' : own999 ? null : troubleIn(said);
  // a teacher or a grandparent who tells of a child: who to ring is for them. By their own words, and as the tab was told, as those are let go of once there is something to play
  const grown = grownOf(tabStorage(), id) || grownUpTells(said);
  const also = own999 || rule ? alsoOf(tabStorage(), id) ?? (own999 ? alsoIn(said) : goesUnder(rule, said)) : null;   // and who hurts them, where that is said beside it, or money they owe
  if (urgent?.startsWith('own-')) urgent = null;
  const moment = new Moment({ said, rule, also, urgent: own999, playful: 'playful' in holder.dataset, promised });
  moment.own ||= ownHere(tabStorage(), id);   // what was typed on two lines is not in `said`, and may be a danger as well as what was typed on one
  // its end says whose it is, as the home page's reel ends "That is Pixel Reel." (round 57: at the end of the first reel Jo made, nothing said it was
  // theirs), and what it is, where it is an ordinary question
  const yours = () => (moment.named ? 'That is your pixel reel.' : 'That is your reel.');
  let strip = null;   // whether the film its end stands on may stay (endFor), while there is one
  /** And it goes as soon as it may not, whatever is heard of the reel, though it has ended. */
  const stripStays = () => {
    if (!strip || strip()) return;
    strip = null;
    askThere(false);
    if (player.player?.ended) player.dropAfter(); else player.takeEnd(endFor(opened, player.show));
  };
  let unmade = false;   // whether it has come to nothing: what it said to call then stays, whatever is heard of it after
  const sayAbove = () => {
    if (own999 || (unmade && urgent && !moment.trouble)) sayUrgentToo(above, urgent, also, currentPlace());
    else if (moment.trouble && !moment.quietly) sayTrouble(above, moment.trouble, currentPlace(), Date.now(), { also: moment.also, grown });
    else if (moment.danger) { if (above.dataset.kind && above.dataset.kind !== moment.danger) sayTrouble(above, null); sayUrgent(above, moment.danger, currentPlace()); }
    else if (moment.unsure) sayMaybe(above, currentPlace());
    else if (moment.given) sayTrouble(above, null);   // an ordinary letter has nothing over it, whatever stood there while nobody had said
    if (moment.quietly) sayTrouble(maybe, moment.trouble, currentPlace(), Date.now(), { also: moment.also, grown });
    else if (!moment.trouble && ['own-child', 'own-worried'].includes(maybe?.dataset.kind)) sayTrouble(maybe, null);   // Claude has said that a school's letter is an ordinary one: the small line below is there instead
    // and under any reel whose asker may mean themselves, or somebody at home, one small line that leads to who to ring, whatever anybody
    // thinks it is: nobody has to be sure for it to be there. Said once: not where the same stands over it
    if (maybe && above.hidden && moment.lined && !maybe.firstChild) sayMaybe(maybe, currentPlace(), MAYBE_UNDER);
    if (maybe) maybe.hidden = (!above.hidden && !moment.quietly) || !maybe.firstChild;   // a letter that tells of a danger and of an eviction has both
    // on a phone Send it and what goes with it come only once there is something to play, over this, and stood just where Who to ring had: a thumb on its way there
    // opened the phone's own list of whom to send it to (24 Dec 2026). So where they are not there yet, and the words may be about somebody, this goes first, and stays where it is
    if (maybe && !maybe.hidden && moment.ringsFirst && maybe.previousElementSibling && !maybe.parentElement.querySelector('.row')?.getClientRects().length) maybe.parentElement.prepend(maybe);
    quieten(moment.cares);
    // nor is anybody asked what they have always wondered under it, or under 999, or under the letter of somebody who has lost their home or somebody they loved, which stays plain (25 Dec 2026)
    const unasked = Boolean(moment.cares || moment.quietly || moment.danger) || !above.hidden;
    document.querySelector('.watch-in')?.toggleAttribute('data-unasked', unasked);
    if (unasked) document.querySelector('.strip-yours')?.remove();

    stripStays();
    if (maker) holder.querySelector('.reel-end > p:first-child')?.replaceChildren(yours());
    // the lock screen is told nothing of what somebody asked, and lets go of it once it is paused where it is their own trouble, or may be
    if (!('ours' in holder.dataset)) player.hush({ letGo: moment.cares || moment.unsure || moment.urgent });
    if (moment.away) onNoList();
  };
  // A reel that showed who to ring is on no list, here or with an account, so nobody who opens Pixel Reel next comes across it: not until whoever
  // made it presses Keep it, under it. Only where the rules or Claude have said so, never while nobody has yet: "How do I stop my bike from squeaking"
  // was off every list for good because an answer took 3 seconds. Till then it is listed as Your reel, with no name and no picture (`unsaid`).
  // Nor is one saved for a flight taken off by being watched on it. Nor do the words it was asked with wait on this device, past what this tab knows (24 Dec 2026)
  const noList = document.getElementById('watch-away');
  let wordsRead = false;   // whether what this page needs of those words has been read
  function onNoList() {
    if (globalThis.navigator?.onLine === false || !putAway(mine, id)) return;
    if (!('away' in holder.dataset)) { holder.dataset.away = ''; holder.dispatchEvent(new Event('reelaway')); }   // a copy kept without anybody asking goes (kept.js)
    startNoList();
    if (noList) noList.hidden = !madeHere(mine, id);   // as it is known by now, which may be since the page began (below)
    if (wordsRead) forgetAsked(tabStorage(), id);
  }
  /** The two keys under it, from the first moment this browser knows it made the reel: as the page opens, or later (below). */
  let keysStarted = false, noReel = false, lookAtKeys = () => {};   // `noReel`: there is nothing to keep (nothingToPlay)
  function startNoList() {
    const reel = madeHere(mine, id);
    if (!noList || !reel || keysStarted) return;
    keysStarted = true;
    lookAtKeys = startAway(noList, {
      storage: mine, reel, there: () => !noReel,
      kept: () => {
        if (!keepAway(mine, { id, title: named === asked ? WRITING_TITLE : named })) return false;
        delete holder.dataset.away;
        return true;
      },
      gone: () => { forgetAsked(tabStorage(), id); noteUrgent(tabStorage(), id, null); forgetCounted(id); },   // the words it was asked with, that they were somebody's own trouble, and its number
      // and its page gives way to the front one, so Back does not open it
      leave: () => setTimeout(() => location.replace('/'), GONE_MS)
    });
  }
  startNoList();
  // A browser that had forgotten it made this reel (Safari does, after a week: keys.js), or that somebody signed in on since they made it (together.js),
  // is told so a moment after the page opens. All of the page goes by who made it, from before it was drawn (boot.js), so it opens once more, once.
  // Where somebody has touched it already nothing jumps, and only Keep it and Delete it come (startNoList): the one way to a reel on no list
  if (!maker) addEventListener(MINE_TOGETHER, () => {
    if (!madeHere(mine, id)) return;
    if (touched === cameAt && performance.getEntriesByType?.('navigation')[0]?.type !== 'reload') location.reload();
    else if (readAway(mine).some((reel) => reel.id === id)) onNoList();   // the service told this page nothing of that, as it had no key to ask with
  });
  // a reel about somebody's own trouble ends on who to ring too, for whoever made it and whoever is sent it, with nothing but Play
  // again beside it: what else its end offers, and what is gold under it, goes by site.css (data-care)
  function quieten(on) {
    let ring = holder.querySelector('.reel-end > .urgent');   // and again where Claude has named another kind since
    if (!on && ring && player.player?.ended) return;   // nor does it go from the end while somebody reads it there
    if (!on) { delete holder.dataset.care; ring?.remove(); return; }
    holder.dataset.care = '';
    player.dropAfter();   // nor the reel's pictures behind who to ring
    document.getElementById('own')?.setAttribute('hidden', '');
    if (!ring) {
      ring = Object.assign(document.createElement('div'), { className: 'urgent' });
      holder.querySelector('.reel-end p')?.after(ring);
    }
    sayTrouble(ring, moment.trouble, currentPlace(), Date.now(), { brief: true, grown });
  }
  sayAbove();
  addEventListener('place', () => { for (const one of [above, maybe, holder.querySelector('.reel-end > .urgent')]) sayAgain(one, currentPlace()); });   // another country was chosen in the bar
  // and once a reel made while this page was open is ready, "Your reel" only to whoever made it (F4: a friend sent the link early was told so)
  let readySaid = readyWords(maker);
  // the voice they chose, where it could not be had: nobody else is told, as whoever chose nobody never heard of it
  const chosenLost = (play) => (maker && play.stoodFor && readNarrator(deviceStorage()) === play.stoodFor.toLowerCase() ? play.stoodFor : null);
  // as boot.js said before the page was drawn, for site.css to name the box and show the remakes for who is looking: said again, as it knows
  if (maker) document.documentElement.dataset.made = 'yes';
  else delete document.documentElement.dataset.made;
  // and the small print under it is said to them: "this link" was no link anybody could see, and "whoever made it" was whoever was reading (24 Dec 2026)
  if (maker) document.getElementById('watch-kept')?.replaceChildren(...MINE_KEPT.flatMap((words, at) => [...(at ? [' '] : []), Object.assign(document.createElement('span'), { className: 'whole', textContent: words })]));
  // the box, beside the reel, where the service can write a reel itself: for whoever made it, the next reel, from what they
  // ask about it; for whoever was sent it, one of their own, which the end's Make your own leads to, here
  const notes = holder.dataset.here !== 'on' ? null : maker ? startNotes(id) : startOwn();
  if (notes && !maker) {
    holder.querySelector('.reel-end [data-own]')?.addEventListener('click', (e) => {
      e.preventDefault();
      player.leaveFull().then(() => notes.focus());
    });
    startNext();
  }
  // Under a note that says "Pay £84.10 by 14 January." the end had Send it and Make another: eight of eight made-up readers with a bill feared that the one sent the money, and the other was done with them. What they
  // wanted next was to ask what to do if they cannot pay (25 Dec 2026). So there it has one key, to the box that asks about it, and Send it is the one under the reel
  const another = maker && notes ? holder.querySelector('.reel-end [data-another]') : null, anotherSays = another?.textContent, anotherGoes = another?.getAttribute('href');
  const askThere = (on) => {
    if (root.classList.contains('has-note') === on) return;   // a reel that never had a note keeps its key untouched, in whatever language the browser has put it
    root.classList.toggle('has-note', on);
    if (!another) return;
    another.textContent = on ? 'Ask about it' : anotherSays;
    another.setAttribute('href', on ? '#mynotes' : anotherGoes);   // opened in a tab of its own, it is this reel's page and not an empty box
    another.classList.toggle('btn-gold', on);
    another.classList.toggle('btn-paper', !on);
  };
  another?.addEventListener('click', (e) => {
    if (!root.classList.contains('has-note')) return;
    e.preventDefault();
    player.leaveFull().then(() => notes.focus());
  });
  // Send it, at the end and under the reel: on a computer its panel, seen only out of full screen
  startSendIt(holder, { leaveFull: () => player.leaveFull() });
  // On a phone the end offers no Send it of its own where the big gold one under the reel is on the screen as the reel ends:
  // two golds saying Send it at once was a picky judge's one thing there (flow round 1216d, Dev). Where that one is not in
  // sight (bigger letters, a full screen, a phone on its side) the end keeps its own. Decided as the end comes, before it is
  // drawn, so nothing on it moves, and again on leaving a full screen; by a class (site.css), as what shows Send it while
  // the reel is made sets every one's hidden
  const footSend = holder.querySelector('.watch-foot [data-send-it]');
  if (footSend && holder.querySelector('.reel-end [data-send-it]')) {
    const placeSend = () => {
      root.classList.toggle('send-under', sendInSight(footSend.getBoundingClientRect(), { width: innerWidth, height: innerHeight, full: root.classList.contains('is-full') || footSend.hidden }));
      player.markEndOver();
    };
    root.addEventListener('reelend', placeSend);
    let full = root.classList.contains('is-full');
    new MutationObserver(() => {
      if (root.classList.contains('is-full') === full) return;
      full = !full;
      placeSend();
    }).observe(root, { attributes: true, attributeFilter: ['class'] });
  }
  // and Put it on my website, beside it under the reel
  startWebsite(holder);
  // a reel made from the notes left on another leads back to that one
  const before = document.getElementById('watch-before');
  const leadBack = (follows) => {
    if (!follows || !before.hidden) return;
    const link = before.querySelector('a');
    link.href = `/r/${follows.id}`;
    link.lastElementChild.textContent = follows.title;
    before.hidden = false;
  };
  // a reel that looked something up on the web says so under the player, once it is written: the day, and the pages it took
  // its facts from, each a link to its page (as checkedHtml in service/site.mjs says it, on a page opened once it was written)
  const checkedLine = document.getElementById('watch-checked');
  const sayChecked = (checked) => {
    const sure = checkedOf(checked);
    if (!sure || !checkedLine?.hidden) return;
    const { day, from, sources, end } = checkedParts(sure);
    const first = document.createElement('span');
    first.className = 'whole';
    first.textContent = day;
    checkedLine.replaceChildren(first);
    if (sources.length) checkedLine.append(` ${from} `);
    for (const source of sources) {
      const link = document.createElement('a');
      link.href = source.url;
      link.rel = 'nofollow noopener noreferrer';
      link.textContent = source.site;
      checkedLine.append(source.join, link);
    }
    if (end) checkedLine.append(end);
    checkedLine.hidden = false;
  };
  // a reel about somebody's health, money, rights or safety: who to ring over its player, or the official page, and that nobody
  // has checked it yet, in the place of the line that says what a reel is; and the official page under it (helpHtml and
  // officialHtml in service/site.mjs say the same on a page opened once it was known). What was typed may say it at once, to whoever typed it, and
  // its first scene, written, may say it is more urgent than that. Once its facts are checked that line goes, and keeps its
  // room, so nothing under it moves
  const helpBox = document.getElementById('watch-help'), official = document.getElementById('watch-official');
  // the red line says who to ring: nothing milder is said beside it, nor that nobody has checked the reel, which made people with a
  // pain in the chest doubt the 999 over it
  const ringsAbove = () => moment.ringsAll;
  if (ringsAbove() && helpBox) { helpBox.hidden = true; helpBox.replaceChildren(); }
  // beside a card that leaves it there (ringsAll) it goes first, as it is about just what was asked, and not at all where the card has its numbers
  const besideCard = (help) => {
    if (!helpBox || above.hidden || !moment.trouble) return true;
    above.before(helpBox);
    return !rungAlready(help, [...above.querySelectorAll('a')].map((link) => link.getAttribute('href')), emergencyNumber(currentPlace()));
  };
  const linkTo = (href, words) => Object.assign(document.createElement('a'), { href, textContent: words });
  const officialParts = (page) => {
    const link = linkTo(page.url, officialName(page));
    link.rel = 'noopener noreferrer';
    return [`${OFFICIAL_SAYS} `, link, '.'];
  };
  let helped = '', helpNow = null, talks = null;   // and whoever talks at the end of the reel (cast.js), once it can be played
  // Said aloud once, as it comes while the page is open: left in its line, out of sight, "Nobody has checked this reel yet" was still found there by a screen reader once it had been
  const helpAloud = document.getElementById('watch-help-says');
  const nowChecked = () => { helpBox?.querySelector('.watch-unchecked')?.classList.add('is-done'); helpAloud?.replaceChildren(); };
  root.addEventListener('reelplay', () => helpAloud?.replaceChildren());
  const sayHelp = (help) => {
    if (!help || !helpBox) return;
    const now = JSON.stringify(help);
    if (now === helped) return;
    helpNow = help;
    helped = now;
    talks?.hush();   // nobody jokes over who to ring
    stripStays();
    if (help.page) {
      official.replaceChildren(...officialParts(help.page));
      official.hidden = false;
    }
    if (ringsAbove() || !besideCard(help)) return;
    if (!help.unchecked) { nowChecked(); return; }
    const part = ({ text, ring, why, page }) => {
      const words = Object.assign(document.createElement('span'), ring ? { className: 'ring-key' } : {});
      words.append(...(ring ? [linkTo(ringHref(ring), ring), why ? ` ${why}` : ''] : page ? officialParts(page) : [text]));
      return words;
    };
    const lines = helpLines(help).map(({ name, parts }) => {
      const line = Object.assign(document.createElement('p'), { className: name });
      parts.forEach((one, i) => line.append(...(i ? [' '] : []), part(one)));
      return line;
    });
    if (!helpBox.hidden && helpBox.textContent === lines.map((line) => line.textContent).join('')) return;   // as the page was drawn
    helpBox.replaceChildren(...lines);
    helpBox.hidden = false;
    if (helpAloud) helpAloud.textContent = helpSaid(help);   // come while the page was open, so said aloud
    document.getElementById('watch-what').hidden = true;
  };
  // on paper: a reel about a medicine, printed for a fridge or for somebody else, said neither who to ring, where the official page is nor that nobody had checked it. It is
  // what a friend's page is told (play.paper), and never what this page says over its player, which goes by what was typed too (25 Dec 2026)
  let printed = null;   // what it was last told of
  const sayPaper = ({ paper, reel }) => {
    printed = { paper, reel };
    // (a number is never broken over two lines)
    document.getElementById('sheet-official')?.replaceChildren(...paperLines(paper, reel, currentPlace(), moment.playful).map(({ words, name }) => Object.assign(document.createElement('span'), { className: name, textContent: words.replace(/(\d) (?=\d)/g, '$1\u00a0') })));
  };
  addEventListener('place', () => { if (printed) sayPaper(printed); });   // another country was chosen in the bar: the card over the player changed, and the sheet kept the first one's number
  // asked for in this tab: said from the page's first moment, as the service answered the press
  try { sayHelp(helpHere(sessionStorage, id)); } catch { /* a browser that keeps nothing: said in a moment (play.help) */ }
  // a reel in another language: its own words on the page say so, so that a screen reader, or the browser reading the
  // page aloud, reads them in a voice of that language, and so does the browser's own voice for a line not recorded
  let spoken;
  const speaks = (language) => {
    const code = LANG_CODES[language];
    if (!code || code === spoken) return;
    spoken = code;
    for (const words of [heading, name, document.getElementById('sheet-name'), document.getElementById('sheet-list')]) words?.setAttribute('lang', code);   // and the player its lines (show.lang)
  };
  const keys = root.querySelectorAll('.reel-keys button, .reel-corner button');   // and the button to fill the screen, which a phone's player shows under the picture while it waits
  // nothing to play yet: the buttons say so by being switched off, and the words keep room for two lines. The page comes
  // so from the service (playerHtml), for a reel being made; a reel the page says is made looks ready to play from the first,
  // and stays so while it is asked for (round 108: it showed Play, then the wait's picture with its buttons off, then Play)
  const playable = (on) => {
    big.hidden = true;
    root.classList.toggle('is-waiting', !on);
    for (const key of keys) key.disabled = !on;
    if (maker) waitSide(said, !on);
  };
  const ready = holder.dataset.state === 'ready';
  if (!ready) playable(false);
  name.textContent = heading.textContent;
  player.keepNameRoom(name.textContent);

  // send.js works the buttons that pass the reel on: its link is good as soon as it is written, even while Peter is still
  // recording, though it is offered only once the reel can be played (look, below)
  const sends = holder.querySelectorAll('button[data-send], button[data-website]');   // and Put it on my website (website.js), with Send it
  // the page is drawn with nothing to send while the reel is made, or once it could not be made (reel.html), and is kept so
  // as it wakes, for what wakes Send shows every one (send.js)
  if (['queued', 'writing', 'recording', 'failed'].includes(holder.dataset.state)) for (const send of sends) send.hidden = true;

  // Stop, under the wait's picture while Claude writes a reel asked for from a box on this device, for whoever asked: it is
  // deleted, and what it was asked with goes back in the home page's box, to go on writing. Enter pressed for a new line made
  // a reel of half a sentence, which played by itself and stayed in Your reels, with nothing to call it off (usability test
  // N1, 12 Dec 2026, Maureen)
  const stop = root.querySelector('.reel-stop'), own = madeHere(mine, id);
  const owned = keyHeaders(id, mine);   // with every ask after this reel, for what only its maker is told; kept, as one that fails comes off their list
  const stoppable = Boolean(stop && own && askedHere(tabStorage(), id));
  const beside = askedBeside(tabStorage(), id);   // the reel whose box it was asked for in, where what it was asked with goes back
  const besideBox = `/r/${beside}#mynotes`;   // and that box itself: on a phone it is under the reel, off the foot of the screen (holdPart in menu.js)
  let stopSays = '';   // why Stop did not work, said in the wait's words until it is pressed again
  const stopShown = (state) => {
    if (!stop) return;
    const held = document.activeElement === stop;
    // its room is kept once it goes, so nothing under the picture moves as a reel starts (.reel-stop in site.css); but one
    // that could not be made brings nothing into it, and it stood as a blank band under the sorry (flow round, 16 Dec 2026)
    if (state === 'failed' || state === 'gone') stop.remove();
    else stop.hidden = !(stoppable && state === 'writing');
    if (!held || (stop.isConnected && !stop.hidden)) return;
    heading.tabIndex = -1;   // it goes from under the keyboard as the reel is written, which was on nothing then
    heading.focus({ preventScroll: true });
  };
  stopShown(holder.dataset.state);
  stop?.addEventListener('click', async () => {
    stop.disabled = true;
    stopSays = '';
    let stopped = null;   // whether it counted, and how many are left, for the box to say
    const done = await deleteMine(mine, own, { told: (said) => { stopped = said.stopped; keepLast(said); } });
    if (done === 'deleted' || done === 'gone') {
      stopAsked(tabStorage(), id, stopped, own999 ? urgent : moment.trouble && !moment.quietly ? `own-${moment.trouble}` : moment.danger);
      await count('make_step', { step: 'make_stopped' });
      location.assign(beside ? besideBox : '/#make');
      return;
    }
    stop.disabled = false;
    stopSays = done === 'unreached' ? STOP_SAYS[navigator.onLine === false ? 'offline' : 'unreached'] : STOP_SAYS.failed;
    say(stopSays);
  });

  // Waits for ever where they have left (Leave now) while `answer` was on its way, or never came: nothing that follows it is done
  const gone = (answer) => (leftMeanwhile(answer) ? new Promise(() => {}) : null);

  // Gives the visitor a reel of their own from the one kept ready for `question`, as a thing to try does, and its page plays it
  // as it comes. Kept ready, it costs nothing, and is given while new ones are limited; no longer kept, it is made from their
  // own free ones, as anything asked for is. Resolves to the service's answer, or throws with what it said (`answer`); and to nothing at
  // all, ever, once they have left (Leave now): whatever came then, or did not, took them on to a reel or the home page instead of the weather
  async function givenReady(question, still = null) {
    // kept ready, it needs no robot check: should it not be after all, the front door asks for one and it is fetched then
    const door = startDoor(), asked = JSON.stringify(readyRequest(question, deviceStorage()));
    const { res, answer } = await throughDoor((headers, { signal }) => fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', ...placeHeaders(), ...headers }, body: asked, signal }), { check: door?.check(document.getElementById('mynotes-check')) ?? null, kept: true, asked, still, wanted: (on) => (on ? player.leaveFull() : null) }).catch(async (err) => { await gone(null); throw err; });
    await gone(answer);
    if (!res.ok || !answer.watch) throw Object.assign(new Error(refusalSays(answer, 'That did not work. Try again in a minute.')), { answer });
    rememberMine(mine, answer);
    keepLast(answer);
    try { askToPlay(sessionStorage, answer.id); } catch { /* it waits for Play */ }   // pressed to see it: it plays as it comes
    return answer;
  }

  // At the end of a reel somebody was sent, two questions to tap, each with its reel ready: one on the same subject, one not
  // (service/next.mjs). Ending on "The end." and Make your own now, none of ten made-up friends watched another, having nothing
  // they wanted to make; with two to tap 6 and then 7 of them did (23 Dec 2026). They are asked for once it plays, so a link
  // opens as fast as it did, and put in while the end is out of sight, so nothing on it moves under a finger. With none to
  // offer, or none that could be asked for, it ends as it did
  function startNext() {
    const end = holder.querySelector('.reel-end'), list = document.getElementById('watch-next'), free = document.getElementById('watch-next-says');
    const own = end?.querySelector('[data-own]');
    if (!list || !free || !own || end.querySelector('.reel-by')) return;   // nor under its maker's own name or logo (reelBy, service/site.mjs): that end is theirs
    const freeSaid = free.textContent;
    let asking = false, offers = null, stars = {}, going = null;
    const starting = (button, on) => { for (const [i, words] of [...button.querySelectorAll('span')].entries()) words.classList.toggle('on', i === (on ? 1 : 0)); };
    // why one could not be had may take a line more, and the end then reaches further over what is under the picture; it is said on the plain card, which has room for it
    const sayFree = (words) => {
      free.textContent = words;
      if (holding && words !== freeSaid) player.show.after.signs = 0;
      player.markEndOver();
    };
    const put = () => {
      if (!offers || !end.hidden) return;
      root.removeEventListener('reelplay', ask);
      if (!offers.length) return;
      list.replaceChildren(...offers.map(({ on, question }) => {
        const button = Object.assign(document.createElement('button'), { className: 'btn btn-paper btn-two', type: 'button' });
        const picture = pictureFor(stars[question]);
        if (picture) button.append(picture);
        const asks = Object.assign(document.createElement('span'), { className: 'on', textContent: question });
        asks.prepend(Object.assign(document.createElement('b'), { className: 'next-says', textContent: 'Next: ' }));
        button.append(asks, Object.assign(document.createElement('span'), { textContent: PRESSED.button }));
        button.addEventListener('click', () => press(button, on, question));
        const item = document.createElement('li');
        item.append(button);
        return item;
      }));
      end.querySelector('p').textContent = NEXT_SAYS.title;
      own.textContent = NEXT_SAYS.own;
      list.hidden = free.hidden = false;
      // and in the picture everybody takes their bow under the answer, with what was made of a guess, if there was one, over the first of them, which is
      // what Next plays too: it stood grey beside them, and half of those shown it asked for one Next that worked (24 Dec 2026)
      if (!opened) return;
      holding = offers[0];
      player.takeEnd(endFor(opened, player.show, player.show.end?.label));
    };
    const first = () => (holding && player.root.classList.contains('has-after') ? list.querySelector('.btn') : null);
    player.hasPast = () => Boolean(first());
    player.onPast = () => {
      // on the last scene Next is the end of it, as ever, and whoever is tapping through the scenes stops there: the answer is not gone past
      const here = player.player.ended && performance.now() - (player.endedAt ?? Infinity) > SKIM_MS, key = here ? first() : null;
      if (key) press(key, holding.on, holding.question);
      return Boolean(key);
    };
    const press = async (button, on, question) => {
      if (going) return;
      going = button;
      starting(button, true);
      sayFree(freeSaid);
      count('make_step', { step: 'next_pressed', how: on });
      try {
        const answer = await givenReady(question, () => sayFree(STILL_SAYS));
        rememberTried(mine, [question], [...triedHere(mine), question]);
        location.assign(answer.watch);
      } catch (err) {
        going = null;
        starting(button, false);
        // no longer ready, and their free ones used up, or the day's: to the ones that are ready, on the home page, with why
        if (err.answer?.full) location.assign(readyHref(err.answer));
        else sayFree(err instanceof TypeError ? unreached(navigator.onLine) : err.message);
        if (err.answer?.signup) startDoor()?.signUp(err.message, { from: button });
      }
    };
    async function ask() {
      if (offers) queueMicrotask(put);   // once the player has put the end away
      if (asking || offers) return;
      asking = true;
      try {
        const { ok, answer: sent } = await reach(`/r/${id}/next.json`, { cache: 'no-store', headers: placeHeaders() });   // given up in time: one that never came back was the last asked, and its end had no question ever after (25 Dec 2026)
        if (ok && sent) { offers = nextOf(sent.next, triedHere(mine)); stars = sent.stars ?? {}; }
      } catch { /* not reached: asked for again the next time it plays */ }
      asking = false;
      put();
    }
    root.addEventListener('reelplay', ask);
    // come back to with Back, each is a question again
    addEventListener('pageshow', (e) => { if (e.persisted && going) { starting(going, false); going = null; } });
  }

  // Watch one that is ready, once no reel could be made for anyone (no credit left): it named nothing and went back to the
  // home page, where the things to try had nothing to do with what was asked, and a second press was needed there (flow
  // round, 16 Dec 2026, Tia). Now it names the reel kept ready nearest to what was asked (`instead`, from the service), and
  // a press gives the visitor a reel of their own from it, as a thing to try does, which plays as it comes. Kept ready, it
  // costs nothing and is given while no reel can be made; if it cannot be had after all, the press goes where it went before.
  // Plays the reel kept ready for what somebody in the cast asked (cast.js), and has them say why, should it not be had after all
  let castGoing = false;
  const playCast = async (key, question, tell) => {
    if (castGoing || !question) return;
    castGoing = true;
    const starting = (on) => { for (const [i, words] of [...key.children].entries()) words.classList.toggle('on', i === (on ? 1 : 0)); };
    starting(true);
    count('make_step', { step: 'next_pressed', how: 'cast' });
    try {
      const answer = await givenReady(question, () => tell(STILL_SAYS));
      rememberTried(mine, [question], [...triedHere(mine), question]);
      location.assign(answer.watch);
    } catch (err) {
      starting(false);
      if (err.answer?.full) { location.assign(readyHref(err.answer)); return; }
      tell(err instanceof TypeError ? unreached(navigator.onLine) : err.message);
      if (err.answer?.signup) startDoor()?.signUp(err.message, { from: key });
    } finally { castGoing = false; }
  };
  const askCast = async () => {
    const { ok, status, answer } = await reach(`/r/${id}/cast.json`, { cache: 'no-store', headers: placeHeaders() });
    if (!ok || !answer) throw new Error(`the cast had nothing to say: ${status}`);
    return answer.says;
  };

  const playInstead = (retry, question) => {
    const words = Object.assign(document.createElement('span'), { className: 'retry-name', textContent: question });
    retry.replaceChildren(Object.assign(document.createElement('span'), { textContent: INSTEAD_LINK }), words);
    let going = false;
    retry.addEventListener('click', async (e) => {
      e.preventDefault();
      if (going) return;
      going = true;
      count('make_step', { step: 'instead_pressed' });
      try {
        location.assign((await givenReady(question)).watch);
      } catch {
        location.assign(PAUSED_HREF);
      }
    });
  };

  // The tab says how the making goes, for whoever has gone to another tab meanwhile: Making, then
  // Ready once it can be played, until it is played, or Not made. A page opened once the reel was
  // made is called just what the reel is, as the service calls it (and so does a link to it, in a
  // message: so this is said here, not by the service).
  // Only for one of the site's own questions (data-ours, isOurOwn in service/next.mjs): what somebody typed was in the tab, "Making: my uncle
  // keeps coming into my room", and in the browser's history after, for whoever has the phone next (24 Dec 2026). Every other is
  // just Pixel Reel, and says how it goes all the same: "Ready: Pixel Reel" tells whoever reads something else meanwhile, who hears no chime, and nobody what was asked
  let stage = ['queued', 'writing', 'recording'].includes(holder.dataset.state) ? 'Making: ' : '';
  const tab = (now = stage) => {
    stage = now;
    document.title = `${stage}${'ours' in holder.dataset ? `${heading.textContent} - ` : ''}Pixel Reel`;
  };
  root.addEventListener('reelplay', () => { if (stage) tab(''); });

  // A reel made here is called something else until Claude has written it: then its own name goes everywhere the first one was.
  // Whoever asked for it on this device sees what they asked for meanwhile, in place of "Your reel": the page says what it is making
  // Until Claude names it, the room of a long name is kept too: what was asked for took one line at 390 and its own
  // name two, and everything under them moved down 31 pixels when it came (round 45). Of the names Claude gave on the
  // test bench, one takes more room than LONG_NAME: three lines at 320
  if (heading.textContent === WRITING_TITLE) player.keepNameRoom(LONG_NAME);
  const asked = heading.textContent === WRITING_TITLE ? askedFor(tabStorage(), id) : '';
  if (asked) {
    heading.textContent = asked;
    name.textContent = MAKING;   // what was asked is written across the picture (paintMaking), and beside it: a third time was once too many
  }
  name.removeAttribute('data-naming');   // its name, or what was asked for, is in place: the service drew it out of sight till now
  if (asked || stage) tab();
  wordsRead = true;
  if ('away' in holder.dataset) forgetAsked(tabStorage(), id);
  let named = heading.textContent;   // as this page wrote it, not as it reads: a browser that translates the page changes that, and it was written afresh every time the service was asked
  const called = (title) => {
    if (!title || (asked && title === WRITING_TITLE)) return;
    for (const send of sends) send.dataset['website' in send.dataset ? 'website' : 'send'] = title;   // first: one named just as it was asked for was sent as "Your reel" (24 Dec 2026)
    if (title === named) return;
    named = heading.textContent = name.textContent = title;
    player.keepNameRoom(title);   // what was asked for may have taken a line more: its room stays, so nothing under it moves up
    tab();
  };

  // While waiting, Reelie keeps the screen warm, over a sign that says what is being done, and
  // the bar under the picture, where the reel's scenes will be, fills as it is. `now` is what
  // the service last said of the reel.
  const canvas = root.querySelector('canvas'), g = canvas.getContext('2d'), px = createKit(g), made = madeBar(root.querySelector('.reel-seek'));
  root.addEventListener('reelplay', made.gone);
  let waiting = !ready, now = { state: 'unreachable' }, part = 0, sorry = null, again = null;
  let readyIn = null;   // the time the wait last said it would be ready in, counted down by the page (steadyReady)
  // the pictures of its scenes, as far as the service has them, Reelie drawing them in turn, and the mark of those it has
  // (play.json's `pictures`): asked for with it, they come only when they have changed
  let draws = [], seen = '';
  let things = [];   // and before the first of them, the pictures that fit what was asked
  const easel = new Easel();
  // whoever is watching, once they have said which one they are: they walk on to see it made, and are the You of every scene of it (which.js)
  let me = null, scenes = null;
  const meet = (name) => {
    me = name && name !== NOBODY ? { ...drawnAs(name), at: (performance.now() - born) / 1000 } : null;
    if (scenes) draws = drawersOf(scenes, youAs(name));
    if (waiting) requestAnimationFrame(draw);
  };
  // and the sorry again as its picture changes size, which empties it: a phone turned had an empty dark box over the words (25 Dec 2026)
  new ResizeObserver(() => { if (sorry) requestAnimationFrame(draw); }).observe(canvas);
  // the steps of the making under the picture (stepsHtml in service/site.mjs): those done lit, and the one it is at
  const steps = [...root.querySelectorAll('.reel-steps li')];
  let step = steps.findIndex((li) => li.hasAttribute('aria-current'));
  const stepTo = (at) => {
    if (at === null || at === step) return;
    step = at;
    steps.forEach((li, i) => {
      li.toggleAttribute('data-done', i < at);
      if (i === at) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
    });
    player.fitKeys();   // its word is wider or narrower than the last one's
  };
  const born = performance.now();
  const draw = (at) => {
    clearTimeout(again);   // however often it is asked to draw, one picture follows another, not several at once
    if (!waiting && !sorry) return;   // the reel is playing: the screen is the player's now
    const still = calm() || !waiting, t = still ? 3 : (at - born) / 1000;
    fitCanvas(canvas);
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    g.imageSmoothingEnabled = false;
    if (sorry) {
      px.sky('#0b1220', '#24476b');
      px.stars(t);
      if (!moment.cares) px.zoom(3, W / 2, 64, () => reelie(px, W / 2 - 13, 50, t, { still }));   // nobody bobs over somebody's own trouble
      px.sign(sorry, W / 2, 136, 16, '#ebeac5');
      return;
    }
    const wait = waitingFor(now, (at - born) / 1000, draws.length);
    if (wait.part !== null) part = Math.max(part, wait.part);   // it never goes backwards
    // as many frames in the strip as scenes are written; the one Peter is recording, while he does
    const written = Math.max(now.written ?? 0, now.lines ?? 0, draws.length);
    // of somebody's own trouble, nothing: a teapot stood by a child's worst question. Over the dead, what was asked, held still. And Reelie only once it is known to be neither (moment.waits)
    const shows = moment.waits;
    if (shows === 'nobody' || shows === 'grave') paintQuiet(px, shows === 'grave' ? said || heading.textContent : '');
    else paintMaking(px, { t, still, step: Math.max(0, step), words: said || heading.textContent, things: moment.plays ? things : [], draws, written, recorded: now.recorded ?? 0, easel, me, alone: shows === 'alone' });
    made.show(part);
    if (!still) again = setTimeout(() => requestAnimationFrame(draw), draws.length ? 80 : 40);   // what pops up and hops, before there is a scene to draw, twice as often: there is little to draw
  };
  if (waiting) requestAnimationFrame(draw);
  // asked only over a question typed here, once it is known to be a moment to play (quiet.js): never over a letter, a photo, a link or anything
  // sad, nor under who to ring about it (sayHelp): "Can my landlord keep my deposit?" had thirty-six small faces beside Citizens Advice's number
  let met = false;
  const askWho = () => {
    if (met || !waiting || !maker || urgent || helped || helpBox?.hidden === false || !moment.asksWho) return;
    met = true;
    startWhich(document.querySelector('.which'), meet);
    meet(readYou(deviceStorage()));
  };
  askWho();
  // who to ring, said on this page to somebody who types their own trouble in the box beside it, or presses for it (data-ring): the faces, the
  // bow and whoever talks at the end go, and nobody comes back while it is open
  const rung = () => {
    if (moment.rung || !('ring' in document.documentElement.dataset)) return;
    moment.rung = true;
    talks?.hush();
    stripStays();   // a letter's note, and the one key it put under itself
    player.dropAfter();
    player.show?.hush?.();   // nor is anybody asked to guess (guess.js)
    document.querySelector('.which')?.replaceChildren();
    if (waiting) requestAnimationFrame(draw);
  };
  new MutationObserver(rung).observe(document.documentElement, { attributeFilter: ['data-ring'] });
  rung();
  // what the service says of whose moment it is, each time it is asked after the reel; and where it has not said in a moment, the calm line
  let counts = true;
  const heed = (play) => {
    // it showed who to ring, and so is on no list and was given back (Door.unlisted, service/door.mjs): how many are left says nothing of it either
    if (play.notCounted && counts) { counts = false; oneMore(); }
    if (play.state) holder.toggleAttribute('data-named', play.named === true);   // what Send it may say (sendit.js)
    if (moment.hear(play)) {
      sayAbove();
      if (helpBox && (ringsAbove() || !besideCard(helpNow))) helpBox.hidden = true;   // it stood there while nobody had said
      if (waiting) requestAnimationFrame(draw);
    }
    askWho();
  };
  // this one does not count: they have one more than this page was drawn with, and nobody without an account is asked to join for it
  const oneMore = () => {
    keepLast({ last: null });
    delete document.documentElement.dataset.last;
    startDoor()?.now({ fresh: true });
  };
  if (!moment.known) setTimeout(() => { moment.late(); sayAbove(); }, MAYBE_MS);
  onComfortChange(() => { if (waiting || sorry) requestAnimationFrame(draw); });

  // once the reel plays, Press Play is done with: it stayed in the line a screen reader reads, under the playing reel, for
  // anyone reading the page again (round 139, Lee, with a screen reader). Gone, it is not said: an emptied line says nothing
  root.addEventListener('reelplay', () => { says.textContent = ''; });

  // how tall a line under the picture is by itself, at their width: in their grid each is as tall as the tallest
  const ownHeight = (p) => {
    p.style.position = 'absolute';
    p.style.width = `${p.parentElement.clientWidth}px`;
    const tall = p.getBoundingClientRect().height;
    p.style.position = p.style.width = '';
    return tall;
  };
  // said aloud to a screen reader only when it changes, not every time the service is asked; and of what a wait is `doing`, once as it begins, then where it has
  // got to every half a minute: each scene and every five seconds of the count were said whole, 13 times in 46 seconds, over whoever was reading who to ring (25 Dec 2026)
  let told = '', did = null, toldAt = 0;
  const say = (text, plain = text, doing = null) => {
    if (told !== text && (!doing || doing !== did || performance.now() - toldAt >= 30_000)) {
      says.textContent = told = text;
      did = doing;
      toldAt = performance.now();
    }
    // each sentence kept whole where it fits, as the page was drawn with them (wholeSentences)
    const show = (line) => words.replaceChildren(...wholeSentences(line).flatMap((sentence, i) => [...(i ? [' '] : []), Object.assign(document.createElement('span'), { className: 'whole', textContent: sentence })]));
    show(text);
    // the words without their "Not long now." where with it they take more room than the rest keep (waitingWords): a
    // line taller, everything under them moved down as it came, and up as the reel began
    if (plain !== text && ownHeight(words) > Math.max(0, ...[...words.parentElement.children].filter((p) => p !== words && !p.hasAttribute('data-hush')).map(ownHeight)) + 0.5) show(plain);
  };

  // The same reel written again, simpler or shorter, where the service can write one itself:
  // it is a new reel with a page of its own, and this one stays as it is.
  const remakes = holder.querySelectorAll('button[data-remake]'), remakeSays = document.getElementById('watch-again-says');
  // each is a new reel, so it carries a robot check where the front door is on (door.js): the box's, shown under it
  const door = startDoor(), check = remakes.length ? door?.check(document.getElementById('mynotes-check')) ?? null : null;
  // signed in after they asked for it: what was said is done with, for the next press
  // (and where one of these was pressed, theirs is made now: takeWanted, notes.js)
  const wantedAs = (button) => `${id} ${button.dataset.remake}`;
  let joining = false, tabKeeps = null;   // `tabKeeps`: this tab's own storage, for the mark of where it was pressed
  try { tabKeeps = globalThis.sessionStorage ?? null; } catch { /* a browser that keeps nothing */ }
  addEventListener('pixelreel-account', (e) => {
    if (!e.detail?.signedIn) return;
    if (Object.values(SIGN_UP_SAYS).includes(saidIn(remakeSays))) remakeSays.textContent = '';
    const button = [...remakes].find((one) => !one.disabled && takeWanted(deviceStorage(), wantedAs(one), { own: tabKeeps, here: e.detail.here }));
    if (!button) return;
    joining = true;
    button.click();
  });
  for (const button of remakes) {
    for (const near of ['pointerenter', 'focus']) button.addEventListener(near, () => check?.warm());
    button.addEventListener('click', async () => {
      for (const each of remakes) each.disabled = true;
      remakeSays.textContent = 'One moment.';
      count('make_step', { step: 'make_pressed', from: 'again', how: button.dataset.remake });
      try {
        const asked = JSON.stringify({ again: id, how: button.dataset.remake });
        const { res, answer } = await throughDoor((headers, { signal }) => fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', ...placeHeaders(), ...owned, ...headers }, body: asked, signal }), { check, asked, still: () => { remakeSays.textContent = STILL_SAYS; }, wanted: (on) => { remakeSays.textContent = on ? TICK_SAYS : 'One moment.'; } });
        if (leftMeanwhile(answer)) return;
        if (!res.ok || !answer.watch) throw Object.assign(new Error(refusalSays(answer, 'That did not work. Try again in a minute.')), { full: answer.full === true, hour: answer.hour === true, paused: answer.paused === true, busy: answer.busy === true, robot: answer.robot === true, account: answer.account === true, signUp: answer.signup === true });
        (moment.away || 'away' in holder.dataset ? awayMine : rememberMine)(mine, answer);   // it shows who to ring too: on no list from the first, as the box has it (notes.js)
        keepLast(answer);
        try { keepHelp(sessionStorage, answer.id, answer.help); } catch { /* a browser that keeps nothing */ }
        try { noteUrgent(sessionStorage, answer.id, urgent ?? (moment.urgent ? 'danger' : moment.trouble ? `own-${moment.trouble}` : null), { grown, also: DEBTS.includes(also) ? moment.also : also ?? moment.also }); } catch { /* a browser that keeps nothing */ }   // the same thing asked, made simpler or shorter
        await count('make_step', { step: 'reel_begun', from: 'again', how: button.dataset.remake });
        if (leftMeanwhile(answer)) return;
        if (joining) sayJoined(answer.id);
        try { askToPlay(sessionStorage, answer.id); } catch { /* it waits for Play */ }   // pressed to see it: it plays as it comes
        location.assign(answer.watch);
      } catch (err) {
        // the day's reels all made, the visitor's hour used up, or none just now: never a dead end, as the box beside it says too (offerReady)
        if (err.full) sayWithReady(remakeSays, err.message, document, readyHref(err));
        else sayIn(remakeSays, err instanceof TypeError ? unreached(navigator.onLine) : err.message);
        if (err.account && !moment.trouble && !urgent) sayPlans(remakeSays);   // nothing is sold under who to ring
        joining = false;
        if (err.signUp && door) {
          keepWanted(deviceStorage(), wantedAs(button), { own: tabKeeps });
          door.signUp(err.message, { from: button });
        }
        for (const each of remakes) each.disabled = false;
        // off while it asked, it had let go of the keyboard: back on it, unless the account panel has it (access hunt F2, 18 Dec 2026)
        if (!err.signUp && (!document.activeElement || document.activeElement === document.body)) button.focus({ preventScroll: true });
      }
    });
  }
  // coming back to this page with Back finds its buttons ready again
  addEventListener('pageshow', (e) => { if (e.persisted) { for (const each of remakes) each.disabled = false; remakeSays.textContent = ''; } });

  // A reel plays as soon as the service says a player starting now will not catch Peter up
  // (`playable`), long before his last line is recorded; the lines after that are handed to
  // the player as they come (as the player in a chat does: service/app-bridge.js).
  let started = false;
  let opened = null;   // the reel as play.json gave it, and as it is by now (endAs)
  let holding = null;   // for whoever was sent it, the question to watch next, once there is one: it stands in the picture at the end (startNext)
  const local = (clips) => clips.map((clip) => ({ ...clip, file: new URL(clip.file, location.href).pathname }));   // from this address, wherever the service says it lives
  const begin = (play, coming) => {
    waiting = false;
    readySaid = readyWords(maker, chosenLost(play));
    const waited = Boolean(stage);   // made while this page was open: the tab says Ready, and so does the page
    // asked for, and the browser lets it make a sound by now: it plays by itself, and says nothing of Play. But only to
    // someone at the page: pressed, scrolled or typed in lately, or coming back to its tab. Otherwise it waits with its
    // Play, and a soft chime says it is ready (Sam missed two thirds of one draining pasta, and Maureen was startled)
    const asked = waited && pressed && may, itself = asked && returns() && (document.hidden || watched(touched, performance.now()));
    says.textContent = waited && !itself ? readySaid : '';
    if (stage) tab('Ready: ');
    playable(true);
    made.done();
    const clips = local(play.clips), show = showOf(id, play.reel, { clips }, '', moment.plays);
    if (waited && !itself && show.reel.intro === INTRO) show.reel.intro = readySaid;   // a reel's own words before Play are its own
    // whoever was sent one of the site's own questions is asked it, and hears its answer last (guess.js), unless Play has been pressed for it already
    if (play.guess && moment.plays && play.taught && !maker && !coming && !itself && !asked && !helped && !pressed && !player.pressed && !root.querySelector('.reel-end .reel-by')) {
      Object.assign(show, askFirst({ player, id, source: play.reel, clips, show, guess: play.guess }));
      turned = Boolean(show.before);
    }
    opened = play;
    Object.assign(show, endFor(play, show));
    player.open(Object.assign(show, { about: { ...play.about, narrator: play.narrator }, lang: spoken, coming, waited }));
    mention('reel_here', { ...player.facts(), waited });   // what it is about, how long it is and who reads it, for whether it is sent or made again, and that it can be played now, for how long that took (came.js)
    if (coming) player.takeClips(clips, true, play.guesses);
    const go = () => { if (player.intro && !player.player?.playing) player.start(); };
    const come = () => whenSeen(() => { if (returns()) go(); else if (waited) says.textContent = readySaid; });
    if (player.pressed) player.playPressed();   // Play pressed before it had come
    else if (itself) come();   // not in a tab nobody is looking at: when they come back to it, with the tab saying Ready
    else if (asked && !document.hidden) chime();
    else if (pressed && !waited) mayPlay.then((yes) => { if (yes) come(); });
    // the browser has not said yet, as it can take half a second to: a reel ready sooner than that waited for a second press on Play (24 Dec 2026)
    else if (pressed) mayPlay.then((yes) => { if (yes) (document.hidden || watched(touched, performance.now()) ? come() : chime()); });
    mayPlay.then(unasked);   // started, or waiting for Play after all
    // one nobody has said anything of yet, as every reel from before anybody was asked, or not of the reel itself, where that is what tells
    // (`unsaid`): asked again while it plays, so its end is right
    unsaid = play.unsaid === true;
    if (!moment.known || unsaid) for (const ms of HEARS_MS) setTimeout(() => hearAgain(), ms);
  };
  let unsaid = false;
  // once it has ended, nothing changes under anybody's eyes: it is so the next time it plays, by the last thing said
  let next = null;
  const onceItPlays = (take) => {
    if (!player.player?.ended) { take(); return; }
    if (!next) root.addEventListener('reelplay', () => queueMicrotask(() => { const now = next; next = null; now(); }), { once: true });
    next = take;
  };
  const hearAgain = async () => {
    if (moment.known && !unsaid) return;
    try {
      const play = await (await fetch(`/r/${id}/play.json`, { cache: 'no-store', headers: owned })).json();
      if (play.state === 'gone' && started) deleted();   // with the sound off, or its recordings here already, it went on to its end, and offered Send it (25 Dec 2026)
      if (wiped) return;
      heed(play);
      if (play.reel) sayPaper(play);
      unsaid = play.unsaid === true;
      if (!unsaid && !moment.away) updateMine(mine, id, { title: play.title });   // and by its name on the list, now
      if (play.named) opened = { ...opened, named: true };
      if ((moment.known || nobodys(play) || noted(play)) && play.reel) onceItPlays(() => player.takeEnd(endFor(play, player.show)));   // or, to whoever was sent it, that it is nobody's trouble, which is all they are told
    } catch { /* no internet for now: it ends quietly */ }
  };
  // Its end says what the reel says now (`now`, play.json's, or the answer to a line changed): a line put right was said right, and "Your answer:"
  // under it was still the old one (24 Dec 2026)
  const endAs = ({ reel, taught = null, checked = null, changed = null, stands = false }) => {
    opened = { ...opened, reel, taught, checked, changed, stands };   // and `named`, where that was said since it was opened (hearAgain)
    onceItPlays(() => { talks?.hush(); player.takeEnd(endFor(opened, player.show)); });
  };
  /** Whoever made it has sent a line of their own: "my dad hits me", put in a reel about a cup of tea, brings who to ring by the plain rules, as in the box, before anybody answers. */
  const lineSent = (say) => { const kind = troubleIn(say); if (kind && kind !== 'talk') heed({ moment: kind, given: moment.given || undefined }); };
  /** A line of it was changed by whoever made it, or put back: the pages it was checked against never said new words, and did say the old ones. */
  const lineChanged = (now) => {
    if (now.checked) sayChecked(now.checked);
    else checkedLine?.setAttribute('hidden', '');
    if (now.moment) heed({ moment: now.moment, given: moment.given || undefined });   // what they wrote in it may be somebody's own trouble: who to ring comes over it
    sayPaper(now);   // printed from here at once, their new words had no word that nobody has checked them
    endAs(now);
  };
  /**
   * The same, for whoever was sent it, who is told nothing of what was asked: a typed question's reel that may be called by its name in a message, as neither what was asked nor
   * what it says is anybody's trouble (`named` in play.json: mayName, service/moment.mjs), which its link shows already. Never a letter's, nor a photo's.
   */
  const nobodys = (play) => play.named === true && play.from?.what === 'question' && !moment.trouble && !moment.urgent && !moment.heard && moment.given === '';
  /**
   * Whether its end may be its own pictures, large words over them: a question that is known to be an ordinary one, told of nothing sad, on a page with nobody to ring. What is not known is plain. Kept
   * off only where a film is grave, it stood over the Titanic, over "Why did my dog die?", and under "Is this happening to you?" (a reader of it, 25 Dec 2026).
   */
  const ordinary = (play) => (maker ? moment.named : nobodys(play)) && !helped && helpBox?.hidden !== false && nothingWrong(play);
  const nothingWrong = (play) => moment.told === 'plain' && !moment.rung && !moment.danger && !moment.unsure && !urgent
    && !root.querySelector('.reel-end .reel-by') && !sad(`${said} ${play.reel.title} ${play.taught ?? ''}`);
  /**
   * And whether it is of a letter that somebody was sent, whose one line stands on a note on it at the end (letterend.js): only where the service says that line may (`stands`): it was judged by itself
   * against the letter, and nothing tells of trouble with somebody to ring. A line of it changed by whoever made it was judged by nobody. Nor where it is said who to ring, or that nobody has checked it; a link to the official page over it, which nearly every bill and every hospital's letter has, says neither.
   */
  const helpSays = () => (helpNow ? Boolean(helpNow.says) || helpNow.unchecked === true : helpBox?.hidden === false);
  const noted = (play) => play.stands === true && !play.changed && ['writing', 'picture', 'document'].includes(play.from?.what) && (maker || play.named === true) && !moment.trouble && !moment.urgent && !helpSays() && nothingWrong(play);
  // what the end of `show` shows: { end, after }, as the player takes them
  function endFor(play, show, label = null) {
    // and at its end, under its last picture, what it taught and what it was made from, where its page knows (endOf)
    const end = endOf(play, maker), cast = castOf(play.cast ?? play.reel, youIn(play.reel, moment.plays)), taught = end?.taught ?? '';
    // and in the picture, that again, large, over everybody who was in it, back on for a bow (bow.js); where a reel says nothing of
    // what it taught, as those from before it did, what its page says over its buttons is over them instead
    root.dataset.after = holding && taught ? 'next' : taught && !play.changed ? 'answer' : 'cast';
    const sky = holding && taught && label && label !== end.label ? `${label} ${taught}` : taught;   // "Not the oil. Water inside turns to steam and bursts it."
    if (end && label) end.label = label;
    // Where its maker has an ending of their own (ending.mjs) that is all there is, on plain dark, as at the end of its video. And on any
    // that is not known to be an ordinary question nobody takes a bow, and nobody answers back: the reel's own pictures stand on their film instead (laststrip.js),
    // where what was asked is known to be ordinary, and there is nothing sad in it: anything else is plain.
    const theirs = !moment.plays || play.changed || root.querySelector('.reel-end .reel-by'), holdsCast = holder.querySelector('#cast');
    // for whoever made it, each of them has something to say, once it is pressed: never on a sad reel, nor where the page says who to ring
    talks = !theirs && maker && taught && holdsCast && !urgent && !helped && helpBox?.hidden !== false && !sad(`${play.reel.title} ${taught}`)
      ? startCast({ player, holder: holdsCast, key: holder.querySelector('[data-cast-watch]'), says: document.getElementById('cast-says'), cast, ask: askCast, watch: playCast, pressed: () => count('make_step', { step: 'cast_pressed' }) }) : null;
    const film = (!moment.plays || play.changed) && ordinary(play);
    const note = theirs && taught && noted(play) ? letterEnd(player.px, taught) : null;
    askThere(Boolean(note) && maker && Boolean(another));
    strip = note ? () => noted(play) : film ? () => ordinary(play) : null;
    // and while they are on their way the story is wound back on to its reel (windup.js), unless it is no moment to play, or the page says who to ring
    const bow = { get lasts() { return talks?.lasts ?? BOW_LASTS; }, room: taught ? 0.28 : 0.34, signs: holding && taught ? 0.285 : 0, draw: (t, px, still, how) => paintBow(px, { t, cast, words: sky, still, talk: talks?.at() ?? null, ...how }) };
    const winds = () => moment.plays && !urgent && !helped && helpBox?.hidden !== false && !sad(`${play.reel.title} ${taught}`) && !talks?.at()?.now;
    const after = theirs ? note ?? (film ? lastStrip({ player, show, words: play.changed ? '' : sky }) : undefined) : windUpThen(bow, { player, show, home: reelieHome(cast, taught), winds, language: play.language ?? play.reel.language });
    if (taught && (!theirs || note || (film && !play.changed))) end.over = holding ? `. ${document.getElementById('watch-next-says').textContent}` : maker ? yours() : 'The end.';
    if (film && !maker && holder.dataset.here === 'on') holder.querySelector('.reel-end [data-own]')?.replaceChildren(NEXT_SAYS.own);   // as at the end of one of the site's own questions
    if (end?.over && holding) end.own = { says: 'Ask your own', press: () => holder.querySelector('.reel-end [data-own]')?.click() };   // said before it, to press
    return { end, after };
  }

  // nothing to play, for good: Reelie under `sign`, and `words` under the picture. Nothing is offered to pass on, or to come
  const nothingToPlay = (sign, words) => {
    player.drop();   // the rest of it is not coming, and nothing plays it: one that failed as it played went on behind the sorry, by the space bar (25 Dec 2026)
    player.dropPress();   // nor what a press on Play waits for
    waiting = false;
    sorry = sign;
    player.canvas.setAttribute('aria-label', sign);   // the picture is of that alone
    big.hidden = true;   // and the big Play over the picture, on a page drawn ready to play
    root.classList.remove('big-shown');
    root.classList.add('is-sorry');   // there is nothing to play, so the buttons that play it go
    if (asked && named === asked) name.textContent = WRITING_TITLE;   // "Making your reel" stood over the sorry. Not what was asked, which may be somebody's own trouble
    player.forgetNames();   // nor any name to come, so the room kept for one goes
    if (maker) notes?.gone();   // nor anything to follow: whoever was sent it keeps the box, which makes one of their own
    requestAnimationFrame(draw);
    for (const send of sends) send.hidden = true;   // nothing to pass on
    for (const coming of document.querySelectorAll('.watch-foot [data-coming], #watch-again[data-coming]')) { coming.hidden = true; delete coming.dataset.coming; }   // nor to come
    noReel = true;
    lookAtKeys();   // nor to keep: Keep it put a reel there is not in Your reels. Delete it stays, for what was asked
    say(words);
    if (started) player.setWords([words], 0);   // the lines under the picture are the player's by now: deleted as a friend watched, it said "Ready. Press Play" with no Play to press (24 Dec 2026)
  };

  /** Whoever made it has deleted it, and somebody was watching: the page says so, nothing under it goes on offering it, and no answer from before it went brings any of it back. */
  let wiped = false;
  const deleted = () => {
    if (wiped) return;
    wiped = unmade = started = true;
    sayAbove();
    forgetMine(mine, id);
    if (stage) tab('');
    for (const its of document.querySelectorAll('#watch-keep, #watch-kept, #watch-again, #watch-checked, #sheet')) its.hidden = true;
    nothingToPlay('THIS REEL HAS GONE', GONE_SAYS);
  };

  // Whoever made a reel may change a line of it while somebody watches it (line.js). They hear it out as it began, every line of
  // it, and as it ends the page asks for it once more, so that Play again has the new line. Whoever made it has it already.
  let changes = 0, turned = false;   // and whether it plays with its answer last (askFirst), so no scene of it is where it was
  root.addEventListener('reelend', async () => {
    try {
      const play = await (await fetch(`/r/${id}/play.json`, { cache: 'no-store', headers: owned })).json();
      if (play.state === 'gone') { deleted(); return; }
      if (wiped || turned || play.state !== 'ready' || (play.changed ?? 0) === changes || !readable(play.reel)) return;
      changes = play.changed ?? 0;
      player.takeScenes(readReel(play.reel, player.show.plays).scenes, local(play.clips));
      heed(play);
      sayPaper(play);
      endAs(play);
      root.dispatchEvent(new CustomEvent('reelline', { bubbles: true, detail: {} }));
    } catch { /* no internet for now: it plays again as it was */ }
  });
  // A line with no recording to play (narrator.js): the reel is asked for again, as what it says may have changed since this page
  // looked, or a recording come. How it went is told to the service (tellUnheard).
  root.addEventListener('reelmissing', async ({ detail }) => {
    if (detail.how !== 'asked') { tellUnheard(id, detail); return; }
    try {
      const play = await (await fetch(`/r/${id}/play.json`, { cache: 'no-store', headers: owned })).json();
      // deleted as somebody watched it, its lines went by in silence to an end that offered to send it on (25 Dec 2026)
      if (play.state === 'gone') { deleted(); return; }
      // a friend who guessed hears the answer last (askFirst): the reel in its own order said one line twice, and never the answer (25 Dec 2026)
      if (turned && play.clips) player.takeClips(local(play.clips), false, play.guesses);
      else if (play.reel && play.clips) player.takeReel(play.reel, local(play.clips), play.state === 'recording', play.guesses);
    } catch { /* the narrator looks again for what it had */ }
  });
  root.addEventListener('reelline', (e) => { if (e.detail.changes) changes = e.detail.changes; });

  const slips = own?.key ? startSlips({ player, id }) : null;   // for whoever made it of a letter they were sent: where the letter says each thing
  let news = { state: '', since: 0 };   // what the service last said of it, and since when
  const inquire = asker();
  async function look() {
    let play;
    try {
      play = await inquire(`/r/${id}/play.json?seen=${encodeURIComponent(seen)}`, { cache: 'no-store', headers: { ...placeHeaders(), ...owned } });   // where the visitor is, for a reel to play instead, if no reel could be made
    } catch {
      play = { state: 'unreachable' };
    }
    if (wiped) return;   // asked before it went, and answered after: it brought back Send it over the sorry
    slips?.take(play.slips);
    if (play.pictures?.scenes) { scenes = play.pictures; draws = drawersOf(scenes, moment.plays ? youAs(readYou(deviceStorage())) : null); }
    if (play.pictures?.things) things = thingsOf(play.pictures);
    if (play.pictures?.mark) seen = play.pictures.mark;
    stepTo(stepOf(play));
    if (play.state !== 'unreachable') stopShown(play.state);
    called(play.title);
    leadBack(play.follows);
    sayChecked(play.checked);
    // an ask that reached nobody says nothing of it: heard as an answer, a letter's reel was made of "a question alone", so who to ring jumped over it, it left Your reels, and the
    // words it was asked with went from the tab (25 Dec 2026)
    if (play.state !== 'unreachable') { heed(play); sayPaper(play); }
    sayHelp(play.help);
    if (play.state === 'ready' && !play.help) nowChecked();   // a question about money with no official page of its own is told nothing more once it is checked: "Nobody has checked this reel yet" stayed until the page was opened again
    if (maker && play.cannot) {
      const line = document.getElementById('watch-logo');
      line.textContent = cannotSays(play.cannot) ?? line.textContent;
      line.hidden = false;
    }
    speaks(play.language ?? play.reel?.language);
    // if whoever is watching made this reel, their list of reels learns its name; one that came to nothing comes off it
    if (play.state === 'failed' || play.state === 'gone') forgetMine(mine, id);
    // the notes it was asked for with on the home page are done with once it is made, and go back there if it was not
    const settled = play.state === 'ready' || play.state === 'failed' || play.state === 'gone';
    const back = settled ? settleAsked(tabStorage(), id, play.state === 'ready', { paused: play.paused === true, fine: play.unread !== true }) : [];
    if (!settled && play.state !== 'unreachable' && play.state !== 'writing' && !play.unsaid) updateMine(mine, id, { title: play.title });   // by name only once it is known to be nobody's trouble
    // a reel made here, counted once it is written, by whoever made it: what it is about, never what it says. One that was
    // kept ready (a thing to try) is written the moment it is asked for, so its page never sees it being recorded.
    if (play.about && maker && firstTime(id)) count('reel_made', aboutReel({ name: id, ...play.about }));
    if (play.state === 'ready' && !started && !readable(play.reel)) {
      // the service has it, but the player cannot read it (readable in reels.js): its page says so, and offers nothing that
      // would pass it on or keep it. Play did nothing here, and nothing said why (18 Dec 2026)
      for (const keeping of document.querySelectorAll('#watch-keep, #watch-kept, #watch-again')) keeping.hidden = true;
      nothingToPlay(CANNOT_PLAY.sign, CANNOT_PLAY.words);
      return;
    }
    if (play.state === 'ready') {
      waiting = false;
      changes = play.changed ?? 0;
      if (!('away' in holder.dataset)) openedMine(mine, { id, title: play.unsaid ? '' : play.title });   // to the top of Your reels, made here or not
      if (started) {
        player.takeReel(play.reel, local(play.clips), false);   // the last of Peter's lines, for a reel already playing, and what has been put right in it
        if ((play.taught ?? null) !== (opened?.taught ?? null) || (play.stands ?? false) !== (opened?.stands ?? false)) endAs(play);
      } else begin(play, false);
      for (const send of sends) send.hidden = false;
      // what kept its room under the reel while it was made comes now, as far as it is shown below (Save once kept.js has
      // heard Peter's last line): the room kept for anything that is not, goes
      for (const coming of document.querySelectorAll('.watch-foot [data-coming]:not(#watch-keep)')) { coming.hidden = true; delete coming.dataset.coming; }
      document.getElementById('watch-kept').hidden = false;
      // and whoever made it can change a line of it, once every line of it is read
      if (own) startLines({ player, id, key: own.key, raw: play.reel, local, were: play.were, onSay: lineSent, onChange: lineChanged });
      if (holder.dataset.here === 'on') {
        notes?.ready();
        const again = document.getElementById('watch-again');   // for whoever made it (site.css), in the room it kept
        again.hidden = false;
        delete again.dataset.coming;
      }
      return;
    }
    if (play.state === 'gone' && started) { deleted(); return; }   // while the last of it was being recorded
    if (play.state === 'failed' || play.state === 'gone') {
      unmade = true;
      sayAbove();
      // it can have failed before Claude had read what was typed: asked on, as while one plays, so that who to ring still comes (24 Dec 2026)
      if (play.state === 'failed' && !moment.known) for (const ms of [1000, ...HEARS_MS]) setTimeout(() => hearAgain(), ms);
      if (stage) tab(play.state === 'failed' ? 'Not made: ' : '');
      nothingToPlay(play.state === 'gone' ? 'THIS REEL HAS GONE' : 'NO REEL THIS TIME', play.state === 'gone' ? GONE_SAYS : failedSays(play.error, { paused: play.paused === true, kept: back.length > 0, givenBack: play.givenBack === true, wont: play.wont }));
      if (play.givenBack) oneMore();
      if (play.state === 'failed') {
        // no reel could be made for anyone just then (no credit left): something else would fail too. Where a reel kept
        // ready is about what was asked, it is named, to play here and now (playInstead); where none is, the page says the
        // words asked about wait in the box for later (settleAsked) and leads back to them, offering nothing unasked
        const retry = document.getElementById('watch-retry');
        if (play.paused) Object.assign(retry, { textContent: pausedLink(back.length > 0), href: PAUSED_HREF });
        if (beside && back.length) Object.assign(retry, { textContent: pausedLink(true), href: besideBox });   // asked beside a reel: they wait in its box
        if (play.paused && typeof play.instead === 'string' && play.instead.trim()) playInstead(retry, play.instead.trim());
        retry.hidden = false;
        // told to try again, with "Try something else" the one way on, whoever did not press it never knew that their words were kept (29 Dec 2026)
        if (!play.paused && back.length && TRY_AGAIN.test(play.error)) retry.textContent = pausedLink(true);
      }
      return;
    }
    // there is nothing to send until it is written, and it is not offered until it can be played: while its voice was added
    // a big gold Send it under the reel was the one thing on a phone's screen asking for a press, while there was nothing to
    // do but wait (flow round 1216d, Tia). Its link is good as soon as it is written, so it comes as the reel can be played
    const soon = ['queued', 'writing'].includes(play.state) || (play.state === 'recording' && !started && !play.playable);
    // but Put it on my website comes with Save, once every line is read: until then it stood by itself at the right of the room Save keeps (24 Dec 2026)
    // An ask that reached nobody leaves them as they were: over a reel not yet made they came, gold, for as long as the line was down (25 Dec 2026)
    if (play.state !== 'unreachable') for (const send of sends) send.hidden = soon || (play.state === 'recording' && 'website' in send.dataset);
    if (started) {
      if (play.state === 'recording' && play.clips) {
        player.takeReel(play.reel, local(play.clips), true, play.guesses);   // the lines read since, and any words or picture put right
      }
    } else if (play.state === 'recording' && play.playable && readable(play.reel) && play.clips) {
      started = true;
      begin(play, true);
    } else {
      now = { ...play, stoodFor: chosenLost(play) };
      if (!waiting) {   // a reel the page said was made, which the service cannot hand over now (as when the internet is gone): it waits after all
        waiting = true;
        playable(false);
        requestAnimationFrame(draw);
      } else if (calm()) requestAnimationFrame(draw);   // held still, the picture is drawn again only when there is news
      // in how many seconds it can be played, never more than the wait said before
      const steady = steadyReady(readyIn, play.readyIn, Date.now());
      readyIn = steady.kept;
      const wait = waitingFor({ ...now, readyIn: steady.readyIn }, 0, draws.length);
      if (stop?.hidden === false && stopSays) say(stopSays);
      else say(wait.words, wait.plain, wait.sign);
    }
    // twice as often until there is something of theirs to show: the pictures picked for it come within a second or two
    if (play.state !== news.state) news = { state: play.state, since: performance.now() };
    setTimeout(look, askAgainIn(play.state, performance.now() - news.since, !things.length && !draws.length));
  }
  look();
}
