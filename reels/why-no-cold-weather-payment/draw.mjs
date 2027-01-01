// "Why haven't I got my Cold Weather Payment?", each scene one big picture of its line. What it draws with is answers/letter-kit.mjs, on answers/grid.mjs; the words are in reel.json.
// Orange is above zero and blue is at zero or below, all through it. After a change here: npm run drawn-reels -- why-no-cold-weather-payment.
import { BLUE, GOLD, GREEN, GREY, HAIR, K, letterKit, ORANGE, PAPER, RED, SKIN, STEEL, TEAL, WHITE } from '../../answers/letter-kit.mjs';

export const title = null; // the picture has words of its own there

const WALL = '#4b5a78', UNDER = '#404d69', NIGHT = '#23324f', SNOW = '#dfeaf6', TAN = SKIN.tan;

export function draw(scene, t, px) {
  const kit = letterKit(px), { R, S } = kit, E = (a, b) => px.ease(a, b);
  /** He is in his seventies, at home in a scarf, and can see his own breath. */
  const him = (x, y, how = {}, breath = true) => {
    kit.torso(x, y, TEAL, TAN); kit.head(x, y, TAN, { hair: HAIR.grey, cut: 'bald', ...how });
    px.outlined(() => { kit.rr(x - 9, y + 12, 19, 6, 2, RED[1]); px.rect(x + 4, y + 16, 5, 10, RED[1]); }); px.rect(x - 7, y + 13, 14, 1, RED[2]); px.rect(x - 8, y + 16, 12, 1, RED[0]); for (const v of [19, 22, 25]) px.rect(x + 4, y + v, 5, 1, RED[0]);
    if (breath) { const b = (S * 0.45) % 1; for (const [u, v, q] of [[0, 0, 1.6], [3, -2, 2.2], [7, -3, 1.6]]) if (b > 0.1) px.ellipse(x + 13 + u + 7 * b, y + 6 + v - 3 * b, q * (1.3 - b), q * (1.1 - b), '#8fa3bf'); }
  };
  /** The window at night, with snow going by. */
  const window = (x, y, w, h) => {
    px.outlined(() => px.rect(x - 2, y - 2, w + 4, h + 4, PAPER[2])); px.rect(x, y, w, h, NIGHT);
    for (let i = 0; i < 14; i++) px.set(x + ((i * 11) % w), y + Math.floor((i * 7.3 + S * (3 + (i % 3))) % h), SNOW);
    px.rect(x + (w >> 1), y, 1, h, PAPER[1]); px.rect(x, y + (h >> 1), w, 1, PAPER[1]);
  };
  /** A thermometer, its zero at `zero` and what is in it as high as `at`: orange above, blue below. */
  const thermometer = (x, y, h, zero, at) => {
    const warm = at < zero, c = warm ? ORANGE : BLUE;
    px.outlined(() => { kit.rr(x - 4, y, 9, h, 4, PAPER[2]); kit.disc(x, y + h + 2, 6, PAPER[2]); });
    kit.disc(x, y + h + 2, 4, c[1]); px.rect(x - 1, R(at), 3, y + h - R(at), c[1]); px.rect(x - 2, y + h + 1, 1, 2, c[2]);
    for (let v = y + 5; v < y + h - 2; v += 4) px.rect(x + 3, v, 2, 1, GREY[0]);
    px.rect(x - 7, zero, 15, 1, K);
  };

  // ================= 0: a week of evenings, and what the thermometer comes to is just over zero =================
  if (scene === 0) {
    kit.room(WALL, UNDER);
    window(43, 7, 17, 17);
    const days = Math.floor(E(0.37, 0.5) * 7.99), wob = Math.sin(S * 1.3) * 0.8;
    him(20, 31, { lx: 1, ly: t > 0.36 ? 0 : -1, mood: 'worry' });
    kit.table();
    thermometer(93, 6, 34, 28, 22 + wob);
    px.label('zero', 78, 28.5);
    if (t < 0.34) px.label('not cold enough', 66, 49);
    const north = t > 0.81 && t < 0.97;   // its last moment is its still too, so it ends on the week
    // the seven days, one at a time
    if (!north) for (let i = 0; i < days; i++) { const x = 41 + i * 6; px.outlined(() => px.rect(x, 45, 5, 6, i % 3 === 1 ? ORANGE[2] : BLUE[2])); px.rect(x, 45, 5, 2, i % 3 === 1 ? ORANGE[1] : BLUE[1]); }
    if (t > 0.45 && !north) px.label(t < 0.81 ? '7 days' : 'not cold enough', 62, t < 0.81 ? 37 : 56.5);   // its last moment waits under the Play key, which covers its middle
    if (north) { px.outlined(() => px.rect(47, 32, 23, 13, BLUE[0])); px.line(47, 32, 69, 44, WHITE, 2); px.line(69, 32, 47, 44, WHITE, 2); px.label('a different one', 62, 50); }
    return;
  }

  // ================= 1: each day's average over or under the zero line; then the whole week as one =================
  if (scene === 1) {
    kit.room(NIGHT, '#1c2942', 31);
    const line = 31, mild = [6, -9, 8, -4, 10, 5, -6], cold = [-6, -9, 4, -8, -12, 3, -10], turn = E(0.82, 0.91);
    px.rect(0, line, 107, 1, WHITE); px.label('zero', 92, line - 5);
    const together = E(0.66, 0.76);
    for (let i = 0; i < 7; i++) {
      const from = i === 1 ? 0.03 : 0.43 + i * 0.03, up = E(from, from + 0.05); if (up <= 0) continue;   // the icy one first, by itself
      const v = (mild[i] + (cold[i] - mild[i]) * turn) * 1.6, h = R(Math.abs(v) * up), x = 4 + i * 11, c = v > 0 ? ORANGE : BLUE;
      if (h > 0) { px.outlined(() => px.rect(x, v > 0 ? line - h : line + 1, 8, h, c[1])); px.rect(x, v > 0 ? line - h : line + 1, 2, h, c[2]); }
    }
    if (t > 0.04 && t < 0.4) { px.label('one icy night', 26, 53); if (t > 0.11) kit.cross(92, 45, 4); }
    // the week's own average: a bar across all seven of them
    if (together > 0) {
      const a = 2.4 - 8 * turn, y = R(line - a * 1.6), w = R(76 * together);
      px.outlined(() => px.rect(3, y - 1, w, 3, GOLD[1])); px.rect(3, y - 1, w, 1, GOLD[2]);
      if (together >= 1) px.label('the week', 92, turn < 1 ? 17 : 41);
    }
    if (turn >= 1) { px.label('£25', 92, 52); kit.tick(92, 13, 5); }
    else if (together >= 1 && turn <= 0) kit.cross(92, 45, 4);
    return;
  }

  // ================= 2: two homes side by side, each with a weather station of its own =================
  if (scene === 2) {
    px.rect(0, 0, 107, 61, '#7fa3c7'); px.rect(0, 34, 107, 27, SNOW); px.rect(0, 34, 107, 1, WHITE);
    px.ellipse(18, 36, 26, 8, SNOW); px.ellipse(92, 37, 28, 10, SNOW);
    const station = (x, y, c, k) => { px.outlined(() => { px.rect(x - 6, y + 9, 2, 10, STEEL[1]); px.rect(x + 5, y + 9, 2, 10, STEEL[1]); px.rect(x - 8, y, 17, 10, WHITE); px.poly([[x - 10, y], [x + 10, y], [x, y - 5]], GREY[2]); }); for (let v = y + 2; v < y + 9; v += 2) px.rect(x - 7, v, 15, 1, GREY[1]); if (k > 0) { px.outlined(() => px.rect(x - 2, y + 1, 4, 8, c[1])); px.rect(x - 2, y + 1, 1, 8, c[2]); } };
    const home = (x, y, c) => { px.outlined(() => { px.rect(x - 8, y - 9, 17, 14, c[1]); px.poly([[x - 11, y - 9], [x + 11, y - 9], [x, y - 18]], RED[0]); }); px.poly([[x - 7, y - 12], [x + 7, y - 12], [x, y - 18]], SNOW); px.rect(x - 5, y - 6, 4, 4, GOLD[2]); px.rect(x + 2, y - 4, 4, 9, K); px.rect(x - 8, y - 9, 2, 14, c[2]); };
    const a = E(0.08, 0.17), b = E(0.27, 0.35);
    station(15, 13, ORANGE, a); station(92, 13, BLUE, b);
    // the way from each home to its own station
    for (let i = 0; i < 9 * a; i++) px.rect(R(39 - i * 2.2), R(43 - i * 1.6), 2, 1, ORANGE[0]);
    for (let i = 0; i < 9 * b; i++) px.rect(R(67 + i * 2.2), R(43 - i * 1.6), 2, 1, BLUE[0]);
    home(43, 50, CREAM); home(64, 50, BRICK);
    if (b >= 1) { kit.coin(R(64), R(26 - 2 * Math.abs(Math.sin(S * 2))), 4.4); }
    if (a >= 1 && t < 0.48) px.label('you', 43, 26);
    if (t >= 0.48) {
      const up = R(62 * (1 - E(0.48, 0.55)));
      kit.phone(40, 3 + up, 28, 54, WHITE); px.rect(42, 7 + up, 24, 6, BLUE[1]); px.outlined(() => px.rect(44, 25 + up, 20, 8, PAPER[1]));
      const typed = Math.floor(E(0.56, 0.63) * 5.99); for (let i = 0; i < typed; i++) px.rect(46 + i * 4 - (i > 2 ? 0 : 1), 28 + up, 3, 3, K);
      if (up === 0) { px.label('GOV.UK', 54, 10.5); px.label('postcode', 54, 20); }
      if (t > 0.78) kit.cross(54, 42, 4);
    }
    return;
  }

  // ================= 3: Pension Credit does it; the other three alone do not =================
  if (scene === 3) {
    kit.room(WALL, UNDER);
    him(17, 33, { lx: 1, ly: 0, mood: t > 0.42 && t < 0.63 ? 'smile' : 'worry' }, false);
    kit.table();
    // it was cold enough, and still nothing: before any of the four
    if (t < 0.39) { thermometer(52, 5, 32, 17, 25); kit.tick(66, 22, 5); px.label('cold enough', 80, 38); }
    if (t > 0.17 && t < 0.39) px.label('£0', 92, 20);
    [['Pension Credit', 0.4, true], ['State Pension', 0.62, false], ['PIP', 0.71, false], ['Attendance Allowance', 0.76, false]].forEach(([words, from, yes], i) => {
      const k = E(from, from + 0.06); if (k <= 0) return;
      const x = R(39 + 68 * (1 - k)), y = 3 + i * 12.5;
      px.outlined(() => px.rect(x, R(y), 65, 10, yes ? '#d3f2dc' : PAPER[2])); px.rect(x, R(y) + 9, 65, 1, yes ? GREEN[2] : PAPER[0]);
      if (k >= 1) { px.label(words, x + 27, y + 5.2); if (yes) kit.tick(x + 58, R(y) + 4, 4); else kit.cross(x + 59, R(y) + 5, 2, 2); }
    });
    return;
  }

  // ================= 4: a job rules it out; with none, a child under five or a decision of DWP's does it; and the extra for a disabled child lets a job be =================
  if (scene === 4) {
    kit.room('#5a4a6e', '#4d3f60');
    const job = t < 0.36, child = E(0.43, 0.48), ill = E(0.56, 0.62), extra = t > 0.81;
    if (job) {
      const k = E(0.08, 0.13), both = E(0.18, 0.23);
      worker(px, kit, 28, 25, SKIN.light, HAIR.brown[1], ORANGE); if (both > 0) worker(px, kit, R(78 + 40 * (1 - both)), 25, SKIN.dark, HAIR.black[1], TEAL);
      if (k >= 1) { px.label(both >= 1 ? 'a job, either of you' : 'a job', 53, 53); kit.cross(58, 24, 5, 3); }
      return;
    }
    px.rect(53, 4, 1, 42, '#8a7aa0');
    if (child > 0) { small(kit, px, 26, R(24 + 40 * (1 - child)), S); if (child >= 1) { px.label('under 5', 26, 47); if (!extra) kit.tick(44, 12, 5); } }
    if (ill > 0) { bed(px, kit, R(80 + 50 * (1 - ill)), 26); if (ill >= 1) { px.label('or limited', 78, 40); px.label('capability for work', 80, 47); if (!extra) kit.tick(96, 12, 5); } }
    if (extra) { px.outlined(() => px.rect(4, 51, 99, 9, '#d3f2dc')); px.label('disabled child:', 32, 55.5); px.label('a job is fine', 75, 55.5); }
    else px.label('no job', 53, 56);
    return;
  }

  // ================= 5: the money by itself; and where it has not come, somebody on Universal Credit writes in the journal, and he, who has a pension and so no journal, rings =================
  kit.room(WALL, UNDER);
  const baby = t > 0.11 && t < 0.235, come = E(0.24, 0.29), late = t > 0.58, journal = t > 0.67 && t < 0.838, wrote = E(0.7, 0.79);
  if (journal) {
    kit.torso(20, 32, ORANGE, SKIN.brown); kit.head(20, 32, SKIN.brown, { hair: HAIR.black, cut: 'bun', lx: 1, ly: 1, mood: wrote < 1 ? 'flat' : 'smile' });
    kit.table();
    kit.phone(58, 2, 38, 50, WHITE); px.rect(60, 6, 34, 7, GREEN[0]);
    px.label('journal', 77, 9.5); px.label('Universal Credit', 77, 57);
    kit.lines(63, 17, [26, 20, 0, 28].slice(0, Math.ceil(wrote * 4)), GREY[0]);
    if (wrote >= 1) { px.outlined(() => kit.rr(66, 34, 22, 9, 2, GOLD[1])); px.label('send', 77, 38.5); }
    return;
  }
  const rings = t >= 0.838;
  him(20, 33, { lx: 1, ly: 0, mood: late ? 'worry' : 'smile' }, false);
  if (rings) kit.calling(20, 33, TEAL, TAN);
  kit.table();
  if (baby) { cradle(px, kit, 72, 30, S); px.label('new baby? tell them', 70, 49); }
  else if (rings) {
    const k = E(0.838, 0.87), or = E(0.925, 0.95);
    [['Pension Service', k, 12], ['or Jobcentre', or, 30]].forEach(([words, at, y]) => {
      if (at <= 0) return;
      const x = R(50 + 60 * (1 - at)); px.outlined(() => px.rect(x, y, 50, 12, PAPER[2])); px.rect(x, y + 11, 50, 1, PAPER[0]); px.rect(x, y, 3, 12, TEAL[1]);
      if (at >= 1) px.label(words, x + 26, y + 6);
    });
  } else {
    const days = Math.floor(E(0.44, 0.54) * 14.99);
    if (come > 0 && !late) { kit.stack(50, R(51 - 44 * (1 - come)), 3, 19); if (come >= 1) px.label('£25', 50, 36); }
    if (late) px.label('not come?', 54, 20);
    kit.calendar(72, 7, 31, 27, days); if (days > 13) px.label('14 working days', 85, 42);
  }
}

