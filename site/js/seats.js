// The picture house on Your reels while there is nothing to show: its seats, seen from the screen. Reelie is asleep in the front row, and the longer
// nothing is on, the more turn up to see it (24 Dec 2026). Drawn by scenery.js as one of the site's scenes, their pictures the bank's own.
import { rand } from '../../src/kit.js';

/** One seat to the next, one row to the one behind it, and how far off the floor the front row's cushions end. */
const PITCH = 30, DEEP = 25, FLOOR = 6, SEAT_W = 28, BACK = 24, HEAD = 34, WAKES_S = 3;
const INK = '#0b0f1a';
/** The seats' red, from the front row, which the screen lights, to the back. */
const REDS = [['#c4453d', '#e2705a', '#8b2b2f'], ['#a03540', '#bf5250', '#6f232d'], ['#77293a', '#8f3b45', '#531d2b'], ['#552035', '#6a2c3e', '#3d1728']];
/**
 * Who sits where, from the front row back, each row from its middle out: { seat: name }. Row by row they are half a seat along. Nobody sits by the
 * cactus, the pug has its eye on the hot dog, and whoever is behind the giraffe cannot see.
 */
const SITS = [
  { '-5': 'tortoise', '-4': 'pelican', '-2': 'cactus', 0: 'reelie', 1: 'penguin', 2: 'snowman', 3: 'hot-dog', 4: 'pug', 5: 'ghost', 6: 'hedgehog', 7: 'alien', '-6': 'old-tv', '-7': 'fox' },
  { '-1': 'giraffe', 0: 'sloth', 1: 'robot', 2: 'lion', 3: 'owl', 4: 'toaster', 5: 'polar-bear', 6: 'goat', '-2': 'banana', '-3': 'dinosaur', '-4': 'teapot', '-5': 'panda', '-6': 'moose', '-7': 'frog' },
  { 0: 'skeleton', '-1': 'meerkat', 1: 'octopus', 2: 'doughnut', 3: 'astronaut', 4: 'hippo', 5: 'parrot', '-2': 'garden-gnome', '-3': 'koala', '-4': 'traffic-light', '-5': 'gorilla', '-6': 'dodo', 6: 'capybara', '-7': 'llama' },
  { 0: 'mummy', 1: 'jelly', 2: 'flamingo', '-1': 'camel', '-2': 'rhino', 3: 'bagpipes', '-3': 'unicorn', 4: 'sheep', '-4': 'puffin', '-5': 'lava-lamp', 5: 'dragon', '-6': 'walrus', 6: 'pineapple', '-7': 'badger' }
];

/** One seat, `x` its left and `base` its foot: what is behind whoever sits in it, or, once they do, what is before them. */
function back(px, x, base, [red, light, dark]) {
  px.rect(INK, x + 1, base - BACK - 1, SEAT_W - 2, BACK); px.rect(INK, x, base - BACK + 1, SEAT_W, BACK);
  px.rect(red, x + 2, base - BACK, SEAT_W - 4, BACK - 1); px.rect(red, x + 1, base - BACK + 2, SEAT_W - 2, BACK - 3);
  px.rect(light, x + 3, base - BACK, SEAT_W - 6, 1); px.rect(dark, x + 3, base - 9, SEAT_W - 6, 1);
}
function front(px, x, base, [red, light, dark]) {
  px.rect(INK, x + 1, base - 7, SEAT_W - 2, 8);
  px.rect(red, x + 2, base - 6, SEAT_W - 4, 5); px.rect(light, x + 2, base - 6, SEAT_W - 4, 1); px.rect(dark, x + 2, base - 2, SEAT_W - 4, 1);
  for (const arm of [x - 1, x + SEAT_W - 3]) { px.rect(INK, arm, base - 13, 4, 14); px.rect('#5a4636', arm + 1, base - 12, 2, 2); }
}

/** Everybody there is, for the service to send their pictures (/bank/seats.json, service/shelf.mjs). */
export const EVERYBODY = [...new Set(SITS.flatMap((row) => Object.values(row)))].filter((name) => name !== 'reelie');

