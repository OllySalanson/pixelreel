// The player on the website: plays a reel inside the markup service/site.mjs writes for it
// (playerHtml). It is the real player underneath (the same timing, narrator, kit and
// transitions as src/main.js), with the site's own buttons round it, and any number can sit
// on one page. Only one talks at a time, and none makes a sound until it is pressed.
import { screenKeeper } from './awake.js';
import { calm, onComfortChange } from './calm.js';
import { pick } from './choices.js';
import { sentenceAt, sentencesOf } from './follow.js';
import { keepsBehind, pacedClock, paceAfter, playsAt, rateOf } from './pace.js';
import { addressParts, beforeKeys, HUSHED, keepSound, keepStarts, lengthSaid, loadReel, readReel, ROOM, SOUND_KEPT, soundKeptOff, STILL, unreached, UNREACHED } from './reels.js';
import { deviceStorage } from './stored.js';
import { createKit, H, W } from '../../src/kit.js';
import { createNarrator } from '../../src/narrator.js';
import { againIn, againSays, saidNow, scenesOf, takeScenes } from '../../src/late.js';
import { titleFoot } from '../../src/pictures.js';
import { Player, sceneNews } from '../../src/player.js';
import { INTRO } from '../../src/reel.js';
import { clockTime, narrationMs } from '../../src/timing.js';
import { heldKeys, holdBar, PULSE_ICONS, PULSE_MS, pulseFor, swipeAsks } from '../../src/touch.js';
import { transitionMs } from '../../src/transitions.js';

/** Said under the picture while a scene waits for its line, in a reel that plays while Peter records it (as the player in a chat says: src/words.js). */
const FRAME_MS = 44;                          // about 20 frames a second, as in the player itself: 50 less a little, or a screen's third picture, at 49.9 ms, was let go by (test/beat.test.js)
export const SILENCE = '/site/art/silence.mp3';
/** What the big Play says, and a screen reader is told, once it is pressed before its reel has come: boot.js says the same for a press before this script has. */
export const PRESSED = { button: 'Starting', told: 'Starting. It plays as soon as it is here.' };
const talkers = new Set();                    // everything on the page that can make a sound

/** Whether a playing scene waits for the internet to come back, to carry on in the same voice (narrator.js). */
const waitsForInternet = (state, narrator) => Boolean(state.playing && narrator?.lastSource === 'offline');

let onPhone = null;   // the player whose reel the phone shows on its lock screen: the one that played last
/** Gives the phone's own buttons (`phone`, its mediaSession) what each does, by name, or nothing (null). */
function phoneKeys(phone, keys) {
  for (const [name, press] of Object.entries(keys)) try { phone.setActionHandler(name, press); } catch { /* this phone has no such button */ }
}
globalThis.addEventListener?.('pagehide', () => onPhone?.leavePhone());   // and none of it stays there once its page is left
let awake = null, awakeFor = null;   // what keeps the phone's screen on (awake.js), and the player it is kept on for: the one playing

/**
 * What a phone shows on its lock screen, and a car or a watch beside it, while scene `index`
 * of `reel` plays: the scene, the reel it is from, and Reelie. Of one that somebody asked for (`hushed`), only that it is Pixel Reel:
 * anybody may pick the phone up, and need not unlock it (hush).
 */