const CREAM = ['#b9a888', '#e2d4b4', '#f6ecd4'], BRICK = ['#8a4a34', '#b5654a', '#d38a6c'];

/** A small child in a bobble hat, waving. */
function small(kit, px, x, y, S) {
  const [shade, base, , cheek] = SKIN.brown;
  px.outlined(() => { px.rect(x - 5, y + 6, 11, 9, GOLD[1]); px.rect(x - 9, y + 7 - Math.round(Math.abs(Math.sin(S * 3)) * 3), 4, 3, GOLD[1]); kit.rr(x - 6, y - 5, 13, 12, 4, base); kit.rr(x - 7, y - 9, 15, 6, 3, RED[1]); kit.disc(x, y - 11, 2, WHITE); });
  px.rect(x - 7, y - 4, 15, 1, RED[2]); px.rect(x - 4, y, 2, 2, K); px.rect(x + 3, y, 2, 2, K); px.rect(x - 5, y + 3, 2, 1, cheek); px.rect(x + 4, y + 3, 2, 1, cheek); px.rect(x - 1, y + 4, 3, 1, K); px.rect(x + 5, y - 1, 1, 6, shade);
}

/** A baby asleep in a Moses basket. */
function cradle(px, kit, x, y, S) {
  const [, base, , cheek] = SKIN.brown, up = Math.sin(S * 2) > 0 ? 0 : 1;
  px.outlined(() => { kit.rr(x - 20, y + 2, 41, 12, 4, '#cf9a5e'); px.ellipse(x - 12, y - 2, 8, 8, '#e8bd86'); });
  for (let u = x - 17; u < x + 18; u += 5) px.rect(u, y + 5, 3, 2, '#a37440');
  px.outlined(() => kit.rr(x - 15, y - 6, 9, 9, 4, base)); px.rect(x - 13, y - 2, 2, 1, K); px.rect(x - 9, y - 2, 2, 1, K); px.set(x - 14, y, cheek); px.set(x - 7, y, cheek); px.rect(x - 11, y + 1, 2, 1, K);
  px.outlined(() => kit.rr(x - 6, y - 3 + up, 24, 8 - up, 3, GOLD[1])); px.rect(x - 4, y - 2 + up, 20, 1, GOLD[2]);
}

