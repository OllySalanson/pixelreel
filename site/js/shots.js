// Pictures from the reels, drawn live as illustrations: <canvas class="shot" data-reel="name"
// data-scene="2">. Each plays its scene through once when it first scrolls into view, then
// holds the finished picture. With data-loop it keeps looping; with data-hover it waits for
// the pointer or the keyboard to reach the button it sits in. When calm, all hold still.
import { calm, onComfortChange } from './calm.js';
import { fitCanvas } from './player.js';
import { lengthWords, loadReel, posterName } from './reels.js';
import { createKit, H, W } from '../../src/kit.js';

const FRAME_MS = 50;
const HOLD_MS = 1600;   // how long a looping picture rests, finished, before starting again
const BEAT_MS = 400;    // how long a picture shows its place alone before the first thing in it appears
const LOOK_MS = 3000;   // how far into a scene to look for that

/**
 * How long a scene opens on its place alone, in ms, before the first thing in it appears. A scene
 * timed to Peter's words can wait two seconds for its word, and as a picture on a page, where he is
 * not speaking, it then stood empty as it came into view, as if it had not loaded (round P7 on a
 * phone, Maureen: How it works' first step). `look(ms)` gives the scene's pixels at `ms`, four
 * numbers to one; a frame has something new in it once more than one in 200 of its pixels has
 * changed from the first, more than a twinkling star or a drifting cloud change. Where the place
 * itself moves more than that (the sea), or something is there from the start, it is 0.
 */
export function leadIn(look, span, step = 100) {
  const first = look(0);
  for (let ms = step; ms < Math.min(span, LOOK_MS); ms += step) {
    const now = look(ms);
    let changed = 0;
    for (let i = 0; i < now.length; i += 4) {
      if (Math.abs(now[i] - first[i]) + Math.abs(now[i + 1] - first[i + 1]) + Math.abs(now[i + 2] - first[i + 2]) > 48) changed += 1;
    }
    if (changed > now.length / 4 / 200) return ms === step ? 0 : ms;
  }
  return 0;
}

/** How much of `shot`'s scene to pass over at its start: all but a beat of what it shows its place alone. */
function leadOf(shot) {
  const sample = document.createElement('canvas');
  sample.width = W; sample.height = H;
  const g = sample.getContext('2d', { willReadFrequently: true }), px = createKit(g);
  const look = (ms) => {
    g.clearRect(0, 0, W, H);
    try { shot.scene.draw(ms / 1000, px, shot.scene); } catch { /* draw() says so when it is drawn for real */ }
    return g.getImageData(0, 0, W, H).data;
  };
  return Math.max(0, leadIn(look, shot.span) - BEAT_MS);
}

function makeShot(canvas) {
  const shot = {
    canvas, g: canvas.getContext('2d'), scene: null, span: 0, lead: 0, from: null, visible: false, over: false, rested: false,
    loop: 'loop' in canvas.dataset, hover: 'hover' in canvas.dataset
  };
  shot.px = createKit(shot.g);
  return shot;
}

/** Draws the shot's scene `ms` into it. */
function draw(shot, ms) {
  const { g, canvas, scene } = shot;
  if (!scene) return;
  g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, W, H);
  try { scene.draw(ms / 1000, shot.px, scene); } catch (err) { console.error('a picture could not draw:', err); }
}

/** Where the shot is in its scene now, in ms, or null if it is holding its finished picture. */
function clock(shot, now) {
  if (calm() || shot.from === null) return null;
  const { lead } = shot, at = now - shot.from;
  if (shot.loop) return Math.min(shot.span, lead + at % (shot.span - lead + HOLD_MS));
  if (shot.hover) return shot.over ? lead + at % (shot.span - lead + HOLD_MS) : null;
  return lead + at < shot.span ? lead + at : null;
}

/** Wakes the pictures in `scope`: the whole page, or a part of it that was added later. */
export function startShots(scope = document) {
  const shots = [...scope.querySelectorAll('canvas.shot[data-reel]')].map(makeShot);
  let ticking = false;
  // a shot at rest shows its finished picture; `rested` says it has been drawn that way
  // (and the page knows it has a picture in it, which a sheet of paper should not be given an empty frame for)
  const rest = (shot) => { fitCanvas(shot.canvas); draw(shot, shot.span); shot.rested = true; if (shot.scene) shot.canvas.dataset.drawn = ''; };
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
        loadReel(shot.canvas.dataset.reel).then(({ reel, durations }) => {
          const i = Math.max(0, Math.min(reel.scenes.length - 1, (Number(shot.canvas.dataset.scene) || 1) - 1));
          shot.scene = reel.scenes[i];
          shot.span = durations[i];
          shot.lead = leadOf(shot);
          if (!shot.hover) shot.from = performance.now();
          rest(shot);
          tick();
        }).catch((err) => console.error(err));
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
    const set = (over) => () => { shot.over = over; shot.from = performance.now(); tick(); };
    holder.addEventListener('pointerenter', set(true));
    holder.addEventListener('pointerleave', set(false));
    holder.addEventListener('focus', set(true));
    holder.addEventListener('blur', set(false));
  }
  onComfortChange(() => { shots.forEach((s) => { s.rested = false; }); tick(); });
  // on paper each picture is its finished one, not wherever it had got to
  addEventListener('beforeprint', () => { for (const shot of shots) if (shot.scene) rest(shot); });

  // how long each reel on show lasts, in words
  for (const el of scope.querySelectorAll('[data-length]')) {
    loadReel(el.dataset.length).then(({ line }) => {
      el.textContent = lengthWords(line.total);
      const poster = el.closest('.poster');   // and its poster's name says so too (posterName)
      poster?.setAttribute('aria-label', posterName(poster.querySelector('.poster-title').textContent, poster.querySelector('.poster-kind').textContent, el.textContent));
    }).catch(() => {});
  }
}
