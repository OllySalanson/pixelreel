// Pictures from the reels, drawn live as illustrations: <canvas class="shot" data-reel="name"
// data-scene="2">. Each plays its scene through once when it first scrolls into view, then
// holds the finished picture. With data-loop it keeps looping; with data-hover it waits for
// the pointer or the keyboard to reach the button it sits in. With data-whole it is the whole
// reel, a scene after another, each as long as it is read (with no sound: there is none here),
// played once through when first seen, once the page has loaded, and again while the pointer or
// the keyboard is on it; at rest it holds the finished picture of data-scene. When calm, all hold still.
import { calm, onComfortChange } from './calm.js';
import { fitCanvas } from './player.js';
import { lengthWords, loadReel, posterName } from './reels.js';
import { createKit, H, W } from '../../src/kit.js';

const FRAME_MS = 50;
const HOLD_MS = 1600;   // how long a looping picture rests, finished, before starting again
const BEAT_MS = 400;    // how long a picture shows its place alone before the first thing in it appears
const LOOK_MS = 3000;   // how far into a scene to look for that
const TURN_MS = 5;      // and how long it may look before the page has its turn: a thumb may be sliding it

/**
 * How long a scene opens on its place alone, in ms, before the first thing in it appears. A scene
 * timed to Peter's words can wait two seconds for its word, and as a picture on a page, where he is
 * not speaking, it then stood empty as it came into view, as if it had not loaded (round P7 on a
 * phone, Maureen: How it works' first step). `look(ms)` gives the scene's pixels at `ms`, four
 * numbers to one; a frame has something new in it once more than one in 200 of its pixels has
 * changed from the first, more than a twinkling star or a drifting cloud change. Where the place
 * itself moves more than that (the sea), or something is there from the start, it is 0. It can be thirty
 * pictures, so `turn` is waited for between one and the next: all in one go, they held a sliding page
 * still for a quarter of a second on a slow phone (24 Dec 2026).
 */
export async function leadIn(look, span, turn = () => {}, step = 100) {
  const first = look(0);
  for (let ms = step; ms < Math.min(span, LOOK_MS); ms += step) {
    await turn();
    const now = look(ms);
    let changed = 0;
    for (let i = 0; i < now.length; i += 4) {
      if (Math.abs(now[i] - first[i]) + Math.abs(now[i + 1] - first[i + 1]) + Math.abs(now[i + 2] - first[i + 2]) > 48) changed += 1;
    }
    if (changed > now.length / 4 / 200) return ms === step ? 0 : ms;
  }
  return 0;
}

/** Gives the page its turn whenever `ms` have gone by since it last had one. */
export function turns(ms, now = () => performance.now(), wait = () => new Promise((done) => setTimeout(done, 0))) {
  let since = now();
  return async () => {
    if (now() - since < ms) return;
    await wait();
    since = now();
  };
}

/**
 * One thing after another, each when its turn comes, with the page's own turn between them: a row of posters comes into view
 * all together, and their first pictures, drawn in one go, held a sliding page still as the looking did. One that fails does
 * not keep the next from its turn.
 */
export function oneByOne(turn) {
  let line = Promise.resolve();
  return (work) => {
    const done = line.then(turn).then(work);
    line = done.catch(() => {});
    return done;
  };
}
const inTurn = oneByOne(turns(TURN_MS));

/** How much of `shot`'s scene to pass over at its start: all but a beat of what it shows its place alone. */
async function leadOf(shot) {
  const sample = document.createElement('canvas');
  sample.width = W; sample.height = H;
  const g = sample.getContext('2d', { willReadFrequently: true }), px = createKit(g);
  const { scene } = shot, look = (ms) => {
    g.clearRect(0, 0, W, H);
    try { scene.draw(ms / 1000, px, scene); } catch { /* draw() says so when it is drawn for real */ }
    return g.getImageData(0, 0, W, H).data;
  };
  return Math.max(0, await leadIn(look, shot.span, turns(TURN_MS)) - BEAT_MS);
}