/** Somebody at work, with a mop. */
function worker(px, kit, x, y, skin, hair, c) {
  const [, base, , cheek] = skin;
  px.outlined(() => { px.line(x + 11, y - 12, x + 11, y + 18, '#cf9a5e', 1); px.rect(x + 8, y + 17, 7, 5, GREY[2]); });
  px.outlined(() => { px.rect(x - 6, y + 6, 13, 12, c[1]); px.rect(x + 6, y + 7, 6, 3, c[1]); px.rect(x - 5, y + 18, 4, 5, STEEL[0]); px.rect(x + 2, y + 18, 4, 5, STEEL[0]); kit.rr(x - 7, y - 10, 15, 9, 4, hair); kit.rr(x - 6, y - 6, 13, 12, 4, base); });
  px.rect(x - 6, y + 6, 3, 12, c[2]); px.rect(x + 11, y + 6, 2, 3, base); px.rect(x - 4, y - 1, 2, 2, K); px.rect(x + 3, y - 1, 2, 2, K); px.rect(x - 5, y + 2, 2, 1, cheek); px.rect(x + 4, y + 2, 2, 1, cheek); px.rect(x - 1, y + 3, 3, 1, K);
}

/** Somebody in bed, under a blanket. */
function bed(px, kit, x, y) {
  const [, base, , cheek] = SKIN.light;
  px.outlined(() => { px.rect(x - 21, y - 9, 3, 17, '#94603a'); px.rect(x - 18, y - 1, 38, 7, PAPER[1]); kit.rr(x - 17, y - 6, 12, 7, 3, WHITE); });
  px.outlined(() => { kit.disc(x - 9, y - 5, 5, HAIR.black[1]); kit.rr(x - 12, y - 7, 8, 8, 3, base); });
  px.rect(x - 10, y - 4, 2, 1, K); px.rect(x - 6, y - 4, 1, 1, K); px.rect(x - 9, y - 1, 3, 1, K); px.set(x - 11, y - 2, cheek);
  px.outlined(() => kit.rr(x - 4, y - 5, 25, 11, 3, TEAL[1])); px.rect(x - 2, y - 4, 20, 1, TEAL[2]); for (let u = x + 2; u < x + 19; u += 6) px.rect(u, y - 3, 2, 8, TEAL[0]);
}
