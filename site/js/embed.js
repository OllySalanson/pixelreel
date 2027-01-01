// A made reel on another website (/r/<id>/embed, in that website's frame: the lines Put it on my website copies, website.js).
// Only its player, as big as leaves all of it in the frame, and a line that leads to Pixel Reel. It asks the service for
// the reel; one still being made waits with Reelie, saying so, and plays once it is; one deleted, never made, or that the
// player cannot read, says so.
// Nothing else of the site's wakes here: no counting, no app, no box. Easier reading is as chosen on Pixel Reel's own pages,
// where the browser lets a frame know (boot.js).
import { allRead, readAsItPlays } from './answer.js';
import { followElsewhere } from './choices.js';
import { reelie } from './landscape.js';
import { asker } from './older.js';
import { addTalker, fitCanvas, ReelPlayer } from './player.js';
import { UNCHECKED_SAYS } from './official.js';
import { CANNOT_PLAY, readable, showOf, tellUnheard } from './reels.js';
import { createKit, H, W } from '../../src/kit.js';
import { LANG_CODES } from '../../src/words.js';

const AGAIN_MS = 5000;   // how often to ask after a reel still being made
const TRIES = 360;       // and for how long, at most: half an hour, as a page left open on another website asks nobody

/**
 * What the frame shows for what the service said of its reel (`play`, its play.json): 'ready' to play, 'making' (to ask
 * again), 'gone', 'failed' or 'broken' (ready, but the player cannot read it: readable() in reels.js), with the sign over
 * Reelie and the words under the picture for each that does not play. `last` once it will not be asked again: it said that it would
 * try again, and never did.
 */
export function embedState(given, last = false, answer = null) {
  const play = answer && given?.playable ? { ...given, state: 'ready' } : given;   // its other lines come as it plays (readAsItPlays)
  const now = stateOf(play);
  return last && now.state === 'making' ? { ...now, words: 'Load this page again to see if it is ready.' } : now;
}

function stateOf(play) {
  if (play?.state === 'ready' && play.reel !== undefined) return readable(play.reel) ? { state: 'ready' } : { state: 'broken', ...CANNOT_PLAY };
  if (play?.state === 'gone') return { state: 'gone', sign: 'THIS REEL HAS GONE', words: 'Whoever made this reel has deleted it.' };
  if (play?.state === 'failed') return { state: 'failed', sign: 'NO REEL THIS TIME', words: 'This reel could not be made.' };
  if (play?.state === 'unreachable') return { state: 'making', sign: 'ONE MOMENT', words: 'Pixel Reel cannot be reached just now. It will try again.' };
  return { state: 'making', sign: 'BEING MADE', words: 'This reel is still being made. It plays here once it is.' };
}

/** The name of the site's own page a frame at `at` is of (/watch/<name>), or null for a made reel's: an answer may have lines nobody has read aloud yet, which are read as it plays (answer.js). */
export const answerAt = (at) => /^\/watch\/([a-z0-9-]+)$/.exec(at)?.[1] ?? null;

/** What is said before Play of a reel about somebody's health, money or rights that nobody has checked yet, as its own page says over it (helpOf, official.mjs): here it played with no word of it (25 Dec 2026). Nothing for any other. */
export const saysFirst = (play) => (play.help?.unchecked === true ? UNCHECKED_SAYS : '');

/**
 * One voice at a time on a page with several reels, each in a frame of its own (a teacher's list of five): as one begins, it
 * quietens whatever else talks (hush, player.js), and here that reaches the reels in the other frames, which `player` hears too.
 * Two of them talked over each other in every browser (24 Dec 2026).
 */
export function takeTurns(player, Channel = globalThis.BroadcastChannel) {
  try {
    const others = new Channel('pixelreel-embed');
    others.onmessage = () => player.pause();
    addTalker({ pause: () => others.postMessage('plays') });
  } catch {
    // an older browser, or a frame that may not speak to others: each reel has its own Pause
  }
}

