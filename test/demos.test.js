import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatGuide } from '../service/mcp.mjs';
import { createBank, fill } from '../service/bank.mjs';
import { pacePicture, unpacedPicture } from '../service/pacing.mjs';
import { reelSchema } from '../src/format.js';
import { createKit } from '../src/kit.js';
import { pictureProblems } from '../src/pictures.js';
import { addedAt, addedUp, alongWay, GOES, litBy, roomAfter, squeeze, stepsOf, wallAt, WAVES_MAX } from '../src/demos.js';
import { fakeContext } from './fake-canvas.js';

const TEAL = '#55d6be', RED = '#d63a3a', GOLD = '#ffcc4d', LIGHT = '#fdf6e3', BRIGHT = '#b8f2e4';
/** Everything painted by a picture at time t: { rects, texts }. */
const painted = (picture, t, still = false) => { const g = fakeContext(); Object.assign(createKit(g, {}), { still }).picture(picture, t); return g; };
/** The middles of the balls of colour `c`: each is drawn in rows, the widest nine across (a dot) or thirteen (a marble). */
const balls = (g, c, across) => g.rects.filter((r) => r.c === c && r.w === across).map((r) => ({ x: r.x + (across - 1) / 2, y: r.y })).filter((b, i, all) => all.findIndex((o) => o.x === b.x && Math.abs(o.y - b.y) <= 3) === i);

describe('two ways gone at one speed', () => {
  const both = { type: 'ways', ways: [{ go: 'bounce', label: 'At home' }, { go: 'zigzag', label: 'On the train', on: 'train' }], count: true };

  it('goes as far along each in the same time, so the slanting one is up and down half as often', () => {
    const gap = 24, length = (go, far) => { let sum = 0, was = alongWay(go, 0, gap); for (let d = 1; d <= far; d++) { const is = alongWay(go, d, gap); sum += Math.hypot(is.x - was.x, is.y - was.y); was = is; } return sum; };
    for (const go of Object.keys(GOES)) assert.ok(Math.abs(length(go, 192) - 192) < 1, `${go}: ${length(go, 192)} along its own track`);
    assert.deepEqual(['bounce', 'zigzag'].map((go) => alongWay(go, 192, gap).trips), [4, 2]);
  });

  it('counts both as they go, and stops with four and two', () => {
    const counts = (t, still) => painted(both, t, still).texts.filter((x) => /^\d+$/.test(x.str)).map((x) => +x.str);
    assert.deepEqual([counts(0), counts(60), counts(0, true)], [[0, 0], [4, 2], [4, 2]]);
  });

  it('keeps all of what goes along inside the picture, with the carrier or without', () => {
    for (const ways of [both.ways, [both.ways[1]], [{ go: 'zigzag' }]]) for (const t of [0, 2, 5, 60]) {
      const ball = painted({ type: 'ways', ways }, t).rects.filter((r) => r.c === LIGHT && r.w === 7);
      assert.ok(ball.length && ball.every((r) => r.x > 0 && r.x + r.w < 320), `${ways.length} at ${t}`);
    }
  });

  it('never stops up and down on the spot by itself: it is a clock', () => {
    const seen = (t) => JSON.stringify(painted({ type: 'ways', ways: [{ go: 'bounce' }], count: true }, t).rects.filter((r) => r.c === GOLD && r.w === 11));
    assert.notEqual(seen(40), seen(40.5));
  });

  it('beats a heart once each time it is up and down, in each of them by its own count', () => {
    const picture = { type: 'ways', ways: [{ go: 'bounce', label: 'At home' }, { go: 'zigzag', label: 'Away' }], count: true, beat: 'heart' }, side = 92;
    const beats = (t) => painted(picture, t).rects.filter((r) => r.c === LIGHT && r.w === 4 && r.h === 2 && r.x < side).map((r) => (r.y < 90 ? 'home' : 'away'));
    const began = { home: 0, away: 0 }, was = { home: false, away: false };
    for (let t = 0; t < 30; t += 0.05) { const now = new Set(beats(t)); for (const who of ['home', 'away']) { if (now.has(who) && !was[who]) began[who]++; was[who] = now.has(who); } }
    assert.deepEqual(began, { home: 4, away: 2 });
    assert.match(pictureProblems({ ...picture, beat: 'a thing nobody has drawn' })[0], /picture\.beat: "a thing nobody has drawn" is not something that can be drawn/);
  });

  it('counts a heart that will not keep time beside the clock it runs ahead of', () => {
    const picture = { type: 'ways', ways: [{ go: 'bounce', label: 'Hurrying' }], count: true, beat: 'heart', beats: 2 };
    for (const t of [3, 9.3, 20]) { const [heart, clock] = painted(picture, t).texts.filter((x) => /^\d+$/.test(x.str)).map((x) => +x.str); assert.ok(heart === clock * 2 || heart === clock * 2 + 1, `${heart} to ${clock} at ${t}`); assert.ok(clock > 0); }
    for (const wrong of [{ beat: undefined }, { beats: 0 }, { beats: 9 }]) assert.match(pictureProblems(JSON.parse(JSON.stringify({ ...picture, ...wrong })))[0], /picture\.beats is how many times/);
  });

  it('has light leave what chases it as fast as it leaves what stands still', () => {
    const picture = { type: 'ways', ways: [{ go: 'away', label: 'Standing still', on: 'woman' }, { go: 'chase', label: 'Chasing it', on: 'rocket' }] };
    const flash = (t) => painted(picture, t).rects.filter((r) => r.c === LIGHT && r.w === 7 && r.x > 150).map((r) => ({ x: r.x, low: r.y > 90 }));
    let gone = 0;
    for (let t = 1.4; t < 9; t += 0.2) {
      const lights = flash(t), up = lights.find((f) => !f.low), down = lights.find((f) => f.low);
      assert.equal(up?.x, down?.x, `${t}`);
      if (up) gone++;
    }
    assert.ok(gone > 20);
    assert.match(pictureProblems({ ...picture, count: true })[0], /away and chase go together/);
    assert.match(pictureProblems({ type: 'ways', ways: [{ go: 'away' }, { go: 'zigzag' }] })[0], /away and chase go together/);
  });

  it('dresses whoever it carries, and keeps to the drawing of anything of the reel\'s own', () => {
    const colours = (on, drawn) => { const g = fakeContext(); Object.assign(createKit(g, drawn ?? {}), { still: true }).picture({ type: 'ways', ways: [{ go: 'away', on }] }, 0); return new Set(g.rects.map((r) => r.c)); };
    assert.ok(colours('woman').size > colours('rocket').size - 6 && colours('woman').size >= 9, `${[...colours('woman')]}`);
  });

  it('says what is wrong with one', () => {
    for (const ways of [[], [{}], [{ go: 'sideways' }], [{ go: 'bounce', speed: 2 }], [both.ways[0], both.ways[1], both.ways[0]], 'bounce']) assert.match(pictureProblems({ type: 'ways', ways })[0], /^picture\.ways must be one or two \{ go, label, on \}/, JSON.stringify(ways));
    assert.match(pictureProblems({ type: 'ways', ways: [{ go: 'zigzag', on: 'time machine' }] })[0], /^picture\.ways\[0\]\.on: "time machine" is not something that can be drawn/);
  });
});