function makeShot(canvas) {
  const shot = {
    canvas, g: canvas.getContext('2d'), scene: null, span: 0, lead: 0, from: null, visible: false, over: false, rested: false,
    loop: 'loop' in canvas.dataset, hover: 'hover' in canvas.dataset, whole: 'whole' in canvas.dataset,
    // a whole reel's: its scenes and how long each is read, the one it rests on, and whether it is on its first time through
    scenes: [], spans: [], total: 0, still: 0, first: false
  };
  shot.px = createKit(shot.g);
  return shot;
}

/**
 * When a shot that began at `from` should have begun, now that it is known to have `lead` ms to pass over. Up to there it
 * shows only its place, so it is moved straight on to it, and one that has got further already goes on from where it is.
 */
export const movedOn = (from, lead, now) => (from === null ? null : from + Math.min(lead, now - from));

/** Draws the shot's scene `ms` into it; `still`, as a picture that is held (px.still in src/kit.js). */
function draw(shot, ms, still = false) {
  const { g, canvas, scene } = shot;
  if (!scene) return;
  g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, W, H);
  shot.px.still = still;
  try { scene.draw(ms / 1000, shot.px, scene); } catch (err) { console.error('a picture could not draw:', err); }
}

/**
 * Where a whole reel's shot is at `now`, in ms from its start, or null if it is holding still: once through when it was
 * first seen, then still; round and round while the pointer or the keyboard is on it.
 */
export function wholeClock({ from, over, first, total }, now, still = false) {
  if (still || from === null) return null;
  const at = now - from;
  if (over) return at % (total + HOLD_MS);
  return first && at < total ? at : null;
}

/** The scene `ms` into a reel whose scenes last `spans` ms, and how far into it: { i, ms }. Past the end, the last at its end. */
export function sceneAt(spans, ms) {
  let start = 0;
  for (let i = 0; i < spans.length; i++) {
    if (ms < start + spans[i] || i === spans.length - 1) return { i, ms: Math.max(0, Math.min(spans[i], ms - start)) };
    start += spans[i];
  }
  return { i: 0, ms: 0 };
}

/** Where the shot is in its scene now, in ms, or null if it is holding its finished picture. */
function clock(shot, now) {
  if (shot.whole) {
    const at = wholeClock(shot, now, calm());
    const { i, ms } = at === null ? { i: shot.still, ms: null } : sceneAt(shot.spans, at);
    if (shot.scenes.length) { shot.scene = shot.scenes[i]; shot.span = shot.spans[i]; }
    return ms;
  }
  if (calm() || shot.from === null) return null;
  const { lead } = shot, at = now - shot.from;
  if (shot.loop) return Math.min(shot.span, lead + at % (shot.span - lead + HOLD_MS));
  if (shot.hover) return shot.over ? lead + at % (shot.span - lead + HOLD_MS) : null;
  return lead + at < shot.span ? lead + at : null;
}

/**
 * Waits until the page has loaded, and the browser has a moment: a whole reel beside the box on the home page waits so, so
 * that the first screen comes as soon as it did without it.
 */
const loaded = () => new Promise((done) => {
  if (document.readyState === 'complete') done();
  else addEventListener('load', () => done(), { once: true });
}).then(() => new Promise((done) => (globalThis.requestIdleCallback ? requestIdleCallback(() => done(), { timeout: 1000 }) : setTimeout(done, 200))));