/** What Reelie says: woken by a press, and pressed while something is on. */
const ASKS = 'Is it on yet?', HUSH = 'Shh!';
/** When they come: nobody at first, then one at a time, sooner and sooner, in seconds; and how long getting up on to a seat takes. */
const FIRST_S = 2.5, SLOW_S = 1.8, SOON_S = 0.7, SLOWLY = 3, UP_S = 0.4;
const comes = (n) => (n < SLOWLY ? FIRST_S + n * SLOW_S : FIRST_S + SLOWLY * SLOW_S + (n - SLOWLY) * SOON_S);

/**
 * The seats that are filled, `rows` of them and `reach` either side of the middle, in the order they fill: whoever is in the back row has waited longest, and comes
 * first. With something on, those nearest Reelie first, and only seats all of which can be seen in a hall `w` wide, so that there are as many as there are reels.
 */
function sitters(rows, reach, w = 0) {
  const all = SITS.slice(0, rows).flatMap((row, r) => Object.entries(row).map(([c, name]) => ({ r, c: Number(c), name }))).filter(({ c, name }) => name !== 'reelie' && Math.abs(c) <= reach);
  const first = ({ name }) => (name === 'skeleton' ? -1 : 0), turn = ({ r, c }) => rand(r * 17 + c * 5.3 + 2);
  const off = ({ r, c }) => Math.abs(c * PITCH + (r % 2 ? PITCH / 2 : 0)), seen = w ? all.filter((one) => off(one) + SEAT_W / 2 <= w / 2) : all;
  const near = (one) => (w ? off(one) / PITCH + one.r * 1.6 : 0);
  return seen.sort((a, b) => near(a) - near(b) || first(a) - first(b) || turn(a) - turn(b)).map((one, n) => ({ ...one, n }));
}

/**
 * The hall, `w` by `h`: rows of seats as far up as leaves the page's words (`words`) alone. Nobody is in but Reelie, asleep, whom `reelie` draws.
 * The longer it is looked at (`met`, in seconds) the more turn up, one at a time; and once somebody goes for the page's key (`called`, when they
 * first did, and `keen` while they are at it) the rest hurry in. Held still, they are all in. `pictures` are theirs, or null until they have come.
 * Gives { reelie: [x, y, w, h] }.
 *
 * With something on (`full`, how many reels hang over the seats), Reelie is awake and watching, and so is one more of them for every reel, in the order they
 * always come: as many as anybody can count on the page, and never who made what.
 */