describe('waves added to one another', () => {
  // the first thirty of the waves Bernhard Riemann found behind the prime numbers: the heights of the first thirty zeros of his zeta function
  const RIEMANN = [14.134725, 21.02204, 25.010858, 30.424876, 32.935062, 37.586178, 40.918719, 43.327073, 48.005151, 49.773832, 52.970321, 56.446248, 59.347044, 60.831779, 65.112544,
    67.079811, 69.546402, 72.067158, 75.704691, 77.14484, 79.337375, 82.910381, 84.735493, 87.425275, 88.809111, 92.491899, 94.651344, 95.870634, 98.831194, 101.317851];
  const primes = { type: 'waves', waves: RIEMANN, stretch: true, from: 2, to: 13 };
  const windows = (picture, t, still) => { const g = painted(picture, t, still), lit = g.rects.filter((r) => r.c === GOLD && r.h === 25).map((r) => r.x); return g.texts.filter((x) => /^\d+$/.test(x.str)).filter((x) => lit.some((at) => x.x > at && x.x < at + 26)).map((x) => +x.str); };

  it('adds them up as they are: two the same make one twice as high, and one upside down leaves nothing', () => {
    for (const x of [0.05, 0.3, 0.77]) {
      assert.ok(Math.abs(addedUp({ waves: [5, 5] }, x) - 2 * addedUp({ waves: [5] }, x)) < 1e-9);
      assert.ok(Math.abs(addedUp({ waves: [5, -5] }, x)) < 1e-9);
    }
  });

  it('taps at each number it is told to, one after the next along the row', () => {
    const picture = { type: 'waves', taps: true, from: 5, to: 20, lit: [5, 7, 11, 13, 17, 19] };
    const lit = (t, still) => painted(picture, t, still).texts.filter((x) => x.c === '#1a1a1a').map((x) => +x.str);
    assert.deepEqual(pictureProblems(picture), []);
    assert.deepEqual(lit(0), []); assert.deepEqual(lit(30), picture.lit); assert.deepEqual(lit(0, true), picture.lit);
    assert.ok(lit(2).length > 0 && lit(2).length < 6 && lit(2).every((n, i) => n === picture.lit[i]), String(lit(2)));
    // loud where the tap is, and died away before the next gap is over
    const tall = (k) => Math.max(0, ...painted(picture, 30).rects.filter((r) => r.c === GOLD && r.w === 1 && Math.abs(r.x - (10 + (k - 4.5) * 18.75)) < 2).map((r) => r.h));
    assert.ok(tall(7) > 80 && tall(16) < 8 && tall(10) < 8, `${tall(7)} ${tall(10)} ${tall(16)}`);
    assert.match(pictureProblems({ type: 'waves', taps: true, from: 5, to: 20 })[0], /needs "from", "to" and "lit"/);
    assert.match(pictureProblems({ ...picture, waves: [3] })[0], /no "waves"/);
    assert.match(pictureProblems({ type: 'waves' })[0], /picture.waves is needed/);
    for (const t of [0, 1, 2.5, 9]) assert.ok(painted(picture, t).rects.every((r) => r.x >= 0 && r.x + r.w <= 320 && r.y >= 0 && r.y + r.h <= 180));
  });

  it('shows how strong each wave is as a stereo does: jumping to music, or all at one height, or one of them over the rest', () => {
    const picture = { type: 'waves', waves: RIEMANN.slice(0, 8), bars: true }, tall = (p, t, still) => {
      const by = {}; for (const r of painted(p, t, still).rects) if ([GOLD, RED, '#55d6be'].includes(r.c) && r.w > 20) by[r.x] = (by[r.x] ?? 0) + 1; return Object.values(by);
    };
    assert.deepEqual(pictureProblems({ ...picture, level: true, heading: 'THE PRIMES' }), []);
    assert.ok(new Set(tall(picture, 3)).size > 3 && String(tall(picture, 3)) !== String(tall(picture, 3.6)), 'they jump, each by itself');
    for (const [t, still] of [[30], [0, true]]) { assert.equal(new Set(tall({ ...picture, level: true }, t, still)).size, 1); assert.equal(tall({ ...picture, level: true }, t, still).length, 8); }
    const loud = tall({ ...picture, loud: true }, 30), most = Math.max(...loud);
    assert.ok(loud.filter((n) => n === most).length === 1 && loud.filter((n) => n < most / 2).length === 7, String(loud));
    for (const p of [picture, { ...picture, loud: true, heading: 'MUSIC' }]) for (const t of [0, 1, 5]) assert.ok(painted(p, t).rects.every((r) => r.x >= 0 && r.x + r.w <= 320 && r.y >= 0 && r.y + r.h <= 180));
  });

  it('keeps the windows it is told to lit, whatever the waves do, to set a wave against them', () => {
    const one = { type: 'waves', waves: RIEMANN.slice(0, 1), stretch: true, from: 5, to: 20, lit: [5, 7, 11, 13, 17, 19] };
    const gold = (p, t) => painted(p, t).texts.filter((x) => /^\d+$/.test(x.str) && x.c === '#1a1a1a').map((x) => +x.str);
    for (const t of [0, 2, 9]) assert.deepEqual(gold(one, t), one.lit, `at ${t}`);
    // and it is drawn along them from left to right
    const far = (t, still) => Math.max(0, ...painted(one, t, still).rects.filter((r) => r.c === GOLD && r.h === 3).map((r) => r.x));
    assert.ok(far(0) === 0 && far(0.9) > 60 && far(0.9) < 200 && far(9) > 270 && far(0, true) > 270, `${far(0)} ${far(0.9)} ${far(9)}`);
    assert.notDeepEqual(gold({ ...one, lit: undefined }, 9), one.lit, 'one wave does not find them by itself');
    // thick, thin, thick: it is high in the middle of each bunch of them, and low in the middle of each gap
    for (const n of [7, 12, 18]) assert.ok(addedUp(one, n) > 0, `${n}`);
    for (const n of [9, 15]) assert.ok(addedUp(one, n) < 0, `${n}`);
    assert.deepEqual(pictureProblems(one), []);
    assert.match(pictureProblems({ ...one, lit: [4] })[0], /between picture.from and picture.to/);
    assert.match(pictureProblems({ type: 'waves', waves: [4], lit: [4] })[0], /needs "from" and "to"/);
  });

  it('finds the primes, and nothing else, in the thirty waves that are behind them', () => {
    assert.deepEqual(litBy({ ...primes, from: 5, to: 20 }), [5, 7, 11, 13, 17, 19]);
    assert.deepEqual(litBy(primes), [2, 3, 5, 7, 11, 13]);
    assert.deepEqual(litBy({ ...primes, to: 19 }), [2, 3, 5, 7, 11, 13, 17, 19]);
    assert.deepEqual(litBy({ ...primes, waves: RIEMANN.slice(0, 1) }), [2, 3, 5, 7, 8, 11, 12], 'one by itself lights wrong ones too');
  });

  it('lights the windows as the waves come in, and has them all in when held still', () => {
    assert.deepEqual(windows(primes, 0), [2, 3, 5, 7, 8, 11, 12], 'the first is there from the start');
    assert.deepEqual(windows(primes, 30), [2, 3, 5, 7, 11, 13]);
    assert.deepEqual(windows(primes, 0, true), [2, 3, 5, 7, 11, 13]);
    assert.ok(painted(primes, 30).texts.some((x) => x.str === '30 waves'));
  });

  it('brings the first few in one at a time and the rest faster, however many there are', () => {
    for (const n of [2, 3, 5, WAVES_MAX]) {
      const times = Array.from({ length: n }, (_, i) => addedAt(i, n));
      assert.ok(times.every((t, i) => i === 0 || t > times[i - 1]) && times.at(-1) <= 6, `${n}: ${times.at(-1)}`);
    }
  });

  it('draws them inside the picture, whatever they are', () => {
    for (const p of [primes, { type: 'waves', waves: [14, 16], heading: 'TWO NOTES' }, { type: 'waves', waves: [7, -7] }, { type: 'waves', waves: [3] }]) for (const t of [0, 0.7, 2, 9]) {
      assert.ok(painted(p, t).rects.every((r) => r.x >= 0 && r.x + r.w <= 320 && r.y >= 0 && r.y + r.h <= 180), `${p.waves.length} at ${t}`);
    }
  });

  it('stands the first few side by side and lands a dot on the top of each, all on one line', () => {
    const level = { type: 'waves', waves: RIEMANN, level: true }, dots = (t, still) => balls(painted(level, t, still), GOLD, 11);
    assert.equal(dots(0).length, 0);
    for (const landed of [dots(30), dots(0, true)]) { assert.equal(landed.length, 5); assert.equal(new Set(landed.map((d) => d.y)).size, 1); }
    // each is on the crest of its own wave: there is wave just under it, and none over it
    const { rects } = painted(level, 30);
    for (const d of dots(30)) assert.ok(rects.some((q) => q.c === '#2f7f78' && Math.abs(q.x - d.x) <= 1 && q.y - d.y <= 3 && q.h > 30), `${d.x}`);
  });

  it('keeps a dot for each over them all, level until one of them grows', () => {
    const at = (t) => balls(painted({ ...primes, loud: true }, t), GOLD, 9), red = (t) => balls(painted({ ...primes, loud: true }, t), RED, 9);
    assert.equal(at(0).length, RIEMANN.length);
    assert.equal(new Set(at(0).map((d) => d.y)).size, 1);
    assert.equal(at(30).length, RIEMANN.length - 1);
    assert.ok(red(0).length === 0 && red(30).length === 1 && red(30)[0].y < at(30)[0].y - 15);
  });

  it('lets one get so loud that the pattern is lost, and no other', () => {
    const loud = { ...primes, loud: true };
    assert.deepEqual(windows(loud, 0), [2, 3, 5, 7, 11, 13], 'they are all there to begin with');
    assert.notDeepEqual(windows(loud, 30), [2, 3, 5, 7, 11, 13]);
    assert.deepEqual(windows(loud, 0, true), windows(loud, 30), 'held still, it is already too loud');
  });

  it('says what is wrong with them', () => {
    assert.match(pictureProblems({ type: 'waves', waves: [] })[0], /1 to 40 numbers/);
    assert.match(pictureProblems({ type: 'waves', waves: [0] })[0], /1 to 40 numbers/);
    assert.match(pictureProblems({ type: 'waves', waves: [4], from: 2 })[0], /go together/);
    assert.match(pictureProblems({ type: 'waves', waves: [4], stretch: true })[0], /needs "from" and "to"/);
    assert.match(pictureProblems({ type: 'waves', waves: [4], from: 9, to: 2 })[0], /the smaller first/);
    assert.match(pictureProblems({ type: 'waves', waves: [4], stretch: true, from: 0, to: 9 })[0], /from 1 or more/);
  });
});

