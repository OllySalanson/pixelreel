// Puts the pixel landscapes (landscape.js) behind the site's bands of sky and night:
// <canvas class="scene" data-scene="hero">. Each is drawn on a coarse grid (one of its pixels
// is UNIT of the page's), a few times a second, and only while it is on screen.
// When calm, each is drawn once and holds still.
import { calm, onComfortChange } from './calm.js';
import { ROOM, SCENES } from './landscape.js';
import { createKit } from '../../src/kit.js';

const UNIT = 4;         // page pixels to one pixel of scenery, the same as --u in site.css
// what stands framed over a scene: its players, the box beside one, the examples' posters and what is beside a member's box, its button too (a star in the narrow
// strip between a poster's frame and the screen's edge, or in the gap between two, looked like a speck of dust: round P1)
export const FRAMED = '.reel, .mynotes, .poster, .starter, .used-now';
const FRAME_MS = 125;   // 8 frames a second: slow, calm movement
const KEEN_MS = 40;     // and while a scene has something to hurry for
const FOOT = 96;        // how much of a scene's foot must show before it counts as seen, in page pixels
const WATCH_MS = 6000;  // how long Reelie goes on looking at a pointer that has stopped moving
const TAP = 16;         // how far a finger may slip, in page pixels, and still have pressed
const HOP_MS = 600;     // how long to draw every frame after Reelie is pressed