export function seats(px, w, h, t, { words = [], still = false, met = null, keen = false, called = null, poked = null, pointer = null, pictures = null, full = 0, reelie, lookAt }) {
  px.rect('#0b1220', 0, 0, w, h);
  const on = full > 0;
  const under = Math.max(0, ...words.map(([, y, , high]) => y + high)), foot = h - FLOOR, now = met ?? 0;
  const rows = Math.max(1, Math.min(SITS.length, 1 + Math.floor((foot - HEAD - under) / DEEP))), reach = Math.ceil(w / PITCH / 2) + 1;
  const come = (n) => (on ? (n < full ? -1 : Infinity) : still ? -1 : Math.min(comes(n), called === null ? Infinity : called + 0.1 + (n % 9) * 0.09));
  const there = new Map(sitters(rows, reach, on ? w : 0).map((one) => [`${one.r} ${one.c}`, { ...one, at: come(one.n) }]));
  const woken = !still && poked !== null && poked < WAKES_S;
  let spot = null;
  // the wall at the back, and the projector's window in it. Where reels hang the page is their wall, as it is for a moment once the last of them is deleted, when there is no room for a window
  const wall = foot - (rows - 1) * DEEP - 30;
  if (!on && wall >= WINDOW) {
    px.rect('#141a2c', 0, wall, w, h);
    projector(px, w, wall - 16, words, t, { still, keen });
  }
  for (let r = rows - 1; r >= 0; r--) {
    const base = foot - r * DEEP, mid = Math.round(w / 2 - SEAT_W / 2) + (r % 2 ? PITCH / 2 : 0), red = REDS[r];
    if (r < rows - 1) px.rect('rgba(11,18,32,0.2)', 0, 0, w, base + 8);
    for (let c = -reach; c <= reach; c++) back(px, mid + c * PITCH, base, red);
    for (let c = -reach; c <= reach; c++) {
      const x = mid + c * PITCH, one = there.get(`${r} ${c}`), picture = one && pictures?.[one.name];
      if (!r && !c) {
        spot = [x + 1, base - 32, 26, 27];
        const hop = woken && poked < 0.5 ? Math.round(6 * Math.sin((poked / 0.5) * Math.PI)) : 0;
        reelie(px, x + 1, base - 32, t, { asleep: !on && !woken && !keen, still: still || keen, look: still || !pointer ? null : lookAt(x + 14, base - 20, ...pointer), hop });
        if (keen && !woken) { px.rect('#ffcc4d', x + 16, base - 22, 3, 4); px.rect('#1a1a1a', x + 16, base - 20, 3, 1); }   // one eye open, no more
      } else if (picture && now >= one.at) {
        const { rows: art, colours } = picture, wide = Math.max(...art.map((row) => row.length)), k = still ? 1 : Math.min(1, (now - one.at) / UP_S);
        // getting up on to the seat, from behind its cushion; then fidgeting now and again, or sitting bolt upright, each a moment after the last
        const seen = Math.ceil(art.length * k), up = k < 1 || still ? 0 : keen ? 2 + Math.round(2 * Math.abs(Math.sin(t * 6 - one.n))) : Math.floor(t * 1.7 + rand(r * 31 + c * 7.7) * 40) % 17 ? 0 : 1;
        px.sprite(art.slice(0, seen), x + Math.round((SEAT_W - wide) / 2), base - 5 - seen - up, 1, false, colours);
      }
      front(px, x, base, red);
    }
    if (!r) popcorn(px, mid + PITCH, base);
  }
  px.rect('#2b1622', 0, foot + 1, w, FLOOR);
  const says = on ? HUSH : ASKS;
  if (woken) px.bubble(says, Math.min(spot[0] - 2, w - px.textW(says, 12) - 12), spot[1] - 19, 12, spot[0] + 13);
  return { reelie: spot };
}

/** How high the wall has to be for all of the window's light to show. */
const WINDOW = 42;

/** The projector's window in the back wall, where the words leave room for it: lit, with nothing to show, and bright once somebody is about to put something on. */
function projector(px, w, y, words, t, { still, keen }) {
  const x = Math.round(w * (w > 200 ? 0.74 : 0.5)), clear = words.every(([left, top, wide, high]) => x + 26 < left || x - 26 > left + wide || y + 14 < top || y - 18 > top + high);
  if (!clear) return;
  const lit = keen || (!still && Math.floor(t * 5) % 23 === 0) ? 1 : 0.55;
  for (const [r, a] of [[26, 0.05], [19, 0.08], [13, 0.13]]) for (let j = -r; j <= r; j++) { const half = Math.round(Math.sqrt(r * r - j * j)); px.rect(`rgba(255,226,150,${a * lit})`, x - half, y + j, half * 2, 1); }
  px.rect(INK, x - 8, y - 5, 16, 11); px.rect(keen ? '#fffdf2' : '#ffdf8f', x - 7, y - 4, 14, 9);
  px.rect('#fffdf2', x - 3, y - 2, 6, 5);
}

/** Reelie's own box of popcorn, on the arm between two seats. */
function popcorn(px, x, base) {
  px.rect(INK, x - 5, base - 20, 8, 9); px.rect('#fdf6e3', x - 4, base - 19, 6, 7); px.rect('#d8433c', x - 3, base - 19, 1, 7); px.rect('#d8433c', x, base - 19, 1, 7);
  px.rect('#ffe08a', x - 4, base - 21, 2, 2); px.rect('#fff6d6', x - 2, base - 22, 2, 2); px.rect('#ffe08a', x, base - 21, 2, 2);
}
