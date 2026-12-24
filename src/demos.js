// Ready-made pictures for what words alone lose people at, each of them the thing itself and not a
// sign for it: a short way beside a long one, gone at the same speed (`ways`); waves added to one
// another until a pattern stands up out of them (`waves`); a crowd pushed through a tight place
// (`squeeze`); and one thing or the other, tossed over and over (`tosses`). All are worked out from t alone, so they pause, and stand finished when held still (px.still).

const INK = '#1a1a1a', NIGHT = '#0b1220', LIGHT = '#fdf6e3', GOLD = '#ffcc4d', TEAL = '#55d6be', RED = '#d63a3a';
const BLUE = '#5aa9e6', DARK = '#1b2740', BAND = '#13203a', ROOM = '#29456b', EDGE = '#2a3d5e', STREAK = '#2f4468', HOT = ['#8a98a8', '#b0483a', '#e8642c', '#ffb03a', '#ffe9a0'], PLATE = '#9fb3c8', MUTED = '#5b6d8f';

const clamp01 = (k) => Math.max(0, Math.min(1, k));

/** Shrinks `size` (in steps of 2) until `str` fits in `maxW`. */
function fit(px, str, size, maxW, min = 10) {
  while (size > min && px.textW(str, size) > maxW) size -= 2;
  return size;
}

/** How many times `every` one of these pictures goes on for, so that whoever times it to a voice (service/pacing.mjs) can have it done as the line is. */
export const stepsOf = (p) => (p.type === 'tosses' ? 3 : p.type === 'ways' ? (leaves(p.ways[0].go) ? 3 : turnsOf(p)) : p.type === 'waves' ? (p.bars || p.taps ? 3 : p.level ? Math.min(LEVEL_MAX, p.waves.length) * 0.7 + 1 : p.loud ? 4 : addedAt(p.waves.length - 1, p.waves.length) + 1) : 3);

/** How many straight trips up and down a picture of ways has time for: a zigzag's trip is as long as two of them. */
const turnsOf = ({ ways }) => (ways.length === 2 ? 4 : ways[0].go === 'zigzag' ? 2 : 1);

/** How each way goes, for the checks and for whoever writes one. */
export const GOES = {
  bounce: 'up and down on the spot',
  zigzag: 'up and down while going along, so each trip is twice as far',
  away: 'off and away from what is standing still (on)',
  chase: 'off and away from what is going after it (on), just as fast'
};
/** Whether something goes off and away from what it is on, and not up and down. */
export const leaves = (go) => go === 'away' || go === 'chase';
/** How much further along than up a zigzag goes: enough that its track is twice as long as straight up and down (the square root of 3, by Pythagoras). */
const STEEP = Math.sqrt(3);

/** Where what goes `go` is once it has gone `far` along its track, from where it began, and how many times it has been up and down: `gap` is how high it goes. */
export function alongWay(go, far, gap) {
  const zigzag = go === 'zigzag', rise = zigzag ? far / 2 : far, k = (rise / gap) % 2;
  return { x: zigzag ? rise * STEEP : 0, y: (k < 1 ? k : 2 - k) * gap, trips: Math.floor(rise / gap / 2 + 1e-6) };
}

/**
 * One or two ways that something goes at the same speed, each leaving its track behind it, so that a longer way is seen to take
 * longer: up and down on the spot (`bounce`), or while going along too (`zigzag`), carried by whatever it is `on`. With `count`,
 * how many times each has been up and down; with `between`, a thing such as an atom in place of the mirrors it goes up and down between; with `beat`, a thing such as a heart that beats each time (`beats` times, if not once).
 * Or off and away from something (`away`), and from something that is going after it too (`chase`): both leave at the one speed. `every` is how many seconds one trip straight up and down takes.
 */