export function startScenes() {
  // the paper a scene runs into, at the hills' foot and the dusk's top: where a high contrast
  // setting puts the site's colours out for the system's, the screen's own, which the paper
  // has become (in the site's cream the hills ended on a band of it, against black: round 107)
  const forced = matchMedia('(forced-colors: active)');
  const paper = () => (forced.matches ? 'Canvas' : getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || '#faf3e1');
  // a morning on every paper but Dark, whose bands of sky are night (site.css): chosen, or the phone's own
  const day = () => document.documentElement.dataset.paper !== 'night';
  const scenes = [...document.querySelectorAll('canvas.scene[data-scene]')].map((canvas) => ({
    canvas, g: canvas.getContext('2d'), draw: SCENES[canvas.dataset.scene], visible: false, w: 0, h: 0, quiet: [], words: [], met: null,
    spot: null, poked: null, pokes: 0,   // where Reelie stands in it, if it does, and when it was last pressed
    key: canvas.dataset.pictures ? canvas.parentElement.querySelector('.mine-none .btn-gold') : null, keen: false, called: null, pictures: null, asked: false   // Your reels, with none (seats.js)
  })).filter((scene) => scene.draw);
  for (const scene of scenes) scene.px = createKit(scene.g);
  const born = performance.now();

  // where the words are, in the scene's own pixels, with room round them: enough for the
  // tall letters of OpenDyslexic, which reach well above and below their own line. Nothing
  // hidden: it would leave a plain patch where the page's top left is, wherever that is.
  const quietZones = (scene, box, which) => [...scene.canvas.parentElement.querySelectorAll(which)].map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.height).map((r) =>
    [Math.floor((r.left - box.left) / UNIT) - ROOM, Math.floor((r.top - box.top) / UNIT) - ROOM, Math.ceil(r.width / UNIT) + ROOM * 2, Math.ceil(r.height / UNIT) + ROOM * 2]);
  // Reelie is only painted on a canvas, behind the page, so the page watches the pointer for
  // it: its eyes follow, and a press on it (that is not a press on anything else) makes it hop.
  let pointerAt = null;
  const inScene = (scene, x, y) => {
    const box = scene.canvas.getBoundingClientRect();
    return [(x - box.left) / UNIT, (y - box.top) / UNIT];
  };
  const onReelie = (e) => (e.target instanceof Element && e.target.closest('a, button, input, label, summary, dialog, .reel') ? null : scenes.find((scene) => {
    if (!scene.spot || !scene.visible) return false;
    const [x, y] = inScene(scene, e.clientX, e.clientY), [left, top, w, h] = scene.spot;
    return x >= left - 2 && x < left + w + 2 && y >= top - 2 && y < top + h + 2;
  }) ?? null);
  const rings = () => document.documentElement.hasAttribute('data-ring');   // the page says who to ring (notes.js): nobody grins under that
  const paint = (scene, now) => {
    if (!scene.w) return;
    // where the words are now: they move when the letters change, without the scene changing size;
    // and where the players are, with the box beside them, as the stars keep clear of those too
    // (one just over a frame, or dim through its shadow, looked like a speck of dust: round 50)
    const box = scene.canvas.getBoundingClientRect();
    scene.words = quietZones(scene, box, '[data-quiet]');
    scene.quiet = [...scene.words, ...quietZones(scene, box, FRAMED)];
    scene.g.setTransform(UNIT, 0, 0, UNIT, 0, 0);   // drawn at the page's own resolution, so its words are crisp
    scene.g.imageSmoothingEnabled = false;
    const still = calm();
    // a scene's foot, where anyone in it stands, can be a long scroll below its top
    const whole = scene.spot ? box.top + (scene.spot[1] + scene.spot[3]) * UNIT <= innerHeight : box.bottom - FOOT <= innerHeight;   // and Hello! waits until all of Reelie is there to say it
    const full = Number(scene.canvas.dataset.full) || 0;
    if (scene.full && !full) scene.met = scene.called = null;   // the last of their reels is deleted: the hall empties, and fills one by one from then (25 Dec 2026)
    scene.full = full;
    if (scene.met === null && scene.visible && whole) scene.met = now;
    const met = scene.met === null ? null : (now - scene.met) / 1000;
    const pointer = pointerAt && now - pointerAt.when < WATCH_MS ? inScene(scene, pointerAt.x, pointerAt.y) : null;
    const poked = scene.poked === null ? null : (now - scene.poked) / 1000;
    // somebody going for the key of the page's own that this scene is about, and when they first did
    const keen = Boolean(scene.key?.matches(':hover, :focus-visible'));
    if (keen && met !== null) scene.called ??= met;
    scene.keen = keen;
    scene.spot = scene.draw(scene.px, scene.w, scene.h, still ? 6.5 : (now - born) / 1000, { quiet: scene.quiet, words: scene.words, paper: paper(), day: day(), still, keen, called: scene.called, pictures: scene.pictures, full, met, pointer, poked, pokes: scene.pokes, nobody: rings(), letter: quietZones(scene, box, '#munch'), fold: (innerHeight - box.top - scrollY) / UNIT })?.reelie ?? null;
  };
  const size = (scene) => {
    const box = scene.canvas.getBoundingClientRect();
    const width = Math.round(box.width), height = Math.round(box.height);
    if (width === scene.canvas.width && height === scene.canvas.height && scene.w) return;
    // the canvas holds exactly the pixels it shows, so nothing is squeezed; the scene is
    // drawn in whole units, and what hangs over the edge of the last one is cut off
    Object.assign(scene.canvas, { width, height });
    Object.assign(scene, { w: Math.ceil(width / UNIT), h: Math.ceil(height / UNIT) });
    paint(scene, performance.now());
  };

  let ticking = false;
  const tick = () => {
    if (ticking || calm()) return;
    ticking = true;
    let last = 0;
    const frame = (now) => {
      const live = scenes.filter((s) => s.visible);
      if (!live.length || calm() || document.hidden) { ticking = false; return; }
      requestAnimationFrame(frame);
      if (now - last < (live.some((s) => s.keen) ? KEEN_MS : FRAME_MS)) return;
      last = now;
      for (const scene of live) paint(scene, now);
    };
    requestAnimationFrame(frame);
  };

  // a scene with pictures of the bank's in it has them once it is looked at
  const fetched = (scene) => {
    if (!scene.canvas.dataset.pictures || scene.asked) return;
    scene.asked = true;
    fetch(scene.canvas.dataset.pictures).then((res) => (res.ok ? res.json() : null)).then((sent) => { scene.pictures = sent?.pictures ?? null; paint(scene, performance.now()); }).catch(() => { scene.asked = false; });   // the seats stay empty, and the page says all it said
  };
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const scene = scenes.find((s) => s.canvas === entry.target);
      scene.visible = entry.isIntersecting;
      if (scene.visible) fetched(scene);
    }
    tick();
  });
  const sized = new ResizeObserver((entries) => {
    for (const entry of entries) size(scenes.find((s) => s.canvas === entry.target));
  });
  for (const scene of scenes) { seen.observe(scene.canvas); sized.observe(scene.canvas); }
  const looksAt = ({ clientX, clientY }) => { pointerAt = { x: clientX, y: clientY, when: performance.now() }; };
  const over = (e) => {
    looksAt(e);
    document.documentElement.classList.toggle('on-reelie', !calm() && Boolean(onReelie(e)));
  };
  addEventListener('pointermove', over, { passive: true });
  // A press is heard as it lifts, near where it came down, not by its click: Safari on a phone makes no click of a finger on what is only painted
  let down = null;
  addEventListener('pointerdown', (e) => {   // a finger comes down with no move before it: the page knows at once whether it is on Reelie
    over(e);
    down = e.button || calm() ? null : { scene: onReelie(e), x: e.clientX, y: e.clientY };
  }, { passive: true });
  addEventListener('touchmove', (e) => looksAt(e.touches[0]), { passive: true });   // and its eyes follow a finger wherever it goes, while it moves the page too
  addEventListener('mousedown', (e) => { if (e.detail > 1 && !calm() && onReelie(e)) e.preventDefault(); });   // pressed quickly, over and over, it is Reelie that is pressed, and no words near it are picked
  addEventListener('pointerup', (e) => {
    const scene = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < TAP ? down.scene : null;
    down = null;
    if (!scene) return;
    scene.poked = performance.now();
    scene.pokes++;
    // the hop is over in half a second: draw every frame of it, not the scenery's usual few a second
    const hop = (now) => { paint(scene, now); if (now - scene.poked < HOP_MS) requestAnimationFrame(hop); };
    requestAnimationFrame(hop);
  });
  document.addEventListener('visibilitychange', tick);
  const again = () => { scenes.forEach((s) => paint(s, performance.now())); tick(); };
  onComfortChange(again);
  forced.addEventListener('change', again);   // the setting turned on or off with the page open
  addEventListener('resize', again);   // the window ends somewhere else, held still or not
  new MutationObserver(again).observe(document.documentElement, { attributeFilter: ['data-ring'] });
  for (const { canvas } of scenes) if (canvas.dataset.pictures) new MutationObserver(again).observe(canvas, { attributeFilter: ['data-full'] });   // a reel more on Your reels, or one less (mine.js)
  // the pixel font arrives after the first frame: draw again with it
  document.fonts?.ready.then(() => scenes.forEach((s) => paint(s, performance.now())));
}