describe('one thing or the other, tossed over and over', () => {
  const pieces = (n) => { let c = 0; for (let d = 2; n > 1; d++) while (n % d === 0) { n /= d; c++; } return c; };
  const numbers = Array.from({ length: 24 }, (_, i) => (pieces(i + 2) % 2 ? 'd' : 'u')).join('');
  const BLUE = '#5aa9e6';

  it('lands a few as tiles, one after the next, up for one and down for the other, each with its number', () => {
    const picture = { type: 'tosses', tosses: [numbers], from: 2, heading: 'ODD OR EVEN' };
    const said = (t, still) => painted(picture, t, still).texts.map((x) => +x.str).filter(Number.isInteger);
    assert.deepEqual(pictureProblems(picture), []);
    assert.deepEqual(said(0), []);
    assert.deepEqual(said(30), Array.from({ length: 24 }, (_, i) => i + 2));
    assert.deepEqual(said(0, true), said(30));
    const some = said(2.5); assert.ok(some.length > 3 && some.length < 24 && some.every((n, i) => n === i + 2), String(some));
    // as many of each as were tossed, and never one on top of another
    const { rects } = painted(picture, 30), tiles = (c) => rects.filter((r) => r.c === c && r.h > 10);
    assert.equal(tiles(BLUE).length, [...numbers].filter((way) => way === 'u').length);
    assert.equal(tiles(RED).length, [...numbers].filter((way) => way === 'd').length);
    const all = [...tiles(BLUE), ...tiles(RED)];
    assert.ok(all.every((a) => all.every((b) => a === b || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y)));
  });

  it('draws many as a line that ends as far up or down as one has got ahead of the other, two of them to one scale', () => {
    const line = (tosses, t = 30, still = false) => painted({ type: 'tosses', tosses }, t, still).rects.filter((r) => (r.c === BLUE || r.c === RED) && r.w === 3);
    const up = line(['u'.repeat(40)]), down = line(['d'.repeat(40)]), even = line(['ud'.repeat(200)]);
    assert.ok(up.every((r) => r.c === BLUE) && down.every((r) => r.c === RED));
    assert.ok(Math.min(...up.map((r) => r.y)) < 20 && Math.max(...down.map((r) => r.y)) > 150);
    assert.ok(Math.max(...even.map((r) => r.y)) - Math.min(...even.map((r) => r.y)) < 30);
    // no gaps: each part of it touches the one before
    const wander = line([numbers.repeat(16)]), at = (x) => wander.filter((r) => r.x === x).map((r) => r.y);
    for (let x = 10; x < 300; x++) assert.ok(at(x).some((y) => at(x - 1).some((z) => Math.abs(y - z) <= 3)), `a gap at ${x}`);
    // half as far, in half the time, and finished when held still
    assert.ok(line(['ud'.repeat(200)], 2.7).length < even.length * 0.7);
    assert.equal(line(['ud'.repeat(200)], 0, true).length, even.length);
    // the one that wandered twice as far is drawn twice as tall beside the other
    const both = line(['u'.repeat(40), 'u'.repeat(20)]), tall = (from, to) => { const ys = both.filter((r) => r.y >= from && r.y < to).map((r) => r.y); return Math.max(...ys) - Math.min(...ys); };
    assert.ok(Math.abs(tall(0, 90) / tall(93, 180) - 2) < 0.35, `${tall(0, 90)} ${tall(93, 180)}`);
  });

  it('stands each tile where the last one left off, so they are the start of the line, and colours the line by the way it goes', () => {
    const run = [...numbers].slice(0, 16).join(''), picture = { type: 'tosses', tosses: [run], from: 2, steps: true };
    assert.deepEqual(pictureProblems(picture), []);
    const tiles = painted(picture, 30).rects.filter((r) => (r.c === BLUE || r.c === RED) && r.h > 6).sort((a, b) => a.x - b.x);
    assert.equal(tiles.length, 16);
    assert.deepEqual(tiles.map((r) => (r.c === BLUE ? 'u' : 'd')).join(''), run);
    // every one that goes up is a step above the one before it, and every one that goes down a step below
    const step = Math.abs(tiles[1].y - tiles[0].y);
    assert.ok(step > 10);
    tiles.slice(1).forEach((r, i) => assert.equal(r.y - tiles[i].y, r.c === BLUE ? -step : step, `tile ${i + 1}`));
    for (const long of ['u'.repeat(24), 'd'.repeat(24), 'u']) assert.ok(painted({ ...picture, tosses: [long] }, 30).rects.every((r) => r.x >= 0 && r.x + r.w <= 320 && r.y >= 0 && r.y + r.h <= 180), long);
    // the middle line goes behind the tiles: drawn after them, it went through the number of any that stood on it (24 Dec 2026)
    for (const [some, colour] of [[{ ...picture, tosses: ['uddu'] }, '#5b6d8f'], [{ type: 'tosses', tosses: [run], from: 2 }, '#2a3d5e']]) {
      const { rects } = painted(some, 30), middle = rects.map((r, i) => (r.c === colour && r.h === 1 ? i : -1)).filter((i) => i >= 0), tile = rects.findIndex((r) => (r.c === BLUE || r.c === RED) && r.h > 6);
      assert.ok(middle.length > 0 && middle.at(-1) < tile, `${colour}: ${middle.length} parts, the last ${middle.at(-1)}, and the first tile ${tile}`);
    }
    // forty up and then forty down: blue going up and red coming down, though it is above where it began all the way
    const line = painted({ type: 'tosses', tosses: ['u'.repeat(40) + 'd'.repeat(40)] }, 30).rects.filter((r) => (r.c === BLUE || r.c === RED) && r.w === 3);
    assert.ok(line.filter((r) => r.x < 155).every((r) => r.c === BLUE) && line.filter((r) => r.x > 165).every((r) => r.c === RED));
    assert.match(pictureProblems({ type: 'tosses', tosses: ['ud'], steps: true })[0], /needs picture.from/);
  });

  it('starts a line that is seen part of the way along as far below the middle as it has come, and says where it cannot', () => {
    const line = (picture) => { const { rects } = painted({ type: 'tosses', ...picture }, 30), mid = rects.find((r) => r.w === 3 && r.h === 1).y; return rects.filter((r) => r.w === 3 && r.h === 3).map((r) => ({ x: r.x, off: r.y + 1 - mid })); };
    const climb = 'u'.repeat(40), ends = (picture) => { const all = line(picture); return [all[0].off, all.at(-1).off]; };
    // forty up from forty below is back at the middle, and the same line from the middle goes off above it
    const [low, back] = ends({ tosses: [climb], below: 40 }), [begun, high] = ends({ tosses: [climb] });
    assert.ok(low > 40 && Math.abs(back) <= 1, `${low} ${back}`);
    assert.ok(Math.abs(begun) <= 2 && high < -40, `${begun} ${high}`);
    assert.deepEqual(line({ tosses: [climb], below: 0 }), line({ tosses: [climb] }));
    assert.deepEqual(pictureProblems({ type: 'tosses', tosses: [climb], below: 40 }), []);
    assert.match(pictureProblems({ type: 'tosses', tosses: ['ud'], from: 1, below: 4 })[0], /picture.below is where a line starts/);
    assert.match(pictureProblems({ type: 'tosses', tosses: [climb], room: true, below: 4 })[0], /picture.below is where a line starts/);
  });

  it('shades the part a fair coin nearly always keeps to, wider as it goes, and to the scale of the line', () => {
    const shade = (picture, t = 30) => painted({ type: 'tosses', room: true, ...picture }, t).rects.filter((r) => r.c === '#29456b');
    const run = 'ud'.repeat(200), all = shade({ tosses: [run] }), at = (x, rects = all) => rects.find((r) => r.x === x);
    assert.equal(all.length, 300);
    assert.ok(all.every((r, i) => i === 0 || r.h >= all[i - 1].h));
    // four times as far along is twice as wide, as chance has it
    assert.ok(Math.abs(at(309).h / at(84).h - 2) < 0.1, `${at(309).h} ${at(84).h}`);
    // there before the line is, and never there unless it is asked for
    assert.equal(shade({ tosses: [run] }, 0).length, 300);
    assert.equal(painted({ type: 'tosses', tosses: [run] }, 30).rects.filter((r) => r.c === '#29456b').length, 0);
    // 400 tosses all one way end ten times as far out as the shading does
    const wrong = shade({ tosses: ['u'.repeat(400)] }), line = painted({ type: 'tosses', tosses: ['u'.repeat(400)], room: true }, 30).rects.filter((r) => r.c === BLUE && r.w === 3);
    const mid = at(309, wrong).y + (at(309, wrong).h - 1) / 2, out = mid - Math.min(...line.map((r) => r.y + 1));
    assert.ok(Math.abs(out / ((at(309, wrong).h - 1) / 2) - 10) < 1, String(out));
    // and of four hundred real runs of a coin, about nineteen in twenty end inside it
    let seed = 7; const coin = () => (seed = (seed * 48271) % 2147483647) / 2147483647 < 0.5;
    const inside = Array.from({ length: 400 }, () => Math.abs(Array.from({ length: 400 }, () => (coin() ? 1 : -1)).reduce((a, b) => a + b))).filter((gap) => gap <= roomAfter(400)).length;
    assert.ok(inside > 370 && inside < 394, String(inside));
  });

  it('stays inside the picture, and says what is wrong with one', () => {
    const line = { type: 'tosses', tosses: ['uddu'.repeat(100), 'u'.repeat(400)], labels: ['A', 'B'], heading: 'WHICH IS THE COIN?' };
    for (const picture of [line, { ...line, room: true }, { type: 'tosses', tosses: ['u'], room: true }, { type: 'tosses', tosses: ['u'], from: 1 }, { type: 'tosses', tosses: ['uuuuuuuuuuuuddddddddddd'], from: 975 }]) {
      assert.deepEqual(pictureProblems(picture), []);
      for (const t of [0, 0.7, 2, 9]) assert.ok(painted(picture, t).rects.every((r) => r.x >= 0 && r.x + r.w <= 320 && r.y >= 0 && r.y + r.h <= 180));
    }
    assert.match(pictureProblems({ type: 'tosses', tosses: ['heads'] })[0], /runs of u \(up, blue\) and d/);
    assert.match(pictureProblems({ type: 'tosses', tosses: ['u'.repeat(601)] })[0], /600 letters/);
    assert.match(pictureProblems({ type: 'tosses', tosses: ['ud', 'du'], from: 1 })[0], /a single run of 24/);
    assert.match(pictureProblems({ ...line, labels: ['A'] })[0], /a name for each run/);
    assert.match(pictureProblems({ type: 'tosses', tosses: ['ud'], from: 1, room: true })[0], /shaded behind a line/);
  });
});