export function startEmbed() {
  const holder = document.getElementById('embed');
  if (!holder) return;
  const { embed: id, at = `/r/${encodeURIComponent(id)}` } = holder.dataset, root = holder.querySelector('.reel'), answer = answerAt(at);
  if (!document.fullscreenEnabled) root.querySelector('.reel-full')?.remove();   // an iPhone, or a website that does not allow it: it filled the frame it was in already, and said "Leave full screen"
  const player = new ReelPlayer(root);
  if (!('ours' in holder.dataset)) player.hush();   // the phone's lock screen is told nothing of a reel somebody asked for
  takeTurns(player);
  followElsewhere();   // the speed pressed in one frame of a page is every other's too
  player.takePageKeys();   // the frame is this reel's: Space plays it, once the frame has been pressed
  const canvas = root.querySelector('canvas'), g = canvas.getContext('2d'), px = createKit(g);
  const words = root.querySelector('.reel-words p'), keys = root.querySelectorAll('.reel-keys button, .reel-corner button');
  let tries = 0, fitting = 0;
  // the frame made taller or shorter alone (the website's own page changing it) leaves the picture as wide as it was, which
  // is all the player hears of; so the frame is heard, and the player fitted to it again. The page is as tall as the frame
  // at least (site.css), so it is heard through that too: a frame's height that changed as the page came, with no resize
  // said, left the line under the reel 25 pixels under the frame's foot (280 x 468, 16 Dec 2026)
  let held = null;   // what the frame says of a reel that does not play (yet), drawn again whenever the frame is fitted
  const refit = () => { cancelAnimationFrame(fitting); fitting = requestAnimationFrame(() => { player.fitScreen(); if (held) paint(held.sign); }); };
  addEventListener('resize', refit);
  new ResizeObserver(refit).observe(holder);

  // Reelie under a sign that says why, drawn once the picture has its size: fitted after it was drawn, the picture was
  // made afresh, empty, and the frame of a reel that had gone or could not be made showed only the night (18 Dec 2026)
  const paint = (sign) => {
    fitCanvas(canvas);
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    g.imageSmoothingEnabled = false;
    px.sky('#0b1220', '#24476b');
    px.stars(3);
    px.zoom(3, W / 2, 64, () => reelie(px, W / 2 - 13, 50, 3, { still: true }));
    px.sign(sign, W / 2, 136, 16, '#ebeac5');
  };
  // a reel that does not play (yet): Reelie under a sign that says why, the words under the picture saying it too
  const live = root.querySelector('.reel-live');   // the one line here that a screen reader says
  const hold = (now) => {
    if (live && live.textContent !== now.words) live.textContent = now.words;
    held = now;
    root.classList.add('is-sorry');
    for (const key of keys) key.disabled = true;
    if (words) words.textContent = now.words;
    player.fitScreen();
    paint(now.sign);
  };

  root.addEventListener('reelmissing', ({ detail }) => { if (detail.how !== 'asked') tellUnheard(id, detail); });   // a line with no recording to play
  const play = (said) => {
    const waited = held !== null;
    held = null;
    root.classList.remove('is-sorry', 'is-waiting');
    for (const key of keys) key.disabled = false;
    root.querySelector('.reel-big').hidden = false;
    const clips = said.clips.map((clip) => ({ ...clip, file: new URL(clip.file, location.href).pathname }));
    const lang = LANG_CODES[said.language ?? said.reel?.language] ?? null;   // for the browser's own voice, where a line has no recording
    if (lang) root.querySelector('.reel-title')?.setAttribute('lang', lang);
    const show = Object.assign(showOf(id, said.reel, { clips }, '', said.playful === true), { about: said.about ?? {}, lang });
    const first = saysFirst(said);
    if (first) show.reel = { ...show.reel, intro: first };
    if (live) live.textContent = [waited ? 'This reel is ready.' : '', first].filter(Boolean).join(' ');   // they were told "It plays here once it is.", and then nothing
    player.open(show);
    if (answer && !allRead(player)) readAsItPlays(player, answer);
  };

  const inquire = asker();
  const look = async () => {
    tries += 1;
    let said;
    try {
      said = await inquire(`${at}/play.json`, { cache: 'no-store' });
    } catch {
      said = { state: 'unreachable' };
    }
    const now = embedState(said, tries >= TRIES, answer);
    if (now.state === 'ready') { play(said); return; }
    hold(now);
    if (now.state === 'making' && tries < TRIES) setTimeout(look, AGAIN_MS);
  };
  look();
}

if (globalThis.document) {
  startEmbed();
  document.documentElement.dataset.ready = 'true';
}
