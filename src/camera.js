// How close a stage (stage.js) is seen: as near as all that happens in the scene lets the camera come, so that what the scene
// is about fills the picture, not the wall behind it. The middle one of 4,555 scenes in reels used 187 of the
// picture's 320 pixels across and 97 of its 180 down (24 Dec 2026). Pure: it is told where things are, and draws nothing.
import { GROUND } from './stage.js';

const W = 320, H = 180;

/** How many times as big what stands in a scene may be drawn, the closest first: one pixel of its drawings is then 6, 5.5, 5 ... 3 of the picture's. */
export const CLOSER = [12, 11, 10, 9, 8, 7, 6].map((n) => n / 6);
/** The room left round what stands in the scene and its labels, in the picture's pixels as it is seen: at each side, over it and under it. */
export const ROOM = { side: 12, over: 9, under: 5 };
/** The least there is round what spreads out from it, such as the rings round a phone. */
const EDGE = 4;

export const WHOLE = { cast: { k: 1, x: 0, y: 0 }, place: { k: 1, x: 0, y: 0 } };
export const trial = { way: 'dolly' };   // while versions are compared

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** How far up the place and all in it may be moved for the names under what stands in it, so they may be bigger. */
const LIFT = 8;
const lifted = (k, { near, grounded }) => (trial.way === 'stay' && grounded ? Math.max(0, Math.ceil(GROUND + (near.y1 - GROUND) * k - (H - 2))) : 0);
/** Whether what is in a scene can be drawn `k` times as big and all of it seen, with room round it. */
function fits(k, scene) {
  const { near, all, grounded } = scene, lift = lifted(k, scene), top = (y) => GROUND - lift - (GROUND - y) * k;
  if (trial.way === 'stay' && grounded && (lift > LIFT || top(near.y0) < ROOM.over || top(all.y0) < EDGE)) return false;
  return (near.x1 - near.x0) * k <= W - 2 * ROOM.side && (near.y1 - near.y0) * k <= H - ROOM.over - (trial.way === 'stay' ? 2 : ROOM.under) &&
    (all.x1 - all.x0) * k <= W - 2 * EDGE && (all.y1 - all.y0) * k <= H - 2 * EDGE;
}

/**
 * Where the camera stands for a scene in which what stands there, its labels and what is said are in the box `near`, and
 * everything that happens is in the box `all` ({ x0, y0, x1, y1 }, picture pixels), for a scene that stands on the ground
 * (`grounded`) or up in the air. `cast` is how what is on the stage is drawn, `place` how the place behind it is: `k` times
 * as big, then moved by x and y. The place is further off, so it comes closer half as much, and is never moved past its own edge.
 */
export function framed({ near, all, grounded = true }, before = null) {
  const own = CLOSER.find((one) => fits(one, { near, all, grounded })) ?? 1, was = before?.cast.k;
  // as close as the scene before it, if that is near enough, so whoever is in both is not a little bigger or smaller for nothing
  const k = was > 1 && was < own && own - was < 0.2 ? was : own;
  trial.log?.push({ near, all, k });
  if (trial.way === 'today' || k === 1) return WHOLE;
  const behind = trial.way === 'crop' ? k : trial.way === 'stay' ? 1 : Math.round((1 + (k - 1) / 2) * 6) / 6;
  // where it stood for the scene before, if all of this one is well inside that
  if (was === k && holds(before.cast, { near, all })) return before;
  // across, in the middle; the rings and the like still inside
  let x = clamp(W / 2 - ((near.x0 + near.x1) / 2) * k, EDGE - all.x0 * k, W - EDGE - all.x1 * k);
  // up and down: a little more air over it than floor under it, and the ground no lower or higher than the place has to show
  const over = near.y0 * k, under = near.y1 * k, spare = H - ROOM.over - ROOM.under - (under - over);
  let y = clamp(H - ROOM.under - Math.min(spare * 0.35, 16) - under, EDGE - all.y0 * k, H - EDGE - all.y1 * k);
  if (grounded) { const ground = clamp(y + GROUND * k, H - (H - GROUND) * behind, GROUND * behind); y = ground - GROUND * k; }
  if (trial.way === 'crop') { x = clamp(x, W - W * k, 0); y = clamp(y, H - H * k, 0); }
  x = Math.round(x); y = Math.round(y);
  if (trial.way === 'stay') { const lift = lifted(k, { near, grounded }); return { cast: { k, x, y: grounded ? Math.round(GROUND - lift - GROUND * k) : y }, place: { k: 1, x: 0, y: -lift } }; }
  if (trial.way === 'crop') return { cast: { k, x, y }, place: { k, x, y } };
  const mid = (near.x0 + near.x1) / 2, level = grounded ? y + GROUND * k - GROUND * behind : H / 2 - ((near.y0 + near.y1) / 2) * behind;
  return { cast: { k, x, y }, place: { k: behind, x: clamp(Math.round(W / 2 - mid * behind), Math.floor(W - W * behind), 0), y: clamp(Math.round(level), Math.floor(H - H * behind), 0) } };
}

/** Whether all of a scene is seen, with room round it, from where `cast` puts it. */
function holds({ k, x, y }, { near, all }) {
  const inside = (box, side, over, under) => box.x0 * k + x >= side && box.x1 * k + x <= W - side && box.y0 * k + y >= over && box.y1 * k + y <= H - under;
  const lopsided = Math.abs(((near.x0 + near.x1) / 2) * k + x - W / 2);
  return lopsided < 24 && inside(near, ROOM.side, ROOM.over, 2) && inside(all, EDGE, EDGE, 0);
}

/** How long the camera takes to go from where one scene left it to where the next has it, in seconds. */
export const GLIDES = 0.7;
/** Part of the way from one framing to another at `t` seconds: slowly off, and slowly there. What is seen from both is seen all the way. */
export function gliding(from, to, t) {
  const u = clamp(t / GLIDES, 0, 1), k = u * u * (3 - 2 * u), way = (a, b) => ({ k: a.k + (b.k - a.k) * k, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
  return { cast: way(from.cast, to.cast), place: way(from.place, to.place) };
}