describe('a crowd pushed through a tight place', () => {
  const crowd = (picture, t) => { const at = [], px = Object.assign(createKit(fakeContext(), {}), { still: false, circle: (c, x, y, r) => { if (r === 5) at.push({ c, x: Math.round(x), y: Math.round(y) }); } }); squeeze(t, px, picture); return at; };
  const picture = { type: 'squeeze', label: 'A thin wire', hot: true };

  it('is wide at both ends and tight in the middle', () => {
    assert.equal(wallAt(160), 9);
    assert.ok(wallAt(20) === wallAt(300) && wallAt(20) > 3 * wallAt(160) - 1);
  });

  it('never leaves the pipe, nor runs one ball into another', () => {
    for (let t = 0; t < 9; t += 0.31) {
      const all = crowd(picture, t);
      assert.ok(all.length > 20);
      for (const b of all) assert.ok(Math.abs(b.y - 82) + 5 <= wallAt(b.x) + 3, `${b.x},${b.y} at ${t}`);
      // they jostle where three lanes become one, and are in single file once inside
      const single = (b) => Math.abs(b.x - 160) < 40;
      for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= (single(a) && single(b) ? 10 : 6), `${a.x},${a.y} and ${b.x},${b.y} at ${t}`);
    }
  });

  it('gets somewhere when it is pushed one way, and nowhere when it is pushed and pulled back', () => {
    const gold = (p, t) => crowd(p, t).find((b) => b.c === GOLD)?.x, rocking = { ...picture, back: true };
    assert.ok(!(Math.abs(gold(picture, 0) - gold(picture, 4)) < 100), 'along and away');
    const xs = Array.from({ length: 40 }, (_, i) => gold(rocking, i * 0.2));
    assert.ok(Math.max(...xs) - Math.min(...xs) < 50 && Math.max(...xs) - Math.min(...xs) > 20, `${Math.min(...xs)} to ${Math.max(...xs)}`);
    // one arrow lit at a time, for the way they are going
    const lit = (t) => painted(rocking, t).rects.filter((r) => r.c === GOLD && r.w === 23 && r.h === 6).map((r) => Math.sign(r.x - 150));
    for (const t of [0.1, 1.5]) { assert.equal(lit(t).length, 1); assert.equal(lit(t)[0], Math.sign(gold(rocking, t + 0.1) - gold(rocking, t))); }
  });

  it('heats up only where it is tight, and only when asked', () => {
    const hot = (p, t) => painted(p, t).rects.filter((r) => r.c === '#ffe9a0' && r.w === 6);
    assert.equal(hot(picture, 0).length, 0);
    assert.ok(hot(picture, 9).length > 8 && hot(picture, 9).every((r) => Math.abs(r.x - 160) < 64));
    assert.equal(hot({ ...picture, hot: false }, 9).length, 0);
  });
});