export function ways(t, px, p, drawn, drawingOf) {
  const { W, H } = px, top = p.heading ? 28 : 0, high = Math.floor((H - top) / p.ways.length), two = p.ways.length === 2;
  const start = p.start ?? 0.8, every = p.every ?? 1.7, turns = turnsOf(p);
  // nothing that goes along goes off the picture, so all of them stop there; one up and down on the spot, by itself, never stops
  const now = px.still ? turns : px.clamp((t - start) / every, 0, two || p.ways[0].go === 'zigzag' ? turns : Infinity), off = leaves(p.ways[0].go);
  const side = two || p.count || p.beat ? 92 : 0, beats = p.beats ?? 1, away = px.still ? 0.6 : Math.max(0, (t - start) / every) * 0.7, gap = two ? 23 : p.ways[0].go === 'zigzag' ? 52 : 60, sc = two ? 2 : 4, plate = two ? 22 : 44;
  px.rect(NIGHT, 0, 0, W, H);
  p.ways.forEach((way, n) => {
    const y0 = top + n * high, zigzag = way.go === 'zigzag', far = now * 2 * gap, along = zigzag ? turns * gap * STEEP : 0;
    const x0 = Math.round(side + (W - side - along) / 2), foot = Math.round(y0 + high / 2 + gap / 2 + (two ? 6 : 8));
    px.rect(n % 2 ? NIGHT : BAND, 0, y0, W, high);
    if (n) px.rect(EDGE, 0, y0, W, 1);
    // what is going along has the sky go by behind it
    if (zigzag || way.go === 'chase') for (let i = 0; i < 12; i++) { const span = W - side + 10, x = (((i * 83 - (off ? away * 220 : now * 78)) % span) + span) % span; px.rect(STREAK, side + x - 8, y0 + 6 + ((i * 29) % (high - 12)), 8, 1); }
    const here = alongWay(way.go, far, gap), bx = Math.round(x0 + here.x), by = Math.round(foot - 7 - here.y), carrier = way.on ? drawingOf(way.on, drawn) : null;
    if (off) {
      // a flash leaves it, and another once that has gone: how far off it is only depends on the clock, whoever it leaves
      const from = side + 68, cy = Math.round(y0 + high / 2), k = away % 1, to = Math.round(from + k * (W - from - 8)), of = carrier ? Math.max(carrier.rows.length, ...carrier.rows.map((row) => row.length)) : 0, s = Math.max(1, Math.floor(62 / of));
      if (carrier) px.sprite(carrier.rows, Math.round(side + 34 - (Math.max(...carrier.rows.map((row) => row.length)) * s) / 2), Math.round(cy - (carrier.rows.length * s) / 2) + (way.go === 'chase' && !px.still ? Math.floor(t * 12) % 2 : 0), s, false, carrier.colours ?? null);
      if (away) { for (let x = from; x < to; x += 5) px.rect(GOLD, x, cy - 1, 2, 2); px.circle(GOLD, to, cy, 5); px.circle(LIGHT, to, cy, 3); }
    } else {
      if (carrier) px.sprite(carrier.rows, Math.round(bx - (Math.max(...carrier.rows.map((r) => r.length)) * sc) / 2), Math.round(foot - 7 - gap / 2 - (carrier.rows.length * sc) / 2), sc, false, carrier.colours ?? null);
      // its track, a dot every few pixels: all of a long way, and of up and down on the spot the trip it is on
      for (let d = zigzag ? 0 : far - (far % (2 * gap)); d < far; d += 5) { const was = alongWay(way.go, d, gap); px.rect(GOLD, Math.round(x0 + was.x) - 1, Math.round(foot - 7 - was.y) - 1, 2, 2); }
      const end = p.between ? drawingOf(p.between, drawn) : null;
      if (end) { const of = Math.max(end.rows.length, ...end.rows.map((row) => row.length)), s = Math.max(1, Math.floor((two ? 16 : 30) / of)); for (const y of [foot + 2, foot - gap - 16]) px.sprite(end.rows, Math.round(bx - (Math.max(...end.rows.map((row) => row.length)) * s) / 2), Math.round(y - (end.rows.length * s) / 2), s, false, end.colours ?? null); } else for (const y of [foot, foot - gap - 18]) { px.rect(INK, bx - plate / 2 - 1, y - 1, plate + 2, 6); px.rect(PLATE, bx - plate / 2, y, plate, 4); px.rect(LIGHT, bx - plate / 2, y, plate, 1); }
      px.circle(GOLD, bx, by, 5); px.circle(LIGHT, bx, by, 3);
    }
    if (side) {
      px.rect(n % 2 ? NIGHT : BAND, 0, y0 + 1, side - 1, high - 1); px.rect(EDGE, side - 1, y0, 1, high);
      const lines = way.label ? px.wrap(way.label, side - 12, 14) : [], tall = lines.length * 15 + (p.beat && p.count && beats > 1 && !two ? 74 : p.count || p.beat ? 38 : 0), y = Math.round(y0 + (high - tall) / 2);
      lines.forEach((line, i) => px.text(line, side / 2, y + i * 15, 14, LIGHT, 'center', INK));
      // a heart by itself, or beside the count; or, where it beats more than once a trip, over it, with a count of its own
      const at = y + lines.length * 15 + 5, trip = 2 * gap * (zigzag ? 2 : 1), tell = (n, x, top) => { px.window(x - 17, top, 34, 28, GOLD); px.text(String(n), x, top + 2, 24, INK, 'center'); };
      const beater = p.beat ? drawingOf(p.beat, drawn) : null, apart = beater && p.count && beats > 1 && !two, [bx0, cx] = beater && p.count ? [side / 2 - 22, side / 2 + 21] : [side / 2, side / 2];
      if (beater) {
        const of = Math.max(beater.rows.length, ...beater.rows.map((row) => row.length)), s = Math.max(1, Math.floor(32 / of)), y1 = at + 14, beaten = Math.floor((far / trip) * beats + 1e-6);
        px.sprite(beater.rows, Math.round(bx0 - (of * s) / 2), Math.round(y1 - (beater.rows.length * s) / 2), s, false, beater.colours ?? null);
        const since = ((far - (beaten * trip) / beats) / (2 * gap)) * every;
        if (beaten && since < 0.35 && !px.still) for (const [dx, dy] of [[-20, -11], [16, -11], [-22, 6], [18, 6]]) px.rect(LIGHT, bx0 + dx, y1 + dy, 4, 2);
        if (apart) { tell(beaten, cx, at); px.circle(GOLD, bx0, y1 + 36, 6); px.circle(LIGHT, bx0, y1 + 36, 4); }
      }
      if (p.count) tell(here.trips, cx, apart ? at + 36 : at);
    } else if (way.label) px.sign(way.label, W / 2, y0 + 8, fit(px, way.label, 14, W - 30));
  });
  if (p.heading) px.sign(p.heading, W / 2, 6, fit(px, p.heading, 16, W - 30), GOLD);
}

