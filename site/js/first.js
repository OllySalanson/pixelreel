// The film on the home page's first screen (service/first.mjs): a letter turns into its cartoon by itself, silent, and a press plays it over the page with its voice.
// It moves before this script has come, as a picture (scripts/first-film.mjs), and is drawn from the end of that picture on, round and round, with its words under it.
// Reelie rolls over the letter, and then stands on top of it all, where his eyes follow whoever is there.
import { calm, onComfortChange } from './calm.js';
import { hopHeight, lookAt, SAYINGS } from './landscape.js';
import { paintReelie, SIZE } from './letter.js';
import { loadReel } from './reels.js';
import { BAKED_MS, filmAt, paintRoll, TURNED_MS, WAITS_MS } from './roll.js';
import { createKit, H, W } from '../../src/kit.js';

const FRAME_MS = 40, HOLD_MS = 2600;   // how long it stays on its last picture before it begins again
const LONG = 62;   // letters of a line that would be three on a phone, and push the box down: it is set smaller
const SAY_MS = 2600, LOOKS_MS = 6000;  // how long what he says is up, and how long he looks at a pointer that has stopped

/** Which scene it is `ms` into the film, and how far into that. */
export function sceneAt(spans, ms) {
  let i = 0;
  while (i < spans.length - 1 && ms >= spans[i]) ms -= spans[i++];
  return { i, ms: Math.min(ms, spans[i] - 1) };
}

export function startFirst(holder = document.getElementById('first-film')) {
  const canvas = holder?.querySelector('.ff-film'), g = canvas?.getContext('2d');
  if (!g) return;
  const $ = (name) => holder.querySelector(`.ff-${name}`), says = $('says'), him = $('reelie'), face = him.getContext('2d'), perch = $('perch'), hello = $('hello'), hold = $('hold'), moves = holder.querySelector('.ff-moves > img');
  const small = Object.assign(document.createElement('canvas'), { width: SIZE, height: 33 }), px = createKit(g), root = document.documentElement;
  let show = null, t = null, last = 0, held = false, seen = true, frame = 0, drawn = false;   // `t`: how far into the whole of it, letter and all; `drawn`: here, not by the picture
  let eyes = null, looked = 0, poked = -Infinity, pokes = 0, talks = null;

  const film = () => {
    const { i, ms } = sceneAt(show.line.spans, filmAt(t)), scene = show.reel.scenes[i];
    scene.draw(ms / 1000, px, scene);
  };
  const paint = () => {
    // whole pixels to each of the picture's own, as a reel's player draws (player.js): between two that met in the middle of one, the letter under it showed as faint lines
    const scale = Math.max(1, Math.min(4, Math.ceil(canvas.offsetWidth * (devicePixelRatio || 1) / W)));
    if (!canvas.offsetWidth) return;
    if (canvas.width !== W * scale) Object.assign(canvas, { width: W * scale, height: H * scale });
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, W, H);
    paintRoll(g, t, film, small);
  };
  /** From the picture that came with the page to what is drawn here. */
  const takes = () => { drawn = true; holder.dataset.on = ''; paint(); };   // shown first: what is not has no size to be drawn at
  const puts = (words) => { says.textContent = words; says.toggleAttribute('data-long', words.length > LONG); };
  const tell = () => {
    const at = t < WAITS_MS ? 'letter' : t < TURNED_MS ? 'turning' : 'film', words = at === 'film' ? show.reel.scenes[sceneAt(show.line.spans, filmAt(t)).i].caption ?? '' : holder.dataset.opens;
    if (holder.dataset.p !== at) { holder.dataset.p = at; if (at === 'film' && talks === null) say(0); }
    if (says.textContent !== words) puts(words);
  };
  const say = (nth) => {
    clearTimeout(talks);
    hello.textContent = SAYINGS[nth % SAYINGS.length];
    perch.dataset.says = '';
    talks = setTimeout(() => { delete perch.dataset.says; }, SAY_MS);
  };
  const looks = (now) => {
    paintReelie(face, { look: now - looked < LOOKS_MS ? eyes : null, shut: !calm() && now % 3900 > 3760 });
    him.style.translate = `0 ${-hopHeight((now - poked) / 1000) * 2}px`;
  };
  /** Whether it goes on by itself just now. */
  const runs = () => seen && !held && !calm() && !document.hidden && !root.hasAttribute('data-ring') && !document.querySelector('dialog[open]');

  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    if (now - last < FRAME_MS) return;
    const step = Math.min(now - last, 250);
    last = now;
    if (!holder.offsetWidth) return;
    if (!document.hidden) looks(now);
    if (!runs()) { if (!drawn && !calm()) takes(); return; }   // the picture that came with the page would go on moving
    t += step;
    if (t >= WAITS_MS + show.line.total + HOLD_MS) t = 0;
    if (!drawn && t >= BAKED_MS) takes();
    else if (drawn) paint();
    tell();
  };
  const starts = () => {
    cancelAnimationFrame(frame);
    if (calm()) {   // the still picture that came with the page, and Reelie, looking ahead
      delete holder.dataset.on; delete holder.dataset.p;
      drawn = false; t = null;
      puts(holder.dataset.opens);
      looks(0);
      return;
    }
    if (t === null) {
      // how long the picture that came with the page has been moving: since it came, or since the page was first drawn. Where it does not say, or is the still one, from the beginning
      const came = moves.complete && moves.naturalWidth && /first-film/.test(moves.currentSrc) ? performance.getEntriesByName(moves.currentSrc).at(-1)?.responseEnd : 0;
      t = came ? Math.min(performance.now() - Math.max(came, performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0), BAKED_MS) : 0;
      if (!came) takes();
    }
    last = performance.now();
    tell();
    frame = requestAnimationFrame(tick);
  };

  const follow = ({ clientX, clientY }) => {
    const box = him.getBoundingClientRect(), s = box.width / SIZE;
    if (!s || calm()) return;
    [eyes, looked] = [lookAt(0, 0, (clientX - box.left) / s - 15, (clientY - box.top) / s - 15), performance.now()];
  };
  for (const kind of ['pointermove', 'pointerdown']) document.addEventListener(kind, follow, { passive: true });
  document.addEventListener('touchmove', (e) => follow(e.touches[0]), { passive: true });
  perch.addEventListener('click', () => { if (calm()) return; poked = performance.now(); say(++pokes); });
  hold.addEventListener('click', () => { held = !held; hold.setAttribute('aria-pressed', held); });
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }).observe(holder);
  onComfortChange(() => { if (show && calm() === Boolean(t !== null)) starts(); });
  Promise.all([loadReel(holder.dataset.film), document.fonts?.load("20px 'Orange Kid'").catch(() => {})]).then(([it]) => { show = it; starts(); }, () => { /* the picture that came with the page stays, and the page is as it is */ });
}

if (globalThis.document) startFirst();   // test/ asks it for its scenes without a page