describe('a push along a pipe of marbles', () => {
  const MARBLE = 13;
  const stage = (moves, things = [{ id: 'a', is: 'girl', spot: 'far-left' }, { id: 'b', is: 'house', spot: 'far-right' }]) => ({ type: 'stage', place: 'park', things, moves });
  const row = (p, t, still) => { const g = painted(p, t, still); return { gold: balls(g, GOLD, MARBLE).map((b) => b.x), all: [TEAL, BRIGHT].flatMap((c) => balls(g, c, MARBLE)).map((b) => b.x).sort((x, y) => x - y) }; };

  it('has the pipe full before anything is pushed, and moves every marble on by one, all at once', () => {
    const p = stage([{ do: 'push', from: 'a', to: 'b', at: 2 }]), before = row(p, 1.5), after = row(p, 4);
    assert.ok(before.all.length > 8, `${before.all.length} marbles`);
    assert.equal(before.gold.length, 1);
    assert.equal(after.gold[0] - before.gold[0], 16, 'the gold one has gone one place');
    const half = row(p, 2.1);
    assert.ok(half.gold[0] > before.gold[0] && half.gold[0] < after.gold[0], 'all of them are moving at the same moment');
    assert.deepEqual(row(p, 1, true).gold, before.gold, 'held still before it is pushed, it is as it was');
  });

  it('goes the way it is pushed, and on and on with again', () => {
    const at = (moves, t) => row(stage(moves), t).gold[0], on = [{ do: 'push', from: 'a', to: 'b', at: 1, again: true }];
    assert.ok(at([{ do: 'push', from: 'b', to: 'a', at: 1 }], 3) < at([{ do: 'push', from: 'b', to: 'a', at: 1 }], 0));
    assert.deepEqual([1.6, 3, 4.4].map((t) => at(on, t) - at(on, 0)), [16, 32, 48]);
  });

  it('rocks them to and fro where it is pushed from both ends, and none of them gets anywhere', () => {
    const p = stage([{ do: 'push', from: 'a', to: 'b', at: 0.4, again: true }, { do: 'push', from: 'b', to: 'a', at: 0.6, again: true }]), home = row(p, 0).gold[0];
    const seen = Array.from({ length: 40 }, (_, i) => row(p, 1 + i * 0.13).gold[0] - home);
    assert.ok(Math.max(...seen) > 2 && Math.min(...seen) < -2, 'both ways');
    assert.ok(seen.every((by) => Math.abs(by) < 8), 'never as far as the next one along');
  });
});