/** The most waves a picture of them has, how many come one at a time before the rest pour in, and how long the rest take between them, in steps. */
export const WAVES_MAX = 40;
const LEVEL_MAX = 5;
const ONE_BY_ONE = 3, REST_TAKE = 3.5;
/** When wave `i` of `n` is added, in steps from the first. */
export const addedAt = (i, n) => (i < ONE_BY_ONE ? i : ONE_BY_ONE - 1 + ((i - ONE_BY_ONE + 1) * REST_TAKE) / Math.max(1, n - ONE_BY_ONE));

/** How high one wave is at `x`, a number along the bottom: `wave` times up and down across the whole of it, or where it is said to `stretch`, longer and longer as the numbers grow. Below nought it is upside down. */
const heightAt = (wave, x, { stretch = false, from = 0, to = 1 }) => (stretch ? -Math.cos(wave * Math.log(x)) : Math.sign(wave) * Math.sin((2 * Math.PI * Math.abs(wave) * (x - from)) / (to - from)));

/** The first waves of a picture added together at `x`, each counting as much as `share` says (one still coming in counts for less). */
export const addedUp = (p, x, share = () => 1) => p.waves.reduce((sum, wave, i) => { const k = share(i); return k ? sum + k * heightAt(wave, x, p) : sum; }, 0);

/** The numbers whose windows are lit: those where the waves, added together, stand at least half as high as they do anywhere. */
export function litBy(p, share) {
  const { from, to } = p, near = (n) => Math.max(...[-0.2, -0.1, 0, 0.1, 0.2].map((d) => addedUp(p, n + d, share))), numbers = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const high = numbers.map(near), most = Math.max(...high);
  return numbers.filter((_, i) => most > 0.01 && high[i] >= most / 2);
}

/** The first waves of a picture side by side, each as many times up and down as it is quicker than the first, and a dot that lands on the top of each: all on one line, drawn once a few have landed. */
function tops(t, px, p, start, every) {
  const { W, H } = px, n = Math.min(LEVEL_MAX, p.waves.length), top = p.heading ? 34 : 14, level = top + 34, foot = H - 14, tall = (foot - level) / 2, mid = level + tall, each = Math.floor((W - 16) / n), x0 = Math.round((W - each * n) / 2);
  const landed = (i) => (px.still ? 9 : t - start - i * every * 0.7), known = px.still ? 1 : clamp01((landed(Math.min(3, n - 1)) - 0.4) / 0.8);
  p.waves.slice(0, n).forEach((wave, i) => {
    const k = px.still ? 1 : clamp01((landed(i) + 0.45) / 0.35), turns = Math.abs(wave / p.waves[0]), inner = each - 10;
    px.rect(BAND, x0 + i * each + 2, level - 14, each - 4, foot - level + 24); px.rect(EDGE, x0 + i * each + 2, mid, each - 4, 1);
    if (k) for (let x = 0; x < inner; x++) {
      const h = Math.round(Math.sin((x / inner) * turns * 2 * Math.PI) * tall * k);
      px.rect(h > 0 ? '#2f7f78' : STREAK, x0 + i * each + 5 + x, h > 0 ? mid - h : mid + 1, 1, Math.abs(h)); px.rect(TEAL, x0 + i * each + 5 + x, mid - h, 1, 2);
    }
  });
  if (known) { px.rect('#3b3420', W / 2 - (W / 2) * known, level - 4, W * known, 8); for (let x = 0; x < W; x += 6) if (Math.abs(x - W / 2) < (W / 2) * known) px.rect(GOLD, x, level - 1, 3, 2); }
  for (let i = 0; i < n; i++) {
    const since = landed(i); if (since < 0) continue;
    const k = Math.min(1, since / 0.35), x = Math.round(x0 + i * each + 5 + (each - 10) / Math.abs(p.waves[i] / p.waves[0]) / 4), y = Math.round(level - (1 - k * k) * (level + 8));
    px.circle(INK, x, y, 6); px.circle(GOLD, x, y, 5); px.rect(LIGHT, x - 3, y - 3, 2, 2);
  }
  if (p.heading) px.sign(p.heading, W / 2, 6, fit(px, p.heading, 16, W - 30), GOLD);
}