export const nowPlaying = (reel, index, hushed = false) => ({
  ...(hushed ? { title: 'Pixel Reel', artist: '', album: '' } : { title: `${index + 1}. ${reel.scenes[index].title}`, artist: reel.title, album: 'Pixel Reel' }),
  artwork: [192, 512].map((size) => ({ src: `/site/art/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' }))
});

/**
 * Whether a screen is a phone held on its side: wider than it is tall, too short for a reel
 * with its words and buttons under it, and with no mouse (`mouse` is whether it has one: a
 * small window on a computer is not a phone). There a reel fills the screen when it is played.
 */
export const onItsSide = ({ width, height, mouse = false }) => !mouse && width > height && height <= 500;

/** How often the page looks for itself whether a full screen that was asked to go has gone. */
const LOOKS_MS = 500;

/** Whether the screen itself is on its side, which it says as it is turned, before the page is laid out again; an iPhone before iOS 16.4 has only the window's word for it. */
const sideways = () => (globalThis.screen?.orientation?.type ? screen.orientation.type.startsWith('landscape') : Math.abs(globalThis.orientation ?? 0) === 90);

/**
 * Marks the page while two fingers have made it bigger (`view`, the visual viewport): then a finger drawn across a reel's picture
 * moves about in it (site.css), and asks for no other scene.
 */
export function markNear(root, view) {
  const look = () => root.toggleAttribute('data-near', view.scale > 1.05);
  view.addEventListener('resize', look);
  look();
}
if (globalThis.visualViewport && globalThis.document) markNear(document.documentElement, globalThis.visualViewport);

/** Quietens everything on the page that is talking, except `keep`. */
export function hush(keep = null) {
  for (const talker of talkers) if (talker !== keep) talker.pause();
}

/** Has `player` pause where the page puts it away as somebody signs in or out: the front page's letter is for whoever is new, and went on talking with nothing to press (25 Dec 2026). */
export function hushUnseen(player) {
  addEventListener('pixelreel-account', () => { if (!player.root.getClientRects().length) player.pause(); });
}

/** Adds something with a pause() to the things only one of which talks at a time. */
export function addTalker(talker) { talkers.add(talker); }

/** Whether the sound is off: as it was last left, or, where the browser keeps nothing, as this page is marked. */
export const isQuiet = () => soundKeptOff(deviceStorage()) || globalThis.document?.documentElement?.dataset.sound === 'off';

/**
 * Takes the sound as it was last left somewhere else: in another tab, or on the page this one was left for, which Back comes back from. Switched off there, it was on
 * here, and the next press on Play spoke out loud in a quiet room (25 Dec 2026). Switched on there, nothing here that is playing starts to talk by itself.
 */
export function soundElsewhere(storage = deviceStorage()) {
  if (!storage) return;   // a browser that keeps nothing: this page alone knows
  const muted = soundKeptOff(storage);
  if (!muted && [...talkers].some((talker) => talker.player?.playing)) return;
  if (muted) document.documentElement.dataset.sound = 'off'; else delete document.documentElement.dataset.sound;
  for (const talker of talkers) talker.hearSound?.(muted);
}
globalThis.addEventListener?.('storage', (e) => { if (e.key === SOUND_KEPT) soundElsewhere(); });
globalThis.addEventListener?.('pageshow', (e) => { if (e.persisted) soundElsewhere(); });

/**
 * The browser's own voice, which reads a line that has no recording, made to read at a
 * clock's pace too: whatever rate the narrator gives it is the rate at the usual pace.
 */
const pacedUtterance = (clock) => window.SpeechSynthesisUtterance && class extends window.SpeechSynthesisUtterance {
  get rate() { return super.rate; }
  set rate(value) { super.rate = value * clock.rate; }
};

/**
 * Changes the words in `el`, by its letters where it holds nothing else: words put in as a new piece had the browser work out
 * the looks of the whole page again each time (its :has() rules), and trying every scene's name for its room took half of
 * what a press on a film took to show on a slow phone (24 Dec 2026).
 */
export function write(el, words) {
  const only = el.firstChild;
  if (only && only === el.lastChild && only.nodeType === 3 && words) only.data = words;
  else el.textContent = words;
}

/** Fits what stands in the keys' row to the reader's letters: the steps of a reel being made, and how long a reel is on the one Play, which says it only where there is room. */
function fitKeys(keys) {
  fitSteps(keys.querySelector(':scope > .reel-steps'));
  keys.classList.remove('no-long');
  const play = keys.querySelector(':scope > .reel-play'), said = play?.querySelector?.(':scope > .on');
  if (said && said.getBoundingClientRect().width > insideOf(play) + 0.5) keys.classList.add('no-long');
}

/** The room inside a button's padding, in pixels: 0 where its look cannot be read. */
function insideOf(button) {
  const look = globalThis.getComputedStyle?.(button);
  return look ? button.clientWidth - parseFloat(look.paddingLeft) - parseFloat(look.paddingRight) : 0;
}

/**
 * The steps over the buttons while a reel is made (watch.js), fitted to their row, each way
 * keeping words for as long as it can (site.css): `snug`, closer together from edge to edge,
 * then `smaller`, closer still in smaller words; then `crowded`, only the step it is at with its
 * word (OpenDyslexic at the biggest, on a phone); and last `bare`, without even that word,
 * which is said to a screen reader alone. The line under the picture says the same in words.
 */
function fitSteps(steps) {
  if (!steps) return;
  const ways = ['snug', 'smaller', 'crowded', 'bare'];
  steps.classList.remove(...ways);
  for (const way of ways) {
    if (steps.scrollWidth <= steps.clientWidth + 1) return;
    steps.classList.add(way);
  }
}

/**
 * Writes what a reel's end says (`end`, from endOf in reels.js: what it taught, as an answer where it answered a question,
 * and what it was made from) into `line`, in the room the reel's other words keep under its picture (`words`) and no
 * more, so nothing under the picture moves as the reel opens or ends: all of it where it fits, or else what it taught with
 * what goes in front of it, or else what it taught alone, or else what it was made from alone. Room for all of it from the
 * first would have moved everything under the picture as a reel began, on a page that waited for it (flow round 1216c,
 * Kai). What it taught is in the reel's language (`lang`), as its writer wrote it.
 */
export function fitEnd(line, words, end, lang = null) {
  if (!line?.isConnected || !end) return;
  const label = end.label ?? '';
  const ways = [[label, end.taught, end.from], [label, end.taught, ''], ['', end.taught, ''], ['', '', end.from]]
    .filter(([, taught, from]) => taught || from)
    .filter((way, i, all) => all.findIndex((other) => other.join('\n') === way.join('\n')) === i);
  const write = (way) => {
    const parts = [];
    for (const [className, text] of [['end-label', way[0]], ['end-taught', way[1]], ['end-from', way[2]]]) {
      if (!text) continue;
      if (parts.length) parts.push(' ');
      parts.push(Object.assign(document.createElement('span'), { className, textContent: text }, className === 'end-taught' && lang ? { lang } : {}));
    }
    // what it taught is in the picture too, large (show.after): under it, where that shows, this stands in its place (site.css)
    if (end.over) {
      const over = Object.assign(document.createElement('span'), { className: 'end-over-says', textContent: end.over });
      if (end.own) {   // and a way on from there: the words to press, and what they do
        const own = Object.assign(document.createElement('button'), { className: 'plain-btn', type: 'button', textContent: end.own.says });
        own.addEventListener('click', end.own.press);
        over.prepend(own);
      }
      parts.push(' ', over);
    }
    line.replaceChildren(...parts);
  };
  if (!words.offsetWidth) { write(ways[0]); return; }   // not to be seen (a full screen has no words under its picture): fitted when it is
  line.hidden = true;
  const room = words.getBoundingClientRect().height;
  line.hidden = false;
  for (const way of ways) {
    write(way);
    if (line.getBoundingClientRect().height <= room + 0.5) return;
  }
}

/** What a name the page gives while a reel is made is measured beside: a length, whose room is kept beside it though none shows yet (min-width, site.css). */
const LENGTH_ROOM = '0:00';

/**
 * Of the times a reel `total` milliseconds long shows while it plays, "0:00 / 0:47" to "0:47 / 0:47",
 * the one that takes most room by `width`: the pixel font's figures are not all one width ("0:11 / 0:47"
 * is 7 pixels narrower than "0:47 / 0:47"), and a scene's name beside it takes the room the widest leaves.
 */
export function widestTime(total, width) {
  let widest = '', most = -Infinity;
  for (let at = 0; at <= total; at += 1000) {
    const text = `${clockTime(at)} / ${clockTime(total)}`, room = width(text);
    if (room > most) [widest, most] = [text, room];
  }
  return widest;
}

/** How wide a text is in `el`'s letters, by a canvas, without laying the page out; or where none can measure, how long it is. */
function widthIn(el) {
  const pen = globalThis.document?.createElement('canvas').getContext('2d');
  if (!pen || !globalThis.getComputedStyle) return (text) => text.length;
  const look = getComputedStyle(el);
  pen.font = `${look.fontStyle} ${look.fontWeight} ${look.fontSize} ${look.fontFamily}`;
  return (text) => pen.measureText(text).width;
}

/** Sizes a canvas showing a 320 x 180 picture so each of its pixels is a whole number of the screen's. */
export function fitCanvas(canvas) {
  const wide = canvas.getBoundingClientRect().width * (window.devicePixelRatio || 1);
  const scale = Math.max(2, Math.min(8, Math.ceil(wide / W)));
  if (canvas.width !== W * scale) { canvas.width = W * scale; canvas.height = H * scale; }
}

/** Whether a press is the second (or third) of a double-click, as the browser counts it; never a key's, which counts 0. */
export const secondOfTwo = (e) => e.detail > 1;

/** How long after its rate has changed the pictures are set to where the voice is, each time (matchVoice), in ms. */
const MATCH_MS = 400;
/** How long the pointer rests over a reel that plays before the button in its picture's corner goes (stir), in ms. */
export const RESTS_MS = 2500;

// what a press or a finger on the picture asks is the same in the one-page player (src/touch.js)
export { PULSE_MS, pulseFor, SWIPE_MS, SWIPE_PX, swipeAsks } from '../../src/touch.js';

/** How far along the reel each key goes, in milliseconds, with the keyboard on the bar under the picture (Home and End go to its ends). */
const ALONG = { ArrowLeft: -5000, ArrowDown: -5000, ArrowRight: 5000, ArrowUp: 5000, PageDown: -30000, PageUp: 30000 };
/** What Space presses, so the reel leaves it alone there. */
const PRESSED_BY_SPACE = 'button, summary, [role="button"]';
/** Where a key is somebody writing or choosing, or in a panel over the page: never the reel's. */
const KEYS_ITS_OWN = 'input, textarea, select, [contenteditable], dialog';

/**
 * What a key asks of a reel: 'toggle' (Space, or K as on a video's page), 'next' and 'back'
 * (the arrows), 'sound' (M), 'full' (F), 'leave' (Escape, from a screen it fills where the
 * browser could not), or null. Never with Ctrl, Alt or the command key, which are the
 * browser's; nor Space on a button (`onButton`), which presses the button.
 */
export function keyAsks({ key = '', altKey = false, ctrlKey = false, metaKey = false } = {}, { onButton = false, filling = false } = {}) {
  if (altKey || ctrlKey || metaKey) return null;
  if (key === ' ') return onButton ? null : 'toggle';
  if (key === 'ArrowRight') return 'next';
  if (key === 'ArrowLeft') return 'back';
  if (key === 'Escape') return filling ? 'leave' : null;
  return { k: 'toggle', m: 'sound', f: 'full' }[key.toLowerCase()] ?? null;
}

/** A move to another scene asked for with a key: told to a screen reader even while Peter talks (sceneNews). */
function asking(site, move) {
  site.asked = true;
  try { move(); } finally { site.asked = false; }
}

export class ReelPlayer {
  /**
   * @param {HTMLElement} root   the .reel element playerHtml wrote
   * @param {{ onEnd?: () => void, onPast?: () => boolean, hasPast?: () => boolean }} [options]   onEnd
   *   is called when a reel has played to its end; onPast when Next is pressed on its last
   *   scene, and returns true if it has dealt with it (by moving on to another reel, say);
   *   hasPast says, without going anywhere, whether onPast would
   */
  constructor(root, { onEnd = () => {}, onPast = () => false, hasPast = () => false } = {}) {
    const find = (cls) => root.querySelector(`.${cls}`);
    this.root = root;
    this.onEnd = onEnd;
    this.onPast = onPast;
    this.hasPast = hasPast;
    this.heldDown = heldKeys();   // a key held down presses once
    this.canvas = root.querySelector('canvas');
    this.g = this.canvas.getContext('2d');
    this.px = createKit(this.g);
    this.big = find('reel-big');
    this.seek = find('reel-seek');
    this.fill = find('reel-seek-fill');
    this.title = find('reel-title');
    this.capRoom = find('cap-room');   // on a made reel's page, till its names are here (holdCaption)
    this.time = find('reel-time');
    this.words = find('reel-words');
    this.live = find('reel-live');
    this.playKey = find('reel-play');
    this.soundKey = find('reel-sound');
    this.speedKey = find('reel-speed');
    this.fullKey = find('reel-full');
    this.pressed = Boolean(root.pixelreelPressed);   // Play was pressed before this script had come: boot.js kept it, with the sound started in that press
    this.audio = root.pixelreelPressed ?? new Audio();
    this.audio.preload = 'auto';
    this.clock = pacedClock();   // the reel's own clock, which the pace chosen slows or quickens
    this.show = null;          // what is loaded: see loadReel
    this.player = null;
    this.intro = true;         // nobody has pressed anything yet
    this.names = [];           // names the page gave it before it opened, while the reel was made (keepNameRoom)
    // words the page gave it to keep room for, never shown (a made reel's page: words as long as its longest scene's)
    this.held = [...this.words.children].filter((p) => p.hasAttribute('data-held')).map((p) => p.textContent);
    // and all the wait said, or might have, each sentence kept whole (data-wait, playerHtml): kept once the reel the page
    // waited for opens, never shown. Its longest, "Pixel Reel is adding the voice: scene 12 of 12. Not long now.", is a
    // line taller than any kept for a reel at 1366 x 650 and 320 x 700, and everything under the picture went up 31
    // pixels as the reel began (flow round, 16 Dec 2026)
    this.waitRoom = [...this.words.children].filter((p) => p.hasAttribute('data-wait'));
    this.visible = false;
    this.ticking = false;
    this.scrubbing = null;
    this.asked = false;   // whether a key has just asked for the scene that comes (asking)
    this.leaving = null;   // the browser's leaving of its full screen, while it does (leaveFull)
    // What the page offers when the reel ends: a .reel-end it writes straight after the
    // player (a way to send the reel on, the next one, how to get one). It goes over the last picture.
    this.end = root.nextElementSibling?.matches('.reel-end') ? root.nextElementSibling : null;
    if (this.end) {
      find('reel-screen').append(this.end);
      this.end.querySelector('[data-again]')?.addEventListener('click', () => this.start());
    }
    // Or a .reel-turn, which goes under the last picture and never over it: Again and the way to one's own, in the place of
    // the keys, under the last words said (takeTurn). Count Dracula's letter ended with him tucked up in his coffin, and
    // Play again and Make your own now lay on top of him (24 Dec 2026).
    if (root.nextElementSibling?.matches('.reel-turn')) this.takeTurn(root.nextElementSibling);
    talkers.add(this);
    if (isQuiet()) this.showSound(true);   // switched off on an earlier reel, or before this script came: its key says so before the reel has come
    root.pixelreel = this;     // a small window into the player, for automated checks and the curious
    this.nextKey = find('reel-next');
    this.wire(find('reel-back'), this.nextKey);
    new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; this.wake(); }).observe(root);
    this.stayInSight();
    this.keys = find('reel-keys');
    // the end's reach is measured last, once the buttons and the names under the picture have settled
    // and on a reel's own page, the picture as big as leaves the whole player on the screen (fitScreen), measured again in the
    // frame after any change of its size: done as it is told of one, the change it makes would be told of in the same frame
    let fitting = 0;
    const fitSoon = () => { cancelAnimationFrame(fitting); fitting = requestAnimationFrame(() => { if (!this.locked) this.fitScreen(); }); };   // locked: the box a line is typed in is there, and is measured as it goes (close, line.js), so nothing round it moves
    new ResizeObserver(() => { fitCanvas(this.canvas); this.paint(performance.now()); this.fitKeys(); this.holdCaption(); this.standPlay(); this.markEndOver(); fitSoon(); }).observe(this.canvas);
    new ResizeObserver(fitSoon).observe(root);   // a name or words under the picture that take another line
    // letters changed, the words over the end may reach further, or less far, though the picture is as it was
    document.fonts?.addEventListener('loadingdone', () => { this.fitKeys(); this.holdCaption(); this.standPlay(); this.markEndOver(); this.fitScreen(); this.wake(); });   // a still picture is drawn again in its own letters
    new MutationObserver(() => { this.fitKeys(); this.holdCaption(); this.standPlay(); this.markEndOver(); this.fitScreen(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-font', 'data-size', 'data-space'] });
    onComfortChange(() => {
      this.setPace();
      if (this.player) this.changed(this.player.state);   // the words under the picture may have been asked for in full
      const first = this.words.firstElementChild;
      if (first && !first.childElementCount) first.textContent = keepStarts(first.textContent.replaceAll('\u00a0', ' '));   // two of its words are kept together in these letters, or not
      this.paint(performance.now());
      this.wake();
    });
    this.setPace();
  }

  /** Reads at the pace chosen (the key beside the sound's, or Easier reading), from this moment on, even in the middle of a line. */
  setPace() {
    const rate = this.rateNow();
    if (rate === this.clock.rate) { this.takeRate(rate); return; }
    // a recording that is playing goes on at the new rate without a break: only timers have to be set again, which it does as it plays
    const timed = this.player?.playing && !(this.narrator.lastSource === 'clip' && !this.audio.ended);
    const alone = this.player?._one;   // one line heard by itself still stops at its end
    if (timed) this.player.pause();
    this.takeRate(rate);
    if (timed) { this.player.play(); this.player._one = alone; } else this.matchVoice();
  }

  /**
   * Sets the pictures to where the voice is, looking `looks` times: a browser may hold the voice for a moment as its rate changes, for a
   * third of a second in Chromium from 2x to 0.8x and longer in Safari's, while the reel's own clock goes on.
   */
  matchVoice(looks = 8) {
    clearTimeout(this.matching);
    if (!looks || !this.player?.playing) return;
    this.matching = setTimeout(() => {
      if (this.narrator.lastSource === 'clip' && !this.audio.paused && this.audio.readyState >= 3) this.player.resync(Math.round(this.audio.currentTime * 1000));
      this.matchVoice(looks - 1);
    }, MATCH_MS);
  }

  /** Has the reel's clock and its voice go at `rate`. The key's number is paler while that is not yet the pace chosen (site.css). */
  takeRate(rate) {
    if (rate !== this.clock.rate) this.clock.setRate(rate);
    playsAt(this.audio, rate);
    this.speedKey?.classList.toggle('is-held', rate !== rateOf(document.documentElement.dataset.pace));
  }

  /**
   * The rate to read at: the pace chosen, but while the reel is still being recorded never one that comes to a line before it is
   * there (keepsBehind, pace.js). The service lets a player start by reckoning that it plays at the usual rate.
   */
  rateNow() {
    const chosen = rateOf(document.documentElement.dataset.pace);
    if (!this.coming || !this.player) return chosen;
    const { index, elapsedMs } = this.player, { reel, durations, clipFor } = this.show, told = (performance.now() - this.guessedAt) / 1000;
    return keepsBehind(chosen, reel.scenes.slice(index).map((scene, i) => {
      const clip = clipFor(scene), guess = this.guessed.get(scene.say), wait = guess?.readyIn - told;
      return { seconds: (clip ?? guess)?.seconds || durations[index + i] / 1000, wait: clip ? 0 : wait > 0 ? wait : null };
    }), elapsedMs / 1000);
  }

  /** The key beside the sound's: the next pace, for this reel and every other, kept as it is when it is chosen in Easier reading. */
  nextPace(e) {
    pick('pace', paceAfter(document.documentElement.dataset.pace));
    this.keepsKeyboard(e);
  }

  /**
   * Next: the next scene. On the last, the next reel where the page plays one after another
   * (onPast); otherwise the end of this one, as if it had been watched through, where the
   * page's offer is. Past the end there is nowhere to go: the end stays, with its offer.
   */
  onward() {
    const p = this.player;
    if (!p) return;
    this.intro = false;
    if (p.index < p.count - 1) { asking(this, () => p.next()); return; }
    if (this.onPast() || p.ended) return;
    this.righting = null;   // nor any of what puts it right
    p.seek(p.timeline.total);   // the very end of the last scene, where nothing is left to say
    if (!p.playing) p.play();   // and on from there, which is the end
  }

  /**
   * The button in the picture's corner lies over whatever stands last there, often a name ("Cold store" read "Cold s"). So while
   * the reel plays it goes, once the pointer has rested, as in any video player, and is back as soon as the pointer moves, the
   * reel is paused or ends, or the keyboard comes to it (is-rested, site.css). Beside the bar, on a phone, it is over nothing and stays.
   */
  stir() {
    clearTimeout(this.resting);
    this.root.classList.remove('is-rested');
    if (this.goes) this.resting = setTimeout(() => this.root.classList.add('is-rested'), RESTS_MS);
  }

  /**
   * Back: the scene before. From the end, the last scene: the end names the reel, not that
   * scene, and Back from there went past it, to the one before (round 65).
   */
  backward() {
    const p = this.player;
    if (!p) return;
    this.intro = false;
    asking(this, () => { if (p.ended) p.goTo(p.index); else p.back(); });
  }

  /** Whether Next has nowhere to go: at the end of a reel, with no other reel after it. */
  nextRests(state) { return state.ended && !this.hasPast(); }

  wire(back, next) {
    this.big.onclick = () => { this.start(); this.fillOnItsSide(); };
    // the second press of a double-click is the first one's, not a press of its own: the big Play goes as it starts the
    // reel, so the second landed on the picture and paused it at once, at 0:00 with no Play to press (round 134, Priya)
    this.canvas.onclick = (e) => { if (!secondOfTwo(e) && !this.swiped) this.toggleShown(); };
    // A finger drawn across the picture goes on a scene, or back one, as stories and pictures in a row do on a phone:
    // it did nothing, and the scenes could be moved only with Next and Back under the picture (overnight rounds 1 and 4, a
    // teenager on a phone). Up and down still moves the page (site.css leaves that to the browser); a mouse is not a finger.
    let drawn = null;
    this.canvas.addEventListener('pointerdown', (e) => { drawn = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY, at: e.timeStamp, id: e.pointerId }; });
    this.canvas.addEventListener('pointercancel', () => { drawn = null; });
    this.canvas.addEventListener('pointerup', (e) => {
      const from = drawn;
      drawn = null;
      if (!from || from.id !== e.pointerId || !this.player) return;
      const asks = swipeAsks({ dx: e.clientX - from.x, dy: e.clientY - from.y, ms: e.timeStamp - from.at });
      if (!asks) return;
      // should the browser count the finger's lift as a press as well, it is not one: the reel is not paused by it
      this.swiped = true;
      setTimeout(() => { this.swiped = false; }, 400);
      if (asks === 'next') this.onward(); else this.backward();
    });
    this.playKey.onclick = (e) => { if (!secondOfTwo(e)) this.toggle(); };
    const onward = () => this.onward();
    back.onclick = () => this.backward();
    next.onclick = onward;
    this.soundKey.onclick = () => this.toggleSound();
    if (this.speedKey) this.speedKey.onclick = (e) => this.nextPace(e);
    if (this.fullKey) {
      this.fullKey.hidden = false;   // it needs this script, so it is not seen without it (site.css), nor on a page kept from before that said so itself
      this.fullKey.onclick = (e) => this.pressedFull(e);
      this.root.addEventListener('pointermove', () => this.stir());
      this.root.addEventListener('fullscreenchange', () => this.filled(document.fullscreenElement === this.root));
      globalThis.addEventListener?.('resize', () => this.settle());
      // the screen's own event, in which a browser will fill the screen with no press
      const turned = () => this.turned();
      if (globalThis.screen?.orientation?.addEventListener) screen.orientation.addEventListener('change', turned);
      else globalThis.addEventListener?.('orientationchange', turned);
    }
    this.root.addEventListener('keydown', (e) => {
      if (e.repeat && e.key === 'Enter' && e.target.closest('button')) e.preventDefault();   // held, it presses the button once
      else this.keyed(e);
    });

    const toPointer = (e) => {
      const box = this.seek.getBoundingClientRect();
      this.player.seek(Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * this.show.line.total);
    };
    holdBar(this.seek, {   // a finger that means to move the page moves nothing here
      ready: () => Boolean(this.player),
      grab: (e) => {
        this.intro = false;
        this.scrubbing = { resume: this.player.playing };
        this.player.pause();   // scrub with the picture held, then carry on from wherever it lands
        toPointer(e);
      },
      along: toPointer,
      drop: () => {
        const { resume } = this.scrubbing;
        this.scrubbing = null;
        if (resume) this.start();
      }
    });
    this.seek.addEventListener('keydown', (e) => {
      if (!this.player) return;
      const step = ALONG[e.key];
      const to = step ? this.player.positionMs + step : e.key === 'Home' ? 0 : e.key === 'End' ? this.show.line.total : null;
      if (to === null) return;
      e.preventDefault();
      if (this.heldDown(e, true)) return;
      this.intro = false;
      asking(this, () => this.seekTo(to));
    });
  }

  /**
   * A key pressed for the reel: Space or K plays and pauses it, the arrows go on and back a
   * scene, M switches the sound, F fills the screen, and Escape leaves a screen it fills. The bar under the picture has the keyboard
   * once it is pressed, and takes the keys that move along it: every other is the reel's there too. None was, so Space, to pause,
   * sent the page down 600 pixels with the reel talking on (24 Dec 2026).
   */
  keyed(e) {
    if (this.locked || (e.target === this.seek && (Object.hasOwn(ALONG, e.key) || e.key === 'Home' || e.key === 'End'))) return;
    const asks = keyAsks(e, { onButton: Boolean(e.target?.closest?.(PRESSED_BY_SPACE)), filling: this.root.classList.contains('is-filling') });
    if (!this.player) { if (asks === 'toggle' && this.keepPress()) e.preventDefault(); return; }
    if (!asks) return;
    if (asks !== 'sound' && asks !== 'full') e.preventDefault();   // Space moves the page no further
    if (this.heldDown(e, asks === 'next' || asks === 'back')) return;
    if (asks === 'toggle') this.toggleShown();
    else if (asks === 'next') this.onward();
    else if (asks === 'back') this.backward();
    else if (asks === 'sound') this.toggleSound();
    else if (asks === 'full') { if (this.fullKey) this.toggleFull(); }
    else if (asks === 'leave') { e.stopPropagation(); this.toggleFull(); }   // not the dialog it may be in
  }

  /**
   * Has the reel take its keys wherever on the page the keyboard is, not only once it is in
   * the player: for a page that is one reel's, as a video's page does and as the player in a
   * chat does (src/main.js). On a made reel's page at 1280 x 800, Space, K, the arrows, M and F
   * did nothing until the player had been clicked (overnight round 1, a first visit). Not while
   * someone is writing (the box), nor in a panel over the page, nor Space on a button, which
   * presses it.
   */
  takePageKeys() {
    document.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || this.root.contains(e.target) || e.target?.closest?.(KEYS_ITS_OWN)) return;
      this.keyed(e);
    });
  }

  /**
   * The button in the corner, pressed. Pressed with a mouse, it does not keep the keyboard: Space, pressed next
   * to stop the reel, pressed the button again instead, so the reel shrank back into the page and talked on (23 Dec
   * 2026, a teacher at a class's board). The reel has it. Pressed with a key it stays where it was, for that key to
   * press it again, and so it does under a finger, where a screen reader would lose its place.
   */
  pressedFull(e) {
    this.toggleFull();
    this.keepsKeyboard(e);
  }

  /** Gives the keyboard to the reel after a press with a mouse on a key that would keep it (pressedFull): Space, pressed next, is to stop the reel. */
  keepsKeyboard({ detail = 0 } = {}) {
    if (!detail || !matchMedia('(pointer: fine)').matches) return;
    this.root.tabIndex = -1;   // it can be given the keyboard, and Tab never stops on it
    this.root.focus({ preventScroll: true });
  }

  /**
   * Keeps a film that is playing before the eyes of whoever turns their phone on its side to see it bigger, opens a phone that
   * folds, or gives half its glass to a map: the page is laid out again, and the film went off the screen with its voice going on
   * (24 Dec 2026). Not for the little a phone's own address bar takes, nor while they type, as its keyboard takes half the glass.
   */
  stayInSight() {
    let wide = innerWidth, tall = innerHeight, seen = false, left = -Infinity;   // when it was last seen to go: Safari says so before it says that the phone was turned
    new IntersectionObserver(([entry]) => { if (seen) left = performance.now(); seen = entry.intersectionRatio >= 0.6; }, { threshold: 0.6 }).observe(this.canvas);
    this.watched = () => Boolean(this.player?.playing) && (seen || performance.now() - left < 500) && !document.activeElement?.matches('input, textarea');
    addEventListener('resize', () => {
      const turned = innerWidth !== wide || tall - innerHeight > 120;
      if (turned || innerHeight > tall) [wide, tall] = [innerWidth, innerHeight];
      if (!turned || !this.watched()) return;
      // two frames on, once the picture has the size it is to have there (fitScreen)
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const { top, bottom, height } = this.canvas.getBoundingClientRect(), shown = Math.min(bottom, innerHeight) - Math.max(top, 0);
        if (shown < Math.min(height, innerHeight) * 0.9) this.canvas.scrollIntoView({ block: 'center', behavior: 'instant' });
      }));
    });
  }

  /**
   * Fills the whole screen with the reel, or puts it back. The browser does it where it can
   * (Escape, or its own button, puts it back); where it cannot, as on an iPhone, the reel is
   * laid over the whole page instead, which looks the same. With `lock`, a phone is held on its side while it does.
   */
  async toggleFull({ lock = true } = {}) {
    if (document.fullscreenElement === this.root || this.root.classList.contains('is-filling')) { this.leaveFull(); return; }
    const over = () => this.filled(true, true);
    if (!this.root.requestFullscreen) { over(); return; }
    // a reel is wider than it is tall: a phone that will turn its screen on its side for it, does
    await this.root.requestFullscreen().then(() => (lock ? screen.orientation?.lock?.('landscape')?.catch(() => {}) : null), over);
  }

  /**
   * Takes the reel out of the full screen, if it fills it. Gives a promise kept once the page is
   * back: the browser leaves its full screen in its own time, and until it has, the page under it
   * cannot be scrolled to or given the keyboard (Make your own now, pressed at the end of a reel
   * that filled the screen, came out of it with the keyboard still on itself, not in the box).
   */
  leaveFull() {
    if (document.fullscreenElement === this.root) {
      this.leaving ??= new Promise((done) => {
        let left = false;
        const gone = () => { if (left) return; left = true; clearInterval(looks); this.leaving = null; this.settle(); done(); };
        const looks = setInterval(() => { if (document.fullscreenElement !== this.root) gone(); }, LOOKS_MS);
        document.exitFullscreen().catch(() => {}).then(gone);
      });
      return this.leaving;
    }
    if (this.root.classList.contains('is-filling')) this.filled(false);
    return this.leaving ?? Promise.resolve();
  }

  /**
   * Whether the browser will let this player make a sound without a press on this page, found
   * by starting it (silently): it will after a press on the page before that led here, in
   * most browsers, and not on a page opened cold from a link. Gives a promise of true or false.
   */
  soundAllowed() {
    this.audio.src = SILENCE;
    try {
      return Promise.resolve(this.audio.play()).then(() => true, () => false);
    } catch {
      return Promise.resolve(false);
    }
  }

  /**
   * On a phone held on its side there is no room for a reel with its words under it, so the
   * press that plays it also fills the screen with it, as the button in the corner would.
   * Call it in that press: a browser fills the screen only when asked by one. Turned upright, the phone gets its page back (turned).
   */
  fillOnItsSide() {
    if (!this.fullKey || this.root.classList.contains('is-full') || !onItsSide({ width: innerWidth, height: innerHeight, mouse: matchMedia('(pointer: fine)').matches })) return;
    this.byTurning = true;
    this.toggleFull({ lock: false });
  }

  /**
   * The phone was turned. While a reel is being watched that asks for a bigger picture, as with any video: it fills the screen, where its words and its
   * buttons were under the foot of it (24 Dec 2026), and turned upright it gives the page back. One filled by its button stays as it is. The size is the
   * screen's, as the page has not been laid out again yet.
   */
  async turned() {
    if (!sideways()) { if (this.byTurning) this.leaveFull(); return; }
    if (this.root.classList.contains('is-full') || this.root.closest('.embed-in') || !this.watched()) return;   // on somebody else's page the screen is not ours to take
    const sizes = [screen.width, screen.height];
    if (!onItsSide({ width: Math.max(...sizes), height: Math.min(...sizes), mouse: matchMedia('(pointer: fine)').matches })) return;
    this.byTurning = true;
    await this.toggleFull({ lock: false });
    if (!sideways()) this.leaveFull();   // turned back before the browser had filled it
  }

  /**
   * Puts right a page that has not been told what the browser did with its full screen. On a real Android phone turned upright, five times of five, Chrome
   * left it between 1.8 and 83 seconds later and never said so, and the film lay over the page with nothing in it (24 Dec 2026).
   */
  settle() {
    const { classList } = this.root, full = document.fullscreenElement === this.root;
    if (!classList.contains('is-filling') && classList.contains('is-full') !== full) this.filled(full);
  }

  /** Marks the reel as filling the screen or not: `over` when it is laid over the page because the browser would not do it. */
  filled(on, over = false) {
    if (!on) this.byTurning = false;
    this.root.classList.toggle('is-full', on);
    this.root.classList.toggle('is-filling', on && over);
    document.documentElement.classList.toggle('reel-filling', on && over);   // the page under it holds still
    // its name says what it does, so it is never "pressed" as well: "Leave full screen, pressed" was said to have left it
    this.fullKey.setAttribute('aria-label', on ? 'Leave full screen' : 'Fill the screen');
    for (const icon of this.fullKey.children) icon.classList.toggle('on', (icon === this.fullKey.firstElementChild) !== on);
    this.wake();
  }

  /**
   * Lets this player make a sound later, by starting it (silently) now. Phones only let a
   * page play sound from inside a press, so call this in the press, before any waiting.
   */
  unlock() {
    this.audio.src = SILENCE;
    this.audio.play()?.catch(() => {});
  }

  /** Loads the reel called `name` and shows its first scene, ready to play. */
  async load(name) {
    this.drop();
    this.loading = name;
    this.missing = null;
    let show;
    try {
      show = await loadReel(name);
    } catch (err) {
      if (this.loading === name) {
        const lost = err instanceof TypeError;   // the internet's doing, not the reel's
        if (!lost) this.title.textContent = 'This reel will not play';
        this.setWords([lost ? unreached(navigator.onLine) : err.message], 0);
        this.dropPress();
        this.missing = name;   // Play pressed again asks for it again
      }
      throw err;
    }
    if (this.loading === name) this.open(show);   // unless another reel was asked for while this one loaded
  }

  /** What may be told of this reel, for counting: what the page knew of it (`about`, see showOf), its name, how many scenes, and about how many seconds it runs, as first told, though it changes by a few as its last lines are recorded. Never its words. */
  facts() {
    const { name, reel, about, line } = this.show, seconds = this.show.seconds ??= Math.round(line.total / 1000);
    return { ...about, name, scenes: reel.scenes.length, seconds };
  }

  /**
   * Tells the page that this reel has begun to play ('reelplay'), has played a quarter of the way, half or three quarters
   * ('reelquarter', with `quarter` 1 to 3) or to its end ('reelend'), for counting (count.js, came.js), with its facts().
   */
  tell(what, more = {}) {
    this.root.dispatchEvent(new CustomEvent(what, { bubbles: true, detail: { ...this.facts(), ...more } }));
  }

  /**
   * Shows a reel that is already loaded (see showOf in reels.js), ready to play. With
   * `show.coming`, Peter is still recording it: the lines still to come are handed over as
   * they arrive (takeClips), and a scene whose line has not come yet waits for it.
   */
  open(show) {
    this.stop();
    const late = new Map(), clipFor = (scene) => late.get(scene.say) ?? show.clipFor(scene);
    this.begun = new Map();   // what each scene said when it was last begun, by number,
    this.ownEnd = null;   // what the reel's own end says, while that gives way to what was put right (tellAtEnd)
    this.owed = new Set();   // those that were wrong then and have not been told of it yet, and
    this.beganAt = null;
    this.righting = null;   // the scene that is being said again, as it was put right after somebody had heard it (saidWrong)
    this.late = late;
    this.coming = Boolean(show.coming);
    this.now = null;   // its scenes as they are by now, once they have changed since it was opened (takeReel)
    this.guessed = new Map();   // how long the lines still to come are likely to last, and in how many seconds each will be here, by their words (takeClips),
    this.guessedAt = 0;   // and when that was said
    this.unsaid = new Set();   // the scenes whose recording could not be had, by number: every word of theirs is shown
    this.show = { ...show, clipFor };
    const { reel, durations } = show;
    this.root.dataset.reel = show.name;
    this.root.dataset.opens = show.opens;
    this.placeBig();
    globalThis.document?.fonts?.ready.then(() => this.placeBig());   // the title is fitted in the pixel font, which may still be coming
    this.canvas.setAttribute('aria-label', `Pictures for: ${reel.title}`);
    const { timer, now } = this.clock;
    // show.lang: the reel's language, when the page knows it is not English (see watch.js), for the browser's own voice
    this.narrator = createNarrator({
      scenes: reel.scenes, clipFor: (scene) => (scene === reel.scenes[this.righting] ? againIn(late, scene.say) : null) ?? clipFor(scene), audio: this.audio, speech: window.speechSynthesis, Utterance: pacedUtterance(this.clock), lang: show.lang, timer, now,
      expecting: (scene) => this.coming && !clipFor(scene),   // still being recorded: waited for, not read in the browser's voice
      only: () => reel.scenes.some((scene) => clipFor(scene)),   // a reel that has recordings is never read by the device between them
      onMissing: (index, how) => this.unheard(index, how),
      onArrive: () => this.player?.resync(),
      onWait: () => { this.player?.stall(); if (this.player) this.showWords(); }, onSound: (ms) => this.player?.resync(ms),   // a recording slow to come: the pictures wait for the words
      onGoOn: () => this.start(),   // and gave it back (the call has ended)
      onHalt: (ms) => this.player?.pause(ms)   // the phone stopped the sound (a call, headphones out): paused where the words stopped, and Play carries on from there
    });
    this.player = new Player({ count: reel.scenes.length, narrator: this.narrator, durations, onChange: (state) => this.changed(state), timer, now, again: (next) => this.saidWrong(next), longer: () => this.over });
    this.player.muted = isQuiet();   // as it was left, on the reel before or the visit before
    this.intro = true;
    this.played = false;
    this.wasEnded = false;
    this.endedAt = null;   // when what comes after its last picture began to be drawn (after)
    this.root.classList.toggle('has-after', Boolean(show.after));
    this.shown = -1;
    this.fade = null;
    this.lastT = 0;
    this.lastStill = false;
    this.warmed = new Set();
    this.allWords = null;   // changed() writes the words in: the short captions, or every word Peter says
    this.markScenes();
    fitCanvas(this.canvas);
    this.changed(this.player.state);
    this.fitKeys();   // the Play key says how long the reel is by now
    this.standPlay();
    this.wake();
    this.root.dispatchEvent(new CustomEvent('reelopen', { bubbles: true }));   // for anything on the page that waits for a reel to play (sheet.js)
    if (!this.coming) this.root.dispatchEvent(new CustomEvent('reelready', { bubbles: true }));   // and for its last line (kept.js)
  }

  /** The progress bar's ticks, one where each scene after the first starts, and how long the reel is. */
  markScenes() {
    const { line } = this.show;
    this.seek.setAttribute('aria-valuemax', String(Math.round(line.total / 1000)));
    this.seek.tabIndex = 0;   // there is a reel to move along: a wait's bar is no stop for the keyboard
    this.seek.removeAttribute('aria-disabled');
    // and on the Play key, how long a press on it takes, where that key is the one Play (site.css). Not a guess, of a reel still being read
    if (this.coming) delete this.playKey.firstElementChild.dataset.long; else this.playKey.firstElementChild.dataset.long = lengthSaid(line.total);
    for (const tick of this.seek.querySelectorAll('.tick')) tick.remove();
    for (const at of line.starts.slice(1)) {
      const tick = document.createElement('div');
      tick.className = 'tick';
      tick.style.left = `${(100 * at) / line.total}%`;
      this.seek.appendChild(tick);
    }
  }

  /**
   * Takes the reel that is playing as it is by now, while it is still being made or as it is ready: `raw` (play.json's `reel`),
   * and with it its recordings so far (takeClips). What each scene says, shows and is heard in changes together (late.js), but
   * for the scene being said, which is taken once it has gone (changed).
   */
  takeReel(raw, clips, more, guesses) {
    if (!this.player) return;
    this.now = scenesOf(raw, this.show.reel.scenes.length, (each) => readReel(each, this.show.plays)) ?? this.now;
    const saying = saidNow(this.player, this.narrator);
    if (saying === null) this.begun.delete(this.player.index);   // it waits for its line: nobody has heard a word of it
    this.catchUp({ held: [saying, this.fade?.from], shown: this.player.index });
    this.takeClips(clips, more, guesses);
    if (this.player.ended) this.tellAtEnd();
  }

  /** Goes to `ms` into the reel, by a key of the bar. A line put right since is never said again as it was, wherever in it that lands. */
  seekTo(ms) {
    const again = this.player.playing && this.isOld();
    if (again) this.player.pause();
    this.player.seek(ms);
    if (again) this.start();
  }

  /** Whether the line of the scene that is on has been put right since the player had it. */
  isOld() {
    const at = this.player.index;
    return Boolean(this.now) && this.now[at].say !== this.show.reel.scenes[at].say;
  }

  /** Gives every scene but those `held` what it is by now (takeReel); the words under the picture are written again where they are others. True if any are. */
  catchUp(but) {
    const other = takeScenes(this.show.reel.scenes, this.now, but);
    if (!other) return other;
    this.allWords = null;
    this.root.dispatchEvent(new CustomEvent('reelwords', { bubbles: true }));   // for the scenes under the reel, which are printed (sheet.js)
    return other;
  }

  /**
   * Hears that scene `index` has no recording to play (the narrator's onMissing), and tells the page ('reelmissing'), which asks for the
   * reel again where it can (watch.js). Where its line goes `unsaid`, or `silent` as the device has nothing to play it on, every
   * word of it is put under the picture.
   */
  unheard(index, how) {
    if (how !== 'silent' && how !== 'heard') this.root.dispatchEvent(new CustomEvent('reelmissing', { bubbles: true, detail: { scene: index + 1, how } }));
    const wordless = how === 'unsaid' || how === 'silent';
    if (how === 'asked' || this.unsaid.has(index) === wordless) return;
    if (wordless) this.unsaid.add(index); else this.unsaid.delete(index);
    this.allWords = null;
    const seen = this.player.playing && this.keys?.getBoundingClientRect().bottom <= innerHeight;
    this.changed(this.player.state);
    if (seen) this.bringUp(this.keys);   // the whole of a line is longer: Pause went back under a small phone's screen by 62 to 89 pixels (26 Dec 2026)
    if (wordless && index === this.player.index) this.tellScene(this.player.state);
  }

  /** Holds the reel still while a line of it is typed (line.js), or lets it go: a stray thumb on the picture or the strip, or a key, played it on behind the box. */
  lock(on) {
    this.locked = on;
    for (const part of [this.canvas, this.seek, this.fullKey]) if (part) part.inert = on;
  }

  /** Shows scene `at` as `scene` (one of reelFromData's), as whoever made the reel types another line for it (line.js), standing as it does once it is said. */
  tryScene(at, scene) {
    if (!this.player) return;
    this.show.reel.scenes[at] = { ...this.show.reel.scenes[at], draw: scene.draw, title: scene.title, caption: scene.caption };
    this.intro = false;
    if (this.player.playing) this.player.pause();
    this.player.goTo(at, Math.max(0, this.show.durations[at] - 1));
    this.paint(performance.now());
  }

  /** Takes the reel as it is now (`scenes`, reelFromData's, and `clips`, its recordings), a line of it changed by whoever made it. What is on the screen stays as it is, but for what the line changed. */
  takeScenes(scenes, clips) {
    if (!this.player || scenes.length !== this.show.reel.scenes.length) return;
    this.now = null;   // what it was as it was made is behind it
    this.begun.clear();
    this.owed.clear();   // and what its maker changes, or puts back, told nobody anything wrong
    this.show.reel.scenes.splice(0, scenes.length, ...scenes);
    this.takeClips(clips, false);
    this.allWords = null;   // the words under the picture are written again, with the new ones
    this.changed(this.player.state);
    if (!this.locked) this.holdCaption();   // or once the box the line was typed in has gone
    this.wake();
  }

  /** Plays scene `at` by itself, for a line to be heard as it is now. */
  hearScene(at) { this.player?.playOne(at); }

  /**
   * The number of a scene that somebody has heard, or begun to, as it was before it was put right (the fact check, while the reel is still being made), or null: it is said
   * once more before the reel goes on to scene `next`, and says that it was wrong (putRight, late.js). Only where that has been recorded, and only of what is behind: a scene still to come says so as it comes (begins).
   */
  saidWrong(next = this.show.reel.scenes.length) {
    const { scenes } = this.show.reel;
    for (const [i, said] of this.begun) {
      const { say } = this.now?.[i] ?? scenes[i];
      if ((said === say && !this.owed.has(i)) || i >= next || !againIn(this.late, say)) continue;
      if (i === this.shown) { this.catchUp({ held: [] }); this.shown = -1; }   // the one that has just been said is what it is now
      this.owed.add(i);
      this.beganAt = null;
      return i;
    }
    return null;
  }

  /** Marks what scene `i` says as it begins to, and whether it is said to put right what was said before. */
  begins(i) {
    const { say } = this.show.reel.scenes[i], said = this.begun.get(i), anew = i !== this.beganAt;
    this.beganAt = i;
    if (said === say && !(anew && this.owed.has(i))) { if (this.righting !== i) this.righting = null; return; }
    const wrong = said !== undefined && (said !== say || this.owed.has(i)), again = wrong && againIn(this.late, say);
    this.righting = again ? i : null;
    this.owed[wrong && !again && this.coming ? 'add' : 'delete'](i);   // put right, with what tells them so still to be read: they have still to be told
    this.begun.set(i, say);
  }

  /** Somebody at the end already, who heard a line as it was, is told in words under the picture: nothing starts to talk by itself. */
  tellAtEnd() {
    const says = (i) => (this.now?.[i] ?? this.show.reel.scenes[i]).say, wrong = [...this.begun].filter(([i, said]) => (said !== says(i) || this.owed.has(i)) && againSays(this.late, says(i))).map(([i]) => i);
    if (!wrong.length) return;
    const words = wrong.map((i) => againSays(this.late, says(i))).join(' ');
    for (const i of wrong) { this.begun.set(i, says(i)); this.owed.delete(i); }
    this.ownEnd ??= { end: this.show.end, after: this.show.after, told: '' };
    this.ownEnd.told = `${this.ownEnd.told} ${words}`.trim();
    this.dropAfter();
    this.show.end = { taught: this.ownEnd.told };
    this.allWords = null;   // the words under the picture are written again, with these for the end
    this.changed(this.player.state);
    this.live.textContent = words;
  }

  /** "Put right" over the corner of the picture while a scene is said again, for whoever has the sound off, or was not listening the first time. */
  markRight() {
    if (this.righting === null && !this.rightMark) return;
    if (!this.rightMark) {
      this.rightMark = Object.assign(document.createElement('p'), { className: 'reel-right', textContent: 'Put right' });
      this.canvas.after(this.rightMark);
    }
    this.rightMark.hidden = this.righting === null || this.intro || this.player.ended || this.player.index !== this.righting;
  }

  /** How long the words that say a line was wrong take before the line itself, in ms: its picture waits for them, but with the sound off, where nothing says them. */
  get lead() { return this.player.muted ? 0 : this.over; }

  /** And how much longer the scene is for them: past its own length the end of the line, where what was put right is, is still being said. */
  get over() {
    if (this.righting === null || this.righting !== this.player?.index) return 0;
    const scene = this.show.reel.scenes[this.righting], told = againIn(this.late, scene.say), own = this.show.clipFor(scene);
    return told && own ? Math.max(0, told.seconds - own.seconds) * 1000 : 0;
  }

  /**
   * Takes the lines recorded so far, of a reel opened while Peter was still recording it
   * (`{ text, file, seconds }`, as play.json gives them), with `more` true while others are
   * still to come, and `guesses` (`{ text, seconds, readyIn }`) at how long those will be, and in how many
   * seconds each will be here, where that can be said. Each scene then lasts as long as its line; what is playing carries on.
   */
  takeClips(clips, more, guesses = []) {
    if (!this.player) return;
    for (const clip of clips ?? []) {
      if (typeof clip?.text === 'string' && typeof clip.file === 'string') this.late.set(clip.text.trim(), { url: clip.file, seconds: Number(clip.seconds) || 0 });
    }
    this.guessed = new Map((guesses ?? []).filter((guess) => typeof guess?.text === 'string' && guess.seconds > 0).map((guess) => [guess.text.trim(), { seconds: Number(guess.seconds), readyIn: Number(guess.readyIn) }]));
    this.guessedAt = performance.now();
    const was = this.coming;
    this.coming = Boolean(more);
    this.retime();
    if (!this.coming || this.rateNow() < this.clock.rate) this.setPace();   // at the pace chosen once every line is here; until then slower as soon as it must be, and quicker only as a scene begins (changed)
    if (was && !this.coming) this.root.dispatchEvent(new CustomEvent('reelready', { bubbles: true }));
  }

  /** Makes each scene as long as its line is now, or as it is guessed to be; what is playing carries on. */
  retime() {
    const durations = this.show.reel.scenes.map((scene) => narrationMs(scene, this.show.clipFor(scene) ?? this.guessed.get(scene.say) ?? null));
    this.player.retime(durations);
    Object.assign(this.show, { durations, line: this.player.timeline });
    this.markScenes();
    this.second = this.saidAt = -1;   // the time shown is out of date, and what the bar says of it
    this.paintProgress();
  }

  /**
   * Every caption goes in the caption's box at once, one showing, so the box is as tall as
   * the longest and never jumps. With `sentences`, each is written a sentence at a time, so
   * that the one being said can be marked (follow).
   */
  setWords(list, on, sentences = false) {
    this.saying = null;
    this.words.replaceChildren(...list.map((text, i) => {
      const p = document.createElement('p');
      if (sentences && i) p.append(...sentencesOf(text).map((sentence) => Object.assign(document.createElement('span'), { textContent: sentence })));
      else if (i) p.append(...addressParts(text).map((part, n) => (n % 2 ? Object.assign(document.createElement('span'), { className: 'whole', textContent: part }) : part)));
      else p.textContent = keepStarts(text);
      p.classList.toggle('on', i === on);
      if (i && i <= (this.show?.reel.scenes.length ?? 0) && this.show.lang) p.lang = this.show.lang;   // the reel's own lines, in its language; the player's own (the first, and STILL) are in English
      return p;
    }));
    if (this.show?.waited) this.words.append(...this.waitRoom);
    // Words that promise sound have the quiet ones with them, shown in their place while the sound is off
    // (site.css, by the page's mark): they would be untrue. A reel's own words before Play stay as they are.
    // The quiet ones come last and are no line of the reel's (lines), so every other keeps its place.
    const first = this.words.firstElementChild;
    if (first && list[0] === INTRO) {
      first.setAttribute('data-loud', '');
      const quiet = document.createElement('p');
      first.textContent = keepStarts(beforeKeys(INTRO));
      quiet.textContent = keepStarts(HUSHED);
      quiet.setAttribute('data-hush', '');
      this.words.append(quiet);
    }
  }

  /** The lines under the picture, in the order setWords was given them: all but the quiet words, which stand in for the first, and the wait's, kept for their room. */
  get lines() { return [...this.words.children].filter((p) => !p.hasAttribute('data-hush') && !p.hasAttribute('data-wait')); }

  /**
   * Marks the sentence being said, when every word the narrator says is written under the
   * picture, so a reader keeps their place. Nothing is marked before the reel starts or
   * once it has ended.
   */
  follow() {
    if (!this.allWords) return;
    const { index, elapsedMs, ended } = this.player, scene = this.show.reel.scenes[index];
    const line = this.lines[index + 1], seconds = this.show.clipFor(scene)?.seconds ?? this.show.durations[index] / 1000;
    const now = this.intro || ended || !line?.children.length ? null : line.children[sentenceAt([...line.children].map((span) => span.textContent), seconds, Math.max(0, elapsedMs - this.lead) / 1000)];
    if (now === this.saying) return;
    this.saying?.classList.remove('now');
    now?.classList.add('now');
    this.saying = now ?? null;
  }

  /**
   * Which of the lines under the picture shows: the reel's opening words, the scene's, or STILL
   * while a scene waits for Peter's line. At the end, what the end says where the page knows it
   * (show.end), or none: the last scene's words stayed under a picture that had given way to the
   * end (round 65, Priya). They keep their room all the same.
   */
  showWords(state = this.player.state) {
    this.still = Boolean(state.playing && this.narrator.lastSource === 'waiting');
    if (this.still && !this.live.textContent.includes(STILL)) this.live.textContent = `${this.live.textContent} ${STILL}`.trim();   // told to a screen reader too, after the scene's name
    this.unreached = waitsForInternet(state, this.narrator);
    if (this.unreached && !this.live.textContent.includes(UNREACHED)) this.live.textContent = `${this.live.textContent} ${UNREACHED}`.trim();
    const waits = this.unreached ? this.lines.indexOf(this.unreachedLine) : this.still && this.show.coming ? this.lines.length - 1 : null;
    const ended = state.ended && !this.turn ? (this.endLine ? this.lines.indexOf(this.endLine) : -1) : null;
    const on = this.intro ? 0 : ended ?? waits ?? state.index + 1;
    this.lines.forEach((p, i) => p.classList.toggle('on', i === on));
    // they are said by the voice, and at the end by the live line, so a screen reader is not given them; but a key among them (fitEnd) is one a keyboard stops at, and it had no name there
    const named = Boolean(ended >= 0 && on === ended && this.show.end?.own);
    if (named === Boolean(this.endNamed)) return;
    this.endNamed = named;
    if (named) this.words.removeAttribute('aria-hidden');
    else this.words.setAttribute('aria-hidden', 'true');
  }

  /**
   * Where a title's words end, as a share of the picture's height (--words-end), so the big Play
   * stands a step under them (site.css): at a fixed 60% it stood 3 to 24 pixels under them as the
   * picture was smaller or bigger, and over a question on two lines (round 134, Priya).
   */
  placeBig() {
    const opening = this.show?.opening;
    if (opening) this.root.style.setProperty('--words-end', (titleFoot(this.px, opening) / H).toFixed(4));
    else this.root.style.removeProperty('--words-end');
  }

  /**
   * Keeps a press on Play made before the reel has come, to play as soon as it has (playPressed), and shows it was heard: on
   * a slow line Play did nothing then, and said nothing. Asks again for a reel that did not come. Gives false where there is
   * nothing to press: a reel being made, or one that cannot play.
   */
  keepPress() {
    if (this.root.matches('.is-waiting, .is-sorry')) return false;
    if (this.pressed) return true;
    hush(this);
    this.unlock();
    this.showPressed(true);
    if (this.missing) this.load(this.missing).then(() => this.playPressed(), (err) => console.error(err));
    return true;
  }

  /** Shows that Play was pressed and the reel is coming, or no longer. */
  showPressed(on) {
    this.pressed = on;
    this.root.classList.toggle('is-pressed', on);
    this.big.lastElementChild.textContent = on ? PRESSED.button : 'Play';
    this.live.textContent = on ? PRESSED.told : '';
  }

  /** Forgets a press kept for a reel still to come: something else talks now, or it is not coming. */
  dropPress() { if (this.pressed) this.showPressed(false); }

  /** Plays the reel, now that it is open, if Play was pressed before it had come. */
  playPressed() {
    if (!this.pressed || !this.player) return;
    this.start();
    this.fillOnItsSide();   // as the press would have
  }

  /** Plays from the start, or carries on. */
  start() {
    if (!this.player) { this.keepPress(); return; }
    this.dropPress();
    hush(this);
    if (this.coming && !this.player.playing) this.setPace();   // it may be read quicker by now, or not
    const first = this.intro;
    this.intro = false;
    // paused in the middle of a line that has been put right since: it is said again from its top, never on from the middle of what was wrong (25 Dec 2026)
    if (!this.player.ended && this.isOld()) { this.player.goTo(this.player.index); this.catchUp({ held: [this.fade?.from] }); this.retime(); }
    this.player.play();
    if (this.ownEnd) { const { end, after } = this.ownEnd; this.ownEnd = null; this.takeEnd({ end, after }); }   // played again, it ends as it did
    if (first) this.bringUp(this.keys);
    if (first) this.tellScene(this.player.state);   // the first scene, told nothing while it waited for Play: its words, with the sound off
  }

  toggle() {
    if (this.player?.playing) this.player.pause(); else this.start();
  }

  /**
   * What the Sound key says: what a press would do (SOUND_WORDS, service/site.mjs), Turn sound off while the sound is on
   * and Turn sound on while it is off, its first and second words. Its words say it all, so it is a plain button, never
   * one marked pressed, which a screen reader would have read against them.
   */
  showSound(muted) {
    [...this.soundKey.children].forEach((span, i) => span.classList.toggle('on', i === (muted ? 1 : 0)));
  }

  /**
   * Switches the sound off, or on again, for this reel and every other on the page, and keeps
   * it so for the next reel and the next visit (keepSound, reels.js; boot.js marks the page with
   * it before anything is drawn, so the key and the words before Play are right from the start).
   */
  toggleSound() {
    if (!this.player && this.soundKey.disabled) return;   // a reel still being made
    const muted = !(this.player ? this.player.muted : isQuiet());   // pressed while its reel is still on its way, it opens so
    keepSound(deviceStorage(), muted);
    if (muted) document.documentElement.dataset.sound = 'off'; else delete document.documentElement.dataset.sound;
    for (const talker of talkers) talker.hearSound?.(muted);
  }

  /** Takes the sound switched off or on, here or on another reel of the page. */
  hearSound(muted) {
    if (this.player) { if (this.player.muted !== muted) this.player.setMuted(muted); } else this.showSound(muted);
  }

  /**
   * Plays or pauses for a press on the picture itself, or a key, and shows which on the
   * picture for a moment. A press on the picture stopped it with nothing there to say why:
   * the only sign was the Play key under it turning gold, out of sight of someone looking at
   * the picture, or with the reel filling the screen (overnight round 3, a child of eight who
   * taps things). The Play key itself says what it did where it is pressed.
   */
  toggleShown() {
    if (!this.player) { this.keepPress(); return; }
    const before = { intro: this.intro, ended: this.player.ended, still: calm() };
    this.toggle();
    const mark = pulseFor(before, this.player.playing);
    if (mark) this.pulse(mark);
  }

  /** Shows the mark for paused or played on in the middle of the picture, for a moment: over it, taking no press, said to no screen reader (the Play key says it). */
  pulse(mark) {
    const screen = this.root.querySelector('.reel-screen');
    if (!screen) return;
    if (!this.pulseMark) {
      this.pulseMark = document.createElement('span');
      this.pulseMark.className = 'reel-pulse';
      this.pulseMark.setAttribute('aria-hidden', 'true');
      const NS = 'http://www.w3.org/2000/svg', ico = document.createElementNS(NS, 'svg');
      for (const [name, value] of [['class', 'ico'], ['viewBox', '0 0 7 8'], ['shape-rendering', 'crispEdges'], ['focusable', 'false']]) ico.setAttribute(name, value);
      ico.append(document.createElementNS(NS, 'path'));
      this.pulseMark.append(ico);
      screen.append(this.pulseMark);
    }
    this.pulseMark.querySelector('path').setAttribute('d', PULSE_ICONS[mark]);
    this.pulseMark.classList.remove('is-on');
    void this.pulseMark.offsetWidth;   // so a second press, a moment after the first, starts it afresh
    this.pulseMark.classList.add('is-on');
    clearTimeout(this.pulseOff);
    this.pulseOff = setTimeout(() => this.pulseMark.classList.remove('is-on'), PULSE_MS);
  }

  pause() { this.dropPress(); this.player?.pause(); }

  /** Stops for good: another reel is on its way, or this one has gone. Left there, Play played the last one under "Sorry, that one will not play", and never asked for the next again (25 Dec 2026). */
  drop() {
    this.stop();
    this.leavePhone();   // nor from the lock screen
    this.player = null;
  }

  /** Stops, and forgets how far it had got. */
  stop() {
    this.loading = null;
    if (!this.player) return;
    this.player.pause();
    this.player.goTo(0);
    this.intro = true;
    this.played = false;
    this.changed(this.player.state);
  }

  /** Tells a screen reader of the scene now showing, as sceneNews says: nothing as it plays on with Peter saying it. */
  tellScene(state) {
    const { scenes } = this.show.reel, s = scenes[state.index];
    this.live.textContent = sceneNews({ heading: `${this.righting === state.index ? 'Put right, scene' : 'Scene'} ${state.index + 1} of ${scenes.length}`, title: s.title, caption: this.unsaid.has(state.index) ? s.say : s.caption, saying: state.playing && !state.muted && !this.unsaid.has(state.index), asked: this.asked });
  }

  changed(state) {
    const now = performance.now(), { reel, clipFor } = this.show, scenes = reel.scenes;
    let other = false;   // whether any scene has other words from now on, and so another length
    if (state.index !== this.shown) {
      other = this.catchUp({ held: [this.shown] });   // the scene that was being said is only drawn on its way out now, and taken after that
      const kind = calm() || this.scrubbing || this.shown < 0 ? 'cut' : scenes[state.index].transition;
      this.fade = transitionMs(kind) ? { from: this.shown, kind, start: now, ms: transitionMs(kind), t: this.lastT, still: this.lastStill } : null;
      this.shown = state.index;
      if (state.playing && this.coming) this.takeRate(this.rateNow());   // before a word of it is said, so nothing is timed yet
      if (state.playing) this.begins(state.index);
      if (!this.intro) this.tellScene(state);
    } else if (state.playing) this.begins(state.index);
    this.markRight();
    // The next scene's voice is fetched as soon as this one plays, so it starts at once. Asked
    // for only as a scene came, scene 2's never was: scene 1 is shown before Play is pressed,
    // and on a slow line the reel stood a second at scene 2 (bug hunt on phones, 12 Dec 2026).
    const next = scenes[state.index + 1], clip = next && clipFor(next);
    if (clip && state.started && !this.warmed.has(clip.url)) { this.warmed.add(clip.url); new Audio().src = clip.url; }
    if (state.started && state.playing) this.intro = false;
    if (state.playing && !this.played) { this.played = true; this.quarter = 0; this.tell('reelplay'); }
    // Play, Pause and Again, by their places in the key (playerHtml, service/site.mjs), never by what they say: a browser that
    // translates the page changes that, and the key went blank as the reel played (24 Dec 2026)
    const word = state.playing ? 1 : state.ended ? 2 : 0;
    [...this.playKey.children].forEach((span, i) => span.classList.toggle('on', i === word));
    this.showSound(state.muted);
    // at the end Next rests, as it does nothing there; still where the keyboard is, it says so rather than going
    if (this.nextRests(state)) this.nextKey.setAttribute('aria-disabled', 'true');
    else this.nextKey.removeAttribute('aria-disabled');
    const big = this.intro || (state.ended && !this.end && !this.turn);   // at the end, the page's own offer stands in for "Play again"
    // while that offer is there, its gold (Send it, Make your own, the next one) is the one to press, and a gold Again under it had
    // Mia ask "which one?" and read as "make again" (flow rounds 1216f and 1216g). Before the focus is moved, as it is what shows
    // the keys, or the two that stand in their place (takeTurn)
    this.root.classList.toggle('end-shown', Boolean(this.end ?? this.turn) && state.ended);
    // and the keys under the picture are there but while the big Play is over it before the reel begins (site.css): one Play at a time
    this.root.classList.toggle('is-over', state.ended);
    this.root.classList.toggle('big-shown', big);
    this.keepKeys(big, state.ended);
    this.big.hidden = !big;
    this.big.lastElementChild.textContent = state.ended ? 'Play again' : 'Play';
    if (this.end) this.end.hidden = !state.ended;
    this.markEndOver();
    this.root.classList.toggle('is-playing', state.playing);
    if (this.fullKey && this.goes !== state.playing) { this.goes = state.playing; this.stir(); }
    const scene = scenes[state.index];
    // the reel's name before it starts and once it has ended, as a player names what it plays; the scene's in between
    this.title.textContent = this.intro ? reel.asks ?? this.root.dataset.asks ?? reel.title : state.ended ? reel.title : `${state.index + 1}. ${scene.title}`;
    // Under the picture go a few words, which Peter enlarges on. Every word he says goes
    // there instead for anyone who asks for it in Easier reading (to read along, or because
    // they cannot hear him). Sound on and off change only the sound: swapping the words with
    // it changed their size and moved everything below them.
    const all = document.documentElement.dataset.words === 'all';
    if (all !== this.allWords) {
      this.allWords = all;
      this.root.classList.toggle('all-words', all);
      // a reel opened while Peter is still recording it has one more line, said while a scene waits for his, and
      // last; one the page waited for keeps it even if he has finished, and the room for long words, never shown,
      // as the wait kept the room of both (playerHtml, service/site.mjs), so nothing under them moves as it opens
      // (and the wait's own words, setWords)
      const kept = this.show.waited ? [ROOM, STILL] : this.show.coming ? [STILL] : [];
      const own = [reel.intro, ...scenes.map((s, i) => (all || this.unsaid.has(i) ? s.say ?? s.caption : s.caption))];
      // and what the reel's end says, where the page knows it (show.end: endOf in reels.js), after the last scene's words
      const ending = this.show.end ? [''] : [];
      this.setWords([...own, ...ending, ...this.held, UNREACHED, ...kept], 0, all);
      this.endLine = ending.length ? this.lines[own.length] : null;
      this.endLine?.setAttribute('data-end', '');
      this.unreachedLine = this.lines[own.length + ending.length + this.held.length];
      for (const p of this.lines.slice(own.length + ending.length, own.length + ending.length + this.held.length)) p.setAttribute('data-held', '');   // still marked, for site.css
      for (const p of this.lines.slice(own.length + ending.length)) p.setAttribute('data-aside', '');   // the player's own words, not the reel's, which are bigger on a phone
      this.holdCaption();
    }
    this.showWords(state);
    this.onLine?.();   // whoever made it may change the line that is shown (line.js)
    this.onScene?.();   // and what stands beside a scene goes with it (slip.js)
    if (state.ended && !this.wasEnded) {
      this.live.textContent = this.endLine?.textContent ? `The end. ${this.endLine.textContent}` : 'The end.';
      this.played = false;   // played again, it is counted again
      this.tell('reelend');
      this.showTurn();
      this.onEnd();
    }
    this.wasEnded = state.ended;
    this.tellPhone(state);
    this.keepAwake(state);
    this.paintProgress();
    this.wake();
    if (other) this.retime();
  }

  /**
   * The big Play, and the end's own Play again, go as the reel starts. Pressed from the
   * keyboard, they would take it with them to the top of the page, where the next Space
   * scrolls the reel away as it plays: it goes on to the Play key under the picture instead,
   * so Space pauses (round 103). Pressed with a mouse or a finger, it goes there too, and no
   * ring shows, as the browser rings only what the keyboard moved to.
   */
  keepKeys(bigStays, endStays) {
    const at = document.activeElement, going = (el, stays) => !stays && el?.contains(at);
    if (going(this.big, bigStays) || going(this.end, endStays) || going(this.turn, endStays)) this.playKey.focus({ preventScroll: true });
    // and the other way, as the end's own keys take the place of these: to the one that does what the key did
    if (endStays && this.turn && this.playKey.parentElement.contains(at)) this.turn.querySelector('[data-again]').focus({ preventScroll: true });
  }

  /** Has `turn` (.reel-turn: the end of the site's own reels) stand in the place of the keys while the end is shown, under the last words said, as the last picture is still there. */
  takeTurn(turn) {
    this.turn = turn;
    this.playKey.parentElement.after(turn);
    this.root.classList.add('has-turn');
    turn.hidden = false;
    turn.querySelector('[data-again]').addEventListener('click', () => this.start());
    turn.querySelector('a.btn')?.addEventListener('click', () => this.leaveFull());   // pressed in a full screen, it leaves it as it goes
  }

  /** As the reel ends, what is under the last picture (takeTurn). */
  showTurn() { this.bringUp(this.turn); }

  /**
   * Brings `keys` up onto the screen, those that play it as it begins and those under its last picture as it ends, where a small phone has
   * their foot below the screen's and the whole picture has the room to go up with them: nobody looks for keys they have never seen, and
   * Pause was 65 pixels under a phone 640 tall all the while a reel played (26 Dec 2026). A page read on past the reel stays where it is.
   */
  bringUp(keys) {
    if (!keys || this.locked) return;
    const under = keys.getBoundingClientRect().bottom - innerHeight, bar = document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0;
    const room = this.canvas.getBoundingClientRect().top - (this.root.closest('dialog') ? 0 : Math.max(0, bar));
    if (under > 0 && under + 16 <= room) keys.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }

  /** What its page has for the end of the reel (`end` and `after`, as open() has them), known only once it was playing (watch.js): taken unless it has ended by now, which nothing changes under anybody's eyes. */
  takeEnd({ end, after }) {
    if (!this.show || this.player.ended) return;
    Object.assign(this.show, { end, after });
    this.root.classList.toggle('has-after', Boolean(after));
    fitEnd(this.endLine, this.words, end, this.show.lang);
  }

  /** Takes what comes after the last picture away, ended or not: the last picture is there again (watch.js, as the page says who to ring). */
  dropAfter() {
    if (!this.show?.after) return;
    this.show.after = null;
    this.root.classList.remove('has-after', 'end-plain');
    this.paint(performance.now());
  }

  /**
   * Marks the player when what the page offers at the end is taller than the picture, and
   * each of the title, the words and the buttons that it then lies over, so that those are
   * hidden rather than cut through by its edge. Those it does not reach stay where they are,
   * rather than leave an empty block under it.
   *
   * Its Play again is there only where it lies over the buttons ("keys-under"): elsewhere
   * the button that played the reel says Again just under it, and the two did the same.
   */
  markEndOver() {
    if (!this.end) return;
    const end = this.end, screen = end.parentElement, keys = this.playKey.parentElement;
    const measure = () => {
      if (end.style.minHeight) end.style.minHeight = '';   // first, as tall as its own words need
      const over = !end.hidden && end.offsetHeight > screen.offsetHeight + 1;
      this.root.classList.toggle('end-over', over);
      // taller than the picture, its edge would cut through the bar under it (on a phone, beside the
      // full screen button, which goes): it reaches on to the foot of that bar instead
      if (over) end.style.minHeight = `${this.seek.getBoundingClientRect().bottom - screen.getBoundingClientRect().top}px`;
      return over ? end.getBoundingClientRect().bottom : -Infinity;
    };
    for (const mark of ['keys-under', 'end-over', 'end-plain']) this.root.classList.toggle(mark, false);
    end.style.minHeight = '';   // as tall as it was made for more keys, its row would be measured lower than it is
    // buttons too tall for the room its picture has for them (show.after.room), as with the biggest letters on a phone, or
    // reaching the keys over the picture's corner, or what to watch next, where it is not held up in the picture (nextup.js) or has no room there: a plain card,
    // as with no picture of its own
    if (this.show?.after) {
      const picture = Math.min(screen.offsetHeight, screen.offsetWidth * 9 / 16), row = end.querySelector('.reel-end-do'), next = end.querySelector('.reel-end-next:not([hidden])'), { room, signs = 0 } = this.show.after, key = this.fullKey?.parentElement.getBoundingClientRect();
      const touches = (box) => key?.width > 0 && box.left < key.right + 4 && box.right > key.left - 4 && box.top < key.bottom + 4 && box.bottom > key.top - 4;
      this.root.classList.toggle('end-plain', (next && !(next.offsetHeight <= picture * signs)) || row.offsetHeight > picture * room || [...row.children].some((button) => touches(button.getBoundingClientRect())));
    }
    let reach = measure();
    // only what is under the picture: on a short screen the words and the buttons are beside it (site.css, data-short)
    const right = screen.getBoundingClientRect().right;
    const under = (part) => { const box = part.getBoundingClientRect(); return box.top < reach && box.left < right - 1; };
    // reaching the buttons without it, it reaches them with it too, and then it is the way to watch again
    if (under(keys)) { this.root.classList.toggle('keys-under', true); reach = measure(); }
    for (const part of [this.seek, this.title, this.time, this.words, keys]) part.classList.toggle('is-under', under(part));
  }

  /**
   * Keeps the room under the picture that the tallest of its names needs: the reel's own, shown
   * until Play, or a scene's, shown after, and any the page gave it while the reel was made. On a
   * narrow player a name on two lines gave way to scene titles on one, and everything under the
   * player moved up as it began; and what was asked for, on two lines, gave way to the reel's own
   * name on one. (The words under them keep the room of the longest already: they are all there,
   * one shown.) What room is spare goes after the words, as it does while a reel is made.
   * Each name is measured beside the time it is shown with: the reel's own beside its length, as
   * before Play and at the end; a scene's beside the widest of the times it may have; and the names
   * the page gave it while the reel was made beside the room a length takes, kept for it though none
   * is shown yet. Measured beside the time as it happened to be, what was asked for, on one line
   * while the reel was made, took two beside "0:05 / 0:47", and leaving full screen, which measures
   * again, moved everything under the picture down 37 pixels (round 112, 1280 x 800).
   */
  holdCaption() {
    fitEnd(this.endLine, this.words, this.show?.end, this.show?.lang);
    const cap = this.title.parentElement, reel = this.show?.reel;
    const wide = cap.offsetWidth, wait = this.show?.waited && this.waitTook && this.waitTook.wide === wide ? this.waitTook.tall : 0;   // nor less than its wait took, with Stop under the words: they have its room, and nothing under them moves as it opens
    const kept = Math.max(wait, this.locked ? parseFloat(cap.style.minHeight) || 0 : 0);   // no less while a line is typed: the box's own letters come as it opens
    cap.style.minHeight = '';
    cap.classList.remove('time-under');
    if (reel && this.capRoom) { cap.classList.remove('has-room'); this.capRoom.remove(); this.capRoom = null; }   // the page's own guess of it, till the names were here (playerHtml, service/site.mjs)
    if ((!reel && !this.names.length) || !this.title.offsetWidth) return;   // nothing to keep room for yet, or a full screen, which has no names under its picture
    const now = this.title.textContent, time = this.time.textContent, total = this.show?.line?.total;
    // the room the tallest name takes, and the tallest a name beside a time is
    const tallest = () => {
      write(this.title, now);
      write(this.time, time);
      let most = cap.getBoundingClientRect().height, named = 0;   // as it stands
      const measure = (names, length) => {
        write(this.time, length);
        for (const name of names) {
          write(this.title, name);
          most = Math.max(most, cap.getBoundingClientRect().height);
          if (length) named = Math.max(named, this.title.getBoundingClientRect().height);
        }
      };
      if (reel) {
        measure([reel.title], clockTime(total));
        measure(reel.scenes.map((scene, i) => `${i + 1}. ${scene.title}`), widestTime(total, widthIn(this.time)));
      }
      measure(this.names, LENGTH_ROOM);
      return { most, named };
    };
    const beside = tallest(), named = beside.named;
    let most = beside.most;
    // A name three lines tall beside its time has the whole width, with the time under it, where
    // that takes less room: with the biggest letters on a phone, "3. Read / left / to right" beside
    // "0:19 / 0:39" (round P11 on a phone, Maureen). On two lines it stays beside it, as everywhere.
    // So does a name the page gave while the reel was made, which has the room of a time beside it
    // (min-width, site.css), and the room under it for one: kept beside, a long name's room while
    // Claude wrote (LONG_NAME) was 40 pixels more than the reel's own, with the time under them, and
    // everything under the picture went up as it began (320 x 700, the biggest letters: flow round
    // 1216b, Kai).
    write(this.title, 'x');
    if (named > 2.5 * this.title.getBoundingClientRect().height) {
      cap.classList.add('time-under');
      const under = tallest().most;
      if (under < most - 0.5) most = under;
      else cap.classList.remove('time-under');
    }
    write(this.time, time);
    write(this.title, now);
    if (!reel) this.waitTook = { wide, tall: most };
    cap.style.minHeight = `${Math.max(most, kept)}px`;
  }

  /** A name the page shows under the picture while the reel is made (that it is being made, then its own): its room is kept from now on. */
  keepNameRoom(name) {
    if (name && !this.names.includes(name)) this.names.push(name);
    this.holdCaption();
  }

  /**
   * No name is coming under the picture after all (the reel could not be made): the room kept for them goes. Kept for a long
   * name while Claude wrote (LONG_NAME), it stood as a blank band under the sorry (flow round, 16 Dec 2026).
   */
  forgetNames() {
    this.names = [];
    this.holdCaption();
  }

  fitKeys() { if (this.keys) fitKeys(this.keys); }

  /**
   * On a page somebody was sent a reel, Play is the key under the picture until it plays (site.css). Where that key would be
   * under the foot of the screen (the biggest letters on a phone, a very short window), the big one is over the picture, as
   * on every other page (`play-low`): a Play is on the first screen, whatever the letters.
   */
  standPlay() {
    const key = this.playKey.getBoundingClientRect?.();
    if (key?.height && this.intro) this.root.classList.toggle('play-low', key.bottom + scrollY > innerHeight);
  }

  /**
   * On a reel's own page on a computer, the picture as big as leaves the whole player on the screen: its frame, or where
   * nothing can, its buttons. The stylesheet's rooms for all that is not the picture (--room, and --over where its words
   * and buttons stand beside it) are guesses, and the letters' own heights, the space between their lines and a reel's
   * names and words can take more: with the biggest OpenDyslexic spaced widest, Back, Pause and Next were 25 pixels under
   * the screen's foot at 1024 x 700, and the frame 22 and 28 at 1280 x 720 on a page opened while its reel was made (flow
   * round 1216c); with bigger letters spaced widest at 1280 x 800, the frame 36 and the buttons 1 (flow round 1216d). So it
   * is measured, here, where the buttons are put two and two and the room for the names kept: as little as will do is taken
   * from the picture's height (--fit, site.css), and where one part under another cannot fit however small its picture, its
   * words and buttons go beside it (data-short, as boot.js says where the letters alone tell it). A phone, a narrow window
   * and a full screen are left as they are: they scroll, or have their own way to fit. A reel on another website, in that
   * website's frame (.embed-in, embed.js), is fitted at every size: the frame cannot scroll, and holds the line under the
   * reel too, so all of it is measured, to the foot of that line, and the frame itself is the edge.
   */
  fitScreen() {
    const holder = this.root.closest?.('.watch-in, .embed-in'), html = document.documentElement;
    if (!holder) return;
    const framed = holder.classList.contains('embed-in');
    const settle = (fit) => {
      if (fit) holder.style.setProperty('--fit', `${fit}px`);
      else holder.style.removeProperty('--fit');
      this.onFit?.();   // the letter's own lines, under the words (slip.js)
      this.fitKeys();
      this.holdCaption();
    };
    settle(0);
    if (this.root.classList.contains('is-full') || (!framed && (innerWidth < 62 * 16 || innerWidth <= innerHeight))) return;
    const edge = framed ? 0 : 2 * (parseFloat(getComputedStyle(html).getPropertyValue('--u')) || 4);   // the frame round it
    const frameOver = () => (framed ? holder.lastElementChild : this.root).getBoundingClientRect().bottom + edge + scrollY - innerHeight;
    const keysOver = () => Math.max(...[...this.keys.children].filter((key) => key.tagName === 'BUTTON').map((key) => key.getBoundingClientRect().bottom)) + scrollY - innerHeight;
    // the least taken from the picture's height that leaves `over` nothing, to the pixel; or null where none does
    const least = (over) => {
      settle(innerHeight);
      if (over() > 0.5) return null;
      let not = 0, does = innerHeight;
      while (does - not > 1) {
        const fit = Math.floor((not + does) / 2);
        settle(fit);
        if (over() > 0.5) not = fit;
        else does = fit;
      }
      return does;
    };
    if (frameOver() <= 0.5) return;
    let fit = least(frameOver);
    if (fit === null && !framed && html.dataset.short === undefined) {
      html.dataset.short = '';
      settle(0);
      if (frameOver() <= 0.5) return;
      fit = least(frameOver);
    }
    settle(fit ?? least(keysOver) ?? 0);
  }

  /** Keeps the phone's screen on while this reel plays, and lets it go when it is paused or ends (awake.js). */
  keepAwake(state) {
    if (state.playing && !state.ended) {
      awakeFor = this;
      (awake ??= screenKeeper()).keep(true);
    } else if (awakeFor === this) {
      awakeFor = null;
      awake?.keep(false);
    }
  }

  /**
   * Has the phone told nothing of what this reel is: a child who asked about their uncle put the phone down, and its lock screen said "When
   * someone keeps coming into your room", for anybody to read (24 Dec 2026). With `letGo`, for somebody's own trouble, it leaves the lock
   * screen as soon as it is paused, too, so nobody can play it from there.
   */
  hush({ letGo = false } = {}) {
    if (this.hushed && this.letGo === letGo) return;
    Object.assign(this, { hushed: true, letGo, told: null });
    if (onPhone === this) this.tellPhone(this.player);
  }

  /**
   * Tells the phone what is playing, for its lock screen and for the buttons on headphones:
   * the reel and the scene, and what Play, Pause, Next and Back do. A phone shows one thing
   * at a time, so it is the player that played last, until its reel has ended or its page is left: it said the last scene's
   * name for as long as the page was open. A browser with no such thing is left alone.
   */
  tellPhone(state) {
    const phone = navigator.mediaSession;
    if (!phone || !window.MediaMetadata) return;
    if (state.ended || (this.letGo && !state.playing)) { this.leavePhone(); return; }
    if (state.playing && onPhone !== this) {
      onPhone = this;
      this.told = null;
      phoneKeys(phone, { play: () => this.start(), pause: () => this.pause(), previoustrack: () => this.backward(), nexttrack: () => this.onward() });
    }
    if (onPhone !== this) return;
    const scene = `${this.show.name} ${state.index}`;
    if (scene !== this.told) {
      this.told = scene;
      phone.metadata = new window.MediaMetadata(nowPlaying(this.show.reel, state.index, this.hushed));
    }
    phone.playbackState = state.playing ? 'playing' : 'paused';
  }

  /** Takes this reel off the phone's lock screen, and its buttons with it. */
  leavePhone() {
    if (onPhone !== this) return;
    onPhone = null;
    const phone = navigator.mediaSession;
    phoneKeys(phone, { play: null, pause: null, previoustrack: null, nexttrack: null });
    phone.metadata = null;
    phone.playbackState = 'none';
  }

  paintProgress() {
    this.follow();
    // a scene has begun waiting for its line, or it has come: the narrator says which only by what it does
    if (this.show.coming && Boolean(this.player.playing && this.narrator.lastSource === 'waiting') !== this.still) this.showWords();
    else if (waitsForInternet(this.player, this.narrator) !== Boolean(this.unreached)) this.showWords();   // the internet has gone, or come back
    const { line, reel } = this.show, at = this.intro ? 0 : this.player.positionMs;
    this.fill.style.width = `${(100 * at) / line.total}%`;
    const quarter = Math.min(3, Math.floor((4 * at) / line.total));
    if (this.played && quarter > this.quarter) { this.quarter = quarter; this.tell('reelquarter', { quarter }); }
    // before Play and at the end the reel's own name shows, and its length beside it: "0:47 / 0:47" there took the
    // name a line more than "0:47" before Play, and everything under the picture moved down 31 to 37 pixels as each
    // reel ended (round 112)
    const second = Math.floor(at / 1000), whole = this.intro || this.player.ended, { index, playing } = this.player;
    // a bar that has the keyboard, as after the arrows or a finger moved along it, says where it is then, at each scene and as the reel stops: it said every second of it, over the narrator (25 Dec 2026)
    const moved = second < this.second || second > this.second + 1;
    if (second !== this.saidAt && (moved || !(playing && index === this.saidOf && document.activeElement === this.seek))) {
      Object.assign(this, { saidAt: second, saidOf: index });
      this.seek.setAttribute('aria-valuenow', String(second));
      this.seek.setAttribute('aria-valuetext', `${clockTime(at)} of ${clockTime(line.total)}, scene ${index + 1}: ${reel.scenes[index].title}`);
    }
    if (second === this.second && whole === this.wasWhole) return;
    this.second = second;
    this.wasWhole = whole;
    this.time.textContent = whole ? clockTime(line.total) : `${clockTime(at)} / ${clockTime(line.total)}`;
  }

  /**
   * The picture's clock: the narration's while playing, or paused part of the way through; otherwise, before
   * Play or paused at a scene's start, the scene's finished picture, still, as Easier reading's Still shows it.
   * The picture moves only while the reel plays: it looped through its scene while it waited for Play, as if
   * it were playing (9 Dec 2026). Held `still` (the device asks for less motion, or Still is chosen in Easier
   * reading), it is each scene's finished picture while the reel plays too, changing only from one scene to the
   * next: playing, its hills panned, its title rose and its stars twinkled for whoever had asked for none of it
   * (round 126, Priya).
   */
  sceneTime(still = calm()) {
    const p = this.player;
    return this.holds(still) ? this.show.durations[p.index] / 1000 : Math.max(0, p.elapsedMs - this.lead) / 1000;
  }

  /** Whether the picture is one held still (sceneTime), so a move that is plain only part of the way through is drawn there (px.still in src/kit.js). */
  holds(still = calm()) {
    const p = this.player;
    return still || !(p.playing || p.ended || p.held) || (p.playing && this.narrator.lastSource === 'waiting');
  }

  paint(now) {
    if (!this.player) return;
    const { g, px, canvas } = this, scenes = this.show.reel.scenes;
    const draw = (i, t, still) => {
      px.still = still;
      try { scenes[i].draw(t, px, scenes[i]); } catch (err) { console.error(`scene ${i + 1} could not draw:`, err); }
    };
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, W, H);
    // once it has ended, what its page has to show after the last picture (show.after: bow.js), under what the page offers next
    if (this.after(now)) return;
    // what stands in the picture until Play, and for a moment after it is pressed itself, where its page has something (show.before: guess.js)
    const { before } = this.show;
    if (before && (this.intro || (before.stands && !calm()))) { before.draw(px, this.intro); return; }
    const i = this.player.index, t = this.sceneTime(), still = this.holds();
    if (this.fade && now - this.fade.start >= this.fade.ms) this.fade = null;
    if (this.fade) {
      const { from, kind, start, ms } = this.fade;
      px.transition(kind, (now - start) / ms, () => draw(from, this.fade.t + (now - start) / 1000, this.fade.still), () => draw(i, t, still));
    } else {
      draw(i, t, still);
    }
    this.lastT = t;
    this.lastStill = still;
  }

  /** Draws what comes after the last picture, where its page has something (show.after: { lasts, draw(t, px, still) }) and the reel has ended. Says whether it did. */
  after(now) {
    const { after } = this.show, ended = Boolean(after) && this.player.ended && !this.intro;
    if (!ended) { this.endedAt = null; return false; }
    this.endedAt ??= now;
    after.draw((now - this.endedAt) / 1000, this.px, calm());
    return true;
  }

  /** Whether the picture is moving: only while the reel plays, or changes from one scene to another, or as what comes after its last one comes on. */
  get moving() {
    const after = this.show?.after;
    return this.player && (this.player.playing || this.fade || (after && this.player.ended && !calm() && (this.endedAt === null || performance.now() - this.endedAt < after.lasts * 1000)));
  }

  /** Starts the drawing loop if there is anything to draw, and one is not already running. */
  wake() {
    if (!this.player) return;
    if (!this.ticking && this.visible && this.moving) {
      this.ticking = true;
      let last = 0;
      const frame = (now) => {
        if (!this.visible || !this.moving) { this.ticking = false; this.paint(now); return; }
        requestAnimationFrame(frame);
        if (now - last < FRAME_MS) return;
        last = now;
        this.paintProgress();
        this.paint(now);
      };
      requestAnimationFrame(frame);
    } else if (!this.ticking) {
      this.paint(performance.now());
    }
  }
}