/** Wakes the pictures in `scope`: the whole page, or a part of it that was added later. */
export function startShots(scope = document) {
  const shots = [...scope.querySelectorAll('canvas.shot[data-reel]')].map(makeShot);
  let ticking = false;
  // a shot at rest shows its finished picture; `rested` says it has been drawn that way (and the page knows it has a
  // picture in it, which a sheet of paper should not be given an empty frame for). A whole reel's, drawn again while it
  // plays (its size changed), is where it has got to, and otherwise, or `finished` (on paper), the scene it rests on
  const rest = (shot, finished = false) => {
    let ms = null;
    if (shot.whole && shot.scenes.length) {
      const at = finished ? null : wholeClock(shot, performance.now(), calm());
      const now = at === null ? { i: shot.still, ms: null } : sceneAt(shot.spans, at);
      shot.scene = shot.scenes[now.i];
      shot.span = shot.spans[now.i];
      ms = now.ms;
    }
    fitCanvas(shot.canvas); draw(shot, ms ?? shot.span, ms === null); shot.rested = true; if (shot.scene) shot.canvas.dataset.drawn = '';
  };
  const tick = () => {
    if (ticking) return;
    ticking = true;
    let last = 0;
    const frame = (now) => {
      const showing = shots.filter((s) => s.visible && s.scene);
      const live = showing.filter((s) => clock(s, now) !== null);
      // one that has just finished (or came back into view after finishing) settles on its finished picture
      for (const shot of showing) if (!live.includes(shot) && !shot.rested) rest(shot);
      if (!live.length) { ticking = false; return; }
      requestAnimationFrame(frame);
      if (now - last < FRAME_MS) return;
      last = now;
      for (const shot of live) { shot.rested = false; draw(shot, Math.min(shot.span, clock(shot, now))); }
    };
    requestAnimationFrame(frame);
  };

  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const shot = shots.find((s) => s.canvas === entry.target);
      shot.visible = entry.isIntersecting;
      if (!shot.visible) continue;
      if (!shot.scene && !shot.asked) {
        shot.asked = true;
        (shot.whole ? loaded() : Promise.resolve()).then(() => loadReel(shot.canvas.dataset.reel)).then(({ reel, durations, line }) => inTurn(() => {
          const i = Math.max(0, Math.min(reel.scenes.length - 1, (Number(shot.canvas.dataset.scene) || 1) - 1));
          shot.scene = reel.scenes[i];
          shot.span = durations[i];
          if (shot.whole) {
            // the reel from its start, on the player's clock (each scene as long as it is read, and the pause after it), so
            // it lasts as long as it says it does; no scene of it is passed over
            Object.assign(shot, { scenes: reel.scenes, spans: line.spans, total: line.total, still: i, first: true, from: performance.now() });
          } else {
            // it starts at once, and is moved on to the first thing in it as soon as that is found
            if (!shot.hover) shot.from = performance.now();
            leadOf(shot).then((lead) => { shot.from = movedOn(shot.from, lead, performance.now()); shot.lead = lead; });
          }
          rest(shot);
          tick();
        })).catch((err) => console.error(err));
      } else {
        tick();
      }
    }
  }, { rootMargin: '80px' });
  const sized = new ResizeObserver((entries) => {
    for (const entry of entries) rest(shots.find((s) => s.canvas === entry.target));
  });
  for (const shot of shots) {
    seen.observe(shot.canvas);
    sized.observe(shot.canvas);
    const holder = shot.hover && shot.canvas.closest('button, a');
    if (!holder) continue;
    // (a whole reel's first time through ends when the pointer leaves it: it rests, as any other does then)
    const set = (over) => () => { shot.over = over; shot.from = performance.now(); if (!over) shot.first = false; tick(); };
    holder.addEventListener('pointerenter', set(true));
    holder.addEventListener('pointerleave', set(false));
    holder.addEventListener('focus', set(true));
    holder.addEventListener('blur', set(false));
  }
  onComfortChange(() => { shots.forEach((s) => { s.rested = false; }); tick(); });
  // on paper each picture is its finished one, not wherever it had got to
  addEventListener('beforeprint', () => { for (const shot of shots) if (shot.scene) rest(shot, true); });

  // how long each reel on show lasts, in words
  for (const el of scope.querySelectorAll('[data-length]')) {
    loadReel(el.dataset.length).then(({ line }) => {
      el.textContent = lengthWords(line.total);
      const poster = el.closest('.poster');   // and its poster's name says so too (posterName)
      poster?.setAttribute('aria-label', posterName(poster.querySelector('.poster-title').textContent, poster.querySelector('.poster-kind').textContent, el.textContent));
    }).catch(() => {});
  }
}