/** A tap at each number of a row that is `lit`, heard one after the next along it: a mark goes along the row, and each tap it comes to rings out and leaves its shape behind, as a sound is drawn. */
function taps(t, px, p, start, every) {
  const { W, H } = px, foot = H - 34, wide = W - 20, each = wide / (p.to - p.from + 1), mid = Math.round((foot + (p.heading ? 30 : 6)) / 2), tall = foot - mid - 8, at = px.still ? wide : clamp01((t - start) / (every * 3)) * wide;
  const middle = (k) => 10 + (k - p.from + 0.5) * each;
  px.rect(BAND, 0, mid - tall - 4, W, tall * 2 + 8);
  for (let i = 0; i < wide; i++) {
    // each tap is loud at once and dies away, up and down as it goes
    const x = 10 + i, since = Math.min(...p.lit.map(middle).filter((m) => m <= x).map((m) => x - m), 99), h = i > at ? 0 : Math.round(tall * Math.exp(-since / 5));
    px.rect(h > 1 ? GOLD : EDGE, x, mid - h, 1, Math.max(1, h * 2));
  }
  for (let k = p.from; k <= p.to; k++) {
    const x = Math.round(10 + (k - p.from) * each) + 1, w = Math.floor(each) - 2, on = p.lit.includes(k) && middle(k) - 10 <= at, just = on && !px.still && at < wide && at - (middle(k) - 10) < 9;
    px.rect(INK, x, foot + 3 - (just ? 2 : 0), w, 27); px.rect(on ? GOLD : DARK, x + 1, foot + 4 - (just ? 2 : 0), w - 2, 25);
    px.text(String(k), x + w / 2, foot + 8 - (just ? 2 : 0), fit(px, String(k), 16, w - 2, 8), on ? INK : MUTED, 'center');
  }
  if (at < wide && at > 0) px.rect(LIGHT, Math.round(10 + at), mid - tall - 4, 2, tall * 2 + 8);
  if (p.heading) px.sign(p.heading, W / 2, 6, fit(px, p.heading, 16, W - 30), GOLD);
}

/** The bars of a stereo: one for each of the first few waves, the wave itself under it, jumping about as they do to music; or with `level` they settle, all at one height, and with `loud` one of those grows until it is over all the rest. */
const BARS_MAX = 8, SEGMENTS = 12;
function bars(t, px, p, start, every) {
  const { W, H } = px, n = Math.min(BARS_MAX, p.waves.length), top = p.heading ? 34 : 12, foot = H - 40, each = Math.floor((W - 16) / n), x0 = Math.round((W - each * n) / 2), step = Math.floor((foot - top) / SEGMENTS), even = 7;
  const ease = (from, take) => (px.still ? 1 : clamp01((t - start - from * every) / (take * every))), flat = p.loud ? 1 : p.level ? ease(1, 0.5) : 0, up = p.loud ? ease(1, 1.5) : 0, which = Math.round((n - 1) / 3), now = px.still ? 2.3 : t;
  for (let i = 0; i < n; i++) {
    const jump = 2 + 9 * Math.abs(Math.sin(now * (1.7 + i * 0.31) + i * 1.9) * Math.cos(now * 0.9 + i * 2.3)), settled = p.loud && i === which ? even + (SEGMENTS - even) * up : p.loud ? even - 3 * up : even;
    const high = Math.round(jump * (1 - flat) + settled * flat), x = x0 + i * each + 4, w = each - 8, over = p.loud && i === which && up > 0.1;
    px.rect(BAND, x - 1, top, w + 2, foot - top);
    for (let k = 0; k < SEGMENTS; k++) px.rect(k >= high ? DARK : over ? RED : flat === 1 ? GOLD : k > 8 ? RED : k > 5 ? GOLD : TEAL, x, foot - (k + 1) * step + 2, w, step - 2);
    // the wave the bar is for, each quicker than the last, joined up where it is steep
    for (let j = 0, was = null; j < w; j++) { const y = Math.round(foot + 19 - Math.sin((j / w) * (1 + i * 0.6) * 2 * Math.PI) * 8), from = was === null ? y : Math.min(was, y); px.rect(LIGHT, x + j, from, 1, Math.max(2, Math.abs(y - (was ?? y)))); was = y; }
  }
  if (flat === 1 && !p.loud) for (let x = 0; x < W; x += 6) px.rect(LIGHT, x, foot - even * step - 1, 3, 2);
  if (p.heading) px.sign(p.heading, W / 2, 6, fit(px, p.heading, 16, W - 30), GOLD);
}

