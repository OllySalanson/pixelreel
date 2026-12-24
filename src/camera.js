// How close what is on a stage (stage.js) is seen: as near as all that happens in the scene lets it come, so that what the scene
// is about fills the picture, not the wall behind it. In the middle one of 4,555 scenes it took 187 of the picture's 320 pixels
// across and 97 of its 180 down (24 Dec 2026). The place behind stays whole and where it is, so a room never swells or shrinks
// from one scene to the next, and feet stay on its floor. Pure: it is told where things are, and draws nothing.

const W = 320, H = 180;

/** How many times as big what is on a stage may be drawn, the biggest first: a pixel of a drawing is then 6, 5.5, 5, 4.5, 4 or 3.5 of the picture's, and not 3. */
export const CLOSER = [12, 11, 10, 9, 8, 7].map((n) => n / 6);
/** The least room there is, in picture pixels: at each side of what stands there and its names, over it and under it, and round what spreads out from it, such as the rings round a phone. */
export const ROOM = { side: 12, over: 9, under: 2, spread: 4 };
/** How much of the picture's foot, at its right, names are kept out of: the player's key that fills the screen lies there (site.css) while a reel is paused. */
const KEY = 34;
/** How far up the place and all in it may be moved for the names under what stands there, so that they may be bigger. */
const LIFT = 8;
/** How much bigger than in the scene before it, in the same place, anything may be: whoever is in both does not double in size. */
const MORE = 0.5;
/** What is not closer at all. */
export const WHOLE = { k: 1, x: 0, y: 0, lift: 0 };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** Whether all of a scene is seen, with its room, drawn as `shot` has it. */
const inside = ({ k, x, y }, { near, all, low = 0 }) => low * k + x <= W - KEY && near.x0 * k + x >= ROOM.side && near.x1 * k + x <= W - ROOM.side && near.y0 * k + y >= ROOM.over && near.y1 * k + y <= H - ROOM.under &&
  all.x0 * k + x >= ROOM.spread && all.x1 * k + x <= W - ROOM.spread && all.y0 * k + y >= ROOM.spread;

/** A scene drawn `k` times as big: in the middle across, and up from the ground it stands on, or with a little more air over it than under it where nothing in it stands. */
function drawnBy(k, { near, all, low = 0, ground }) {
  const x = Math.round(clamp(Math.min(W / 2 - ((near.x0 + near.x1) / 2) * k, W - KEY - low * k), ROOM.spread - all.x0 * k, W - ROOM.spread - all.x1 * k));
  if (ground === null) {
    const spare = H - ROOM.over - ROOM.under - (near.y1 - near.y0) * k;
    return { k, x, y: Math.round(Math.max(H - ROOM.under - Math.min(spare * 0.35, 19) - near.y1 * k, ROOM.spread - all.y0 * k)), lift: 0 };
  }
  const lift = Math.max(0, Math.ceil(ground + (near.y1 - ground) * k - (H - ROOM.under)));
  return { k, x, y: Math.round(ground - lift - ground * k), lift };
}

/**
 * How a scene is drawn in which what stands there, its names and what is said are in the box `near`, and everything that happens
 * is in the box `all` ({ x0, y0, x1, y1 }, picture pixels), its names no further across than `low`, and its feet on row `ground`,
 * or null where all of it is up in the air: { k, x, y, lift }, `k` times as big, then moved by x and y, and its place `lift` rows
 * up. As the scene `before` it in the same place was, if that is near enough, so whoever is in both is not a little bigger, or
 * further along, for nothing.
 */
export function framed(scene, before = null) {
  const { near, ground } = scene;
  const own = CLOSER.filter((k) => !before || k <= before.k + MORE).map((k) => drawnBy(k, scene)).find((shot) => shot.lift <= LIFT && inside(shot, scene)) ?? WHOLE;
  if (!before || before.k === 1 || before.k > own.k || own.k - before.k >= 0.2) return own;
  const middle = ((near.x0 + near.x1) / 2) * before.k + before.x, stands = ground === null ? before.lift === 0 : Math.abs(ground * before.k + before.y + before.lift - ground) < 1;
  return stands && Math.abs(middle - W / 2) < 24 && inside(before, scene) ? before : drawnBy(before.k, scene);
}

/** Whether all that is in the box `near` would be in the picture, drawn as `shot` has it, with no room to spare. */
export const seen = ({ k, x, y }, near) => near.x0 * k + x >= 0 && near.x1 * k + x <= W && near.y0 * k + y >= 0 && near.y1 * k + y <= H;

/** How long it takes to go from how one scene was drawn to how the next one is, in seconds. */
export const GLIDES = 0.7;
/** Part of the way from one to the other at `t` seconds: slowly off, and slowly there. What is seen from both is seen all the way. */
export function towards(from, to, t) {
  const u = clamp(t / GLIDES, 0, 1), way = u * u * (3 - 2 * u);
  return Object.fromEntries(Object.keys(to).map((key) => [key, from[key] + (to[key] - from[key]) * way]));
}