describe('timing them to the voice', () => {
  it('begins them once the line has, and has them done as it ends', () => {
    for (const p of [{ type: 'squeeze', hot: true }, { type: 'waves', waves: [2, 3, 5, 7, 11] }, { type: 'ways', ways: [{ go: 'bounce' }, { go: 'zigzag' }] }, { type: 'ways', ways: [{ go: 'zigzag' }] }]) for (const seconds of [6, 8, 9.5]) {
      const { start, every } = pacePicture(p, 'As words go, these will do.', seconds), ends = start + stepsOf(p) * every;
      assert.ok(start >= 0.4 && start <= 2 && ends > seconds * 0.6 && ends <= seconds, `${JSON.stringify(p)}: ${start} to ${ends} of ${seconds}`);
    }
    const paced = pacePicture({ type: 'squeeze', hot: true }, 'One.', 7);
    assert.deepEqual(unpacedPicture(paced), { type: 'squeeze', hot: true }, 'and it can be timed again to another voice');
  });

  it('puts a thing in place of the mirrors, and refuses one nothing has a drawing for', () => {
    const picture = { type: 'ways', ways: [{ go: 'bounce' }, { go: 'zigzag' }], between: 'heart' };
    assert.deepEqual(pictureProblems(picture), []);
    assert.match(pictureProblems({ ...picture, between: 'a-thing-nobody-drew' })[0], /picture.between/);
    const plates = (p) => painted(p, 1).rects.filter((r) => r.c === '#9fb3c8').length;
    assert.ok(plates({ ...picture, between: undefined }) === 4 && plates(picture) === 0);
  });

  it('gives what carries something along its picture from the bank, by its plain name', () => {
    const { raw } = fill({ title: 'x', scenes: [{ title: 'A', caption: 'a', say: 'A.', picture: { type: 'ways', ways: [{ go: 'zigzag', on: 'Space Shuttle' }] } }] }, createBank());
    assert.deepEqual(pictureProblems(raw.scenes[0].picture, [], raw.drawings ?? {}), []);
  });

  it('is told to whoever writes a reel, by name', () => {
    const guide = formatGuide(), told = Object.fromEntries(reelSchema().$defs.picture.oneOf.map((p) => [p.title, p]));
    for (const type of ['ways', 'waves', 'squeeze']) assert.ok(guide.includes(`- ${type}: `) && told[type], type);
    assert.deepEqual(told.ways.properties.ways.items.properties.go.enum, Object.keys(GOES));
    assert.match(told.stage.properties.moves.items.properties.do.description, /push: /);
  });
});