/**
 * Waves added to one another, one on top of the last: the newest by itself above, and under it all of them together, in which a
 * pattern stands up that is in none of them alone (or, where one is another upside down, nothing is left). With `from` and `to`,
 * a row of numbered windows under them, each lit while the waves together stand high over it (or the ones named in `lit`, all along: what the waves are set against, and one wave by itself is then drawn over them from left to right). With `loud`, all of them are there
 * already, a dot on the top of each in a row above, and one grows taller than the row until it drowns out the rest. `level` is only
 * their tops: the first few side by side, and a dot landing on each, all of them on one straight line. `bars` shows how tall each is as a stereo does. `taps`, with no waves at all, is a tap at each number that is `lit`.
 */
export function waves(t, px, p) {
  if (p.taps) { px.rect(NIGHT, 0, 0, px.W, px.H); taps(t, px, p, p.start ?? 0.6, p.every ?? 1.4); return; }
  const { W, H } = px, { every = 0.8, start = 0.6 } = p, n = p.waves.length, alone = n === 1, numbered = p.from !== undefined;
  // the first is there from the start, unless it is the only one
  const louder = p.loud ? 1 + (2 * n - 1) * (px.still ? 1 : clamp01((t - start - every) / (every * 2)) ** 2) : 1;
  // one wave set against numbers is drawn along them, not grown up out of the floor
  const along = alone && p.lit && !px.still ? clamp01((t - start) / every) : 1;
  const share = (i) => (alone && p.lit ? 1 : p.loud ? (i === 0 ? louder : 1) : px.still || (i === 0 && !alone) ? 1 : clamp01((t - start - addedAt(i, n) * every) / Math.min(0.5, every * 0.8)));
  const here = p.waves.filter((_, i) => share(i) > 0).length, top = p.heading ? 30 : 6, foot = numbered ? H - 34 : H - 8;
  const span = numbered ? p : { ...p, from: 0, to: 1 }, edge = numbered ? 0.5 : 0, left = 10, wide = W - 20;
  const xAt = (i) => span.from - edge + (i / wide) * (span.to - span.from + 2 * edge), all = { ...p, from: span.from, to: span.to };
  px.rect(NIGHT, 0, 0, W, H);
  if (p.bars) { bars(t, px, p, start, every); return; }
  if (p.level) { tops(t, px, p, start, every); return; }
  // one wave as a line two dots thick, joined up where it is steep
  const line = (f, y0, high, colour, until = wide) => { let was = null; for (let i = 0; i < until; i++) { const y = Math.round(y0 - f(xAt(i)) * high), d = was === null ? 0 : y - was; px.rect(colour, left + i, d > 0 ? was + 1 : y, 1, Math.max(2, Math.abs(d) + 1)); was = y; } };
  const split = alone ? top : top + Math.round((foot - top) * 0.34);
  const said = `${here} wave${here === 1 ? '' : 's'}`, w = px.textW(`${n} waves`, 16) + 12;
  if (!alone) {
    px.rect(BAND, 0, top, W, split - top - 4);
    if (p.loud) {
      // each is as high as it is loud: all of them level, but for one, a third of the way along
      const level = split - 20, risen = Math.round(((louder - 1) / (2 * n - 1)) ** 0.5 * (level - top - 7)), apart = (W - 30) / Math.max(1, n - 1), which = Math.round((n - 1) / 3), dot = (x, y, c) => { px.circle(INK, x, y, 5); px.circle(c, x, y, 4); px.rect(LIGHT, x - 2, y - 2, 2, 2); };
      px.rect('#3b3420', 0, level - 4, W, 8); for (let x = 0; x < W; x += 6) px.rect(GOLD, x, level - 1, 3, 2);
      for (let i = 0; i < n; i++) if (i !== which) { const x = Math.round(15 + i * apart); px.rect('#2f7f78', x - 1, level, 3, split - 4 - level); dot(x, level, GOLD); }
      const x = Math.round(15 + which * apart); px.rect(risen > 3 ? RED : '#2f7f78', x - 1, level - risen, 3, split - 4 - level + risen);
      dot(x, level - risen, risen > 3 ? RED : GOLD);
    } else {
      if (here) line((x) => heightAt(p.waves[here - 1], x, all), (top + split - 4) / 2, (split - top - 4) / 2 - 5, TEAL, wide - w - 2);
      px.window(W - w - 6, top + 3, w, 20, GOLD); px.text(said, W - w / 2 - 6, top + 4, 16, INK, 'center');
    }
  }
  const highest = Math.max(0.6, ...Array.from({ length: wide }, (_, i) => Math.abs(addedUp(all, xAt(i), share)))), floor = Math.round(split + (foot - split) * 0.62), tall = floor - split - 5;
  px.rect(EDGE, 0, floor, W, 1);
  if (here) for (let i = 0; i < wide * along; i++) {
    // under the middle there is less room, so what is below it is drawn less deep
    const sum = addedUp(all, xAt(i), share) / highest, h = Math.round(sum * (sum > 0 ? tall : foot - floor - 2));
    if (h > 0) { px.rect('#6b5320', left + i, floor - h, 1, h); px.rect(GOLD, left + i, floor - h, 1, 3); } else px.rect(STREAK, left + i, floor + 1, 1, -h);
  }
  if (numbered) {
    const each = wide / (p.to - p.from + 1), lit = p.lit ?? (here ? litBy(all, share) : []);
    for (let k = p.from; k <= p.to; k++) {
      const x = Math.round(left + (k - p.from) * each) + 1, w = Math.floor(each) - 2, on = lit.includes(k);
      px.rect(INK, x, foot + 3, w, 27); px.rect(on ? GOLD : DARK, x + 1, foot + 4, w - 2, 25);
      px.text(String(k), x + w / 2, foot + 8, fit(px, String(k), 16, w - 2, 8), on ? INK : MUTED, 'center');
    }
  }
  if (p.heading) px.sign(p.heading, W / 2, 6, fit(px, p.heading, 16, W - 30), GOLD);
}

/** The most tosses a line can hold, and the most that are drawn as tiles, each with room for its number. */
export const TOSSES_MAX = 600, TILES_MAX = 24;
/** How many tiles stand in a row. */
const TILES = 12;
/** How far ahead a fair coin's heads or tails can get in `n` tosses, nineteen times out of twenty: twice the square root of them. */
export const roomAfter = (n) => 2 * Math.sqrt(n);

/**
 * Draws one thing or the other, over and over: heads or tails, up or down. A few of them are tiles, blue ones standing up and red ones
 * hanging down, each with its number (`from`); with `steps`, each stands where the last one left off, so they are the start of the line
 * that many of them make. Many are a line that goes a step up or a step down for each, so it shows how far one gets
 * ahead of the other; two lines share a scale, so they can be told from one another by nothing but how they wander. With `room`, the
 * part a fair coin's line nearly always keeps to is shaded behind them, widening as it goes, so a line that is not chance breaks out.
 * A line starts at the middle, or, with `below`, that many steps under it: a line seen part of the way along, on its way back up.
 */
export function tosses(t, px, p) {
  const { W, H } = px, { every = 1.4, start = 0.6 } = p, n = Math.max(...p.tosses.map((s) => s.length)), top = p.heading ? 28 : 6;
  const shown = px.still ? n : Math.floor(clamp01((t - start) / (every * 3)) * n + 1e-6);
  px.rect(NIGHT, 0, 0, W, H);
  if (p.from !== undefined) {
    const side = p.steps ? n : Math.min(TILES, n), each = Math.min(46, Math.floor((W - 16) / side)), rows = Math.ceil(n / side), tall = (H - top - 6) / rows;
    const walk = [0]; for (const way of p.tosses[0]) walk.push(walk.at(-1) + (way === 'u' ? 1 : -1));
    // with steps, each tile stands at the height it has come to, so one that goes up is above the one before it, whichever way that went
    const h = Math.min(30, Math.round(each * 1.1)), high = Math.max(...walk), range = high - Math.min(...walk), step = Math.min(30, Math.floor((H - top - 8 - h) / range)), begun = Math.round(top + (H - top - step * range) / 2) + step * high;
    // the middle first, so it goes behind the tiles and never through a number
    if (p.steps) for (let x = 8; x < W - 8; x += 6) px.rect(MUTED, x, begun, 3, 1);
    else for (let r = 0; r < rows; r++) px.rect(EDGE, 8, Math.round(top + tall * (r + 0.5)), W - 16, 1);
    [...p.tosses[0]].slice(0, shown).forEach((way, i) => {
      const x = Math.round(W / 2 - (side * each) / 2 + (i % side) * each), mid = Math.round(top + tall * (Math.floor(i / side) + 0.5)), up = way === 'u', y = p.steps ? begun - step * walk[i + 1] - Math.round(h / 2) : up ? mid - h : mid + 2;
      const str = String(p.from + i);
      px.rect(INK, x + 1, y, each - 2, h); px.rect(up ? BLUE : RED, x + 2, y + 1, each - 4, h - 2); px.rect(up ? '#9fd0f5' : '#e87a72', x + 2, y + 1, each - 4, 2);
      const size = fit(px, str, 16, each - 5, 8); px.text(str, x + each / 2, y + Math.round((h - size) / 2), size, up ? INK : LIGHT, 'center');
    });
  } else {
    const begun = -(p.below ?? 0), walks = p.tosses.map((s) => { let at = begun; return [...s].map((way) => (at += way === 'u' ? 1 : -1)); }), far = Math.max(4, p.room ? roomAfter(n) : 0, ...walks.flat().map(Math.abs)), each = (H - top) / walks.length;
    walks.forEach((walk, k) => {
      const y0 = Math.round(top + each * k), named = p.labels?.[k], room = named ? 18 : 6, mid = Math.round(y0 + room + (each - room - 6) / 2), scale = (each - room - 10) / 2 / far, y = (v) => Math.round(mid - v * scale);
      px.rect(BAND, 0, y0 + 2, W, Math.round(each) - 4);
      if (p.room) for (let x = 0; x < W - 20; x++) { const up = y(roomAfter(((x + 1) / (W - 20)) * n)); px.rect(ROOM, 10 + x, up, 1, 2 * (mid - up) + 1); }
      for (let x = 10; x < W - 10; x += 6) px.rect(p.room ? MUTED : EDGE, x, mid, 3, 1);
      // each step joins on to the one before it, so the line has no gaps however steep it is, and is the colour of the way it goes, as a tile is
      let last = y(begun), tint = p.tosses[k][0] === 'u' ? BLUE : RED;
      for (let x = 0; x < W - 20; x++) {
        const i = Math.floor((x / (W - 20)) * n);
        if (i >= Math.min(shown, walk.length)) break;
        const now = y(walk[i]), from = Math.min(now, last), to = Math.max(now, last);
        if (now !== last) tint = now < last ? BLUE : RED;
        for (let v = from; v <= to; v++) px.rect(tint, 9 + x, v - 1, 3, 3);
        last = now;
        if (!px.still && shown < n && Math.floor(((x + 1) / (W - 20)) * n) >= shown) px.circle(LIGHT, 10 + x, now, 3);
      }
      if (named) px.text(named, 10, y0 + 5, fit(px, named, 16, W - 24), LIGHT);
    });
  }
  if (p.heading) px.sign(p.heading, W / 2, 5, fit(px, p.heading, 16, W - 30), GOLD);
}

/** What is wrong with a picture of tosses, beyond its fields. */
export function tossesShape(p) {
  if (p.from !== undefined && (p.tosses.length > 1 || p.tosses[0].length > TILES_MAX)) return [`picture.from numbers the tosses one by one, so it needs a single run of ${TILES_MAX} at most`];
  if (p.steps && p.from === undefined) return ['picture.steps is for numbered tiles, so it needs picture.from; a line goes up and down in steps already'];
  if (p.from !== undefined && p.room) return ['picture.room is shaded behind a line, so it cannot go with picture.from, which draws tiles'];
  if (p.below && (p.from !== undefined || p.room)) return ['picture.below is where a line starts, so it cannot go with picture.from, which draws tiles, or picture.room, which is measured from the middle'];
  if (p.labels && p.labels.length !== p.tosses.length) return ['picture.labels needs a name for each run in picture.tosses'];
  return [];
}

/** The pipe of a squeeze: how far from the middle its walls are at `x`, wide at both ends and tight in the middle, in picture pixels. */
export const wallAt = (x) => { const k = clamp01((Math.abs(x - 160) - 44) / 34); return 9 + 19 * k * k * (3 - 2 * k); };
/** Where along the pipe each step of the way is: as much goes through the tight part as through the wide, so it goes faster there, in single file. */
const ALONG = [-20];
while (ALONG.at(-1) < 340) ALONG.push(ALONG.at(-1) + 14 / wallAt(ALONG.at(-1)));

/**
 * A crowd of balls pushed through a tight place: three abreast where there is room, and one at a time, bumping along the walls, where there
 * is not. With `hot`, the walls there heat up as they are bumped, until they glow; with `back`, they are pushed, then pulled back, over
 * and over, with an arrow lit for each: they get nowhere, and bump the walls all the same.
 */
export function squeeze(t, px, p) {
  const { W, H } = px, { every = 1.6, start = 0.6 } = p, cy = p.label ? 82 : 92, now = px.still ? every * 3 : t, warm = p.hot ? (px.still ? 1 : clamp01((t - start) / (every * 2))) : 0;
  const heat = HOT[Math.min(HOT.length - 1, Math.floor(warm * HOT.length))], tight = (x) => Math.abs(x - 160) < 58;
  const swing = Math.sin(now * 3.6), gone = p.back ? 11 * swing : now * 34, step = 8.4;
  px.rect(NIGHT, 0, 0, W, H);
  if (warm > 0.3) for (const [r, colour] of [[70, '#1d1a26'], [58, '#33222a'], [46, '#553026']]) if (warm > (90 - r) / 45 - 0.2) for (let y = -Math.round(r * 0.62); y <= r * 0.62; y++) { const half = Math.round(r * 1.35 * Math.sqrt(1 - (y / (r * 0.62)) ** 2)); px.rect(colour, 160 - half, cy + y, half * 2, 1); }
  // the inside of the pipe, and its walls, made of bits that shake more the hotter they are
  for (let x = 0; x < W; x++) { const h = Math.round(wallAt(x)); px.rect(BAND, x, cy - h, 1, h * 2); }
  for (let i = 0; i < W / 8; i++) for (const side of [-1, 1]) {
    const x = i * 8, hot = p.hot && tight(x + 4), shake = hot && !px.still ? Math.round((px.rand(i * 3 + side + Math.floor(t * 14) * 17) - 0.5) * 4 * warm) : 0;
    const y = Math.round(cy + side * (wallAt(x + 4) + 5)) + shake;
    px.rect(INK, x, y - 4, 8, 9); px.rect(hot ? heat : PLATE, x + 1, y - 3, 6, 7); px.rect(LIGHT, x + 1, y - 3, 2, 2);
  }
  // each ball, in turn from one of three lanes
  const n = Math.ceil(ALONG.length / step), into = Math.floor(gone / step), part = gone - into * step;
  for (let k = -3; k <= n; k++) {
    const u = k * step + part, x = ALONG[Math.max(0, Math.min(ALONG.length - 1, Math.round(u)))], which = k - into, lane = ((which % 3) + 3) % 3 - 1, room = Math.max(0, wallAt(x) - 9);
    const bump = tight(x) ? Math.round(Math.sin(x * 0.55 + which) * 2.4) : 0, y = Math.round(cy + (lane * room * 17) / 19 + bump);
    if (x < -8 || x > W + 8) continue;
    px.circle(INK, x, y, 6); px.circle(which === Math.round(n / 2) ? GOLD : TEAL, x, y, 5); px.rect(LIGHT, Math.round(x) - 3, y - 3, 2, 2);
    // a spark where it bumps
    if (p.hot && tight(x) && Math.abs(bump) === 2 && !px.still && px.rand(which + Math.floor(t * 9)) > 0.55) px.rect(LIGHT, Math.round(x) + 2, cy + Math.sign(bump) * 9, 2, 2);
  }
  if (p.back) for (const way of [-1, 1]) {
    // which way they are being moved just now
    const on = !px.still && Math.cos(now * 3.6) * way > 0, x = 160 + way * 34, c = on || px.still ? GOLD : EDGE;
    px.rect(c, Math.min(x, x + way * 22), 21, 23, 6); for (let i = 0; i < 9; i++) px.rect(c, x + way * (22 + i), 24 - (8 - i), 1, 1 + (8 - i) * 2);
  }
  if (p.label) px.sign(p.label, W / 2, H - 42, fit(px, p.label, 16, W - 30));
  if (p.heading) px.sign(p.heading, W / 2, 6, fit(px, p.heading, 16, W - 30), GOLD);
}
