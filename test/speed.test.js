// How fast a reel is read: the key on the player, the choice in Easier reading, and a reel read quicker than usual while it is still being recorded.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { readyTimes, staysAhead } from '../service/ahead.mjs';
import { playerHtml } from '../service/site.mjs';
import { keepsBehind, PACES, paceAfter, playsAt } from '../site/js/pace.js';
import { watching } from './watched.js';

const id = 'abcdefghijklmnopqrstuv', BASE = 'https://reels.example';
const lines = (n) => Array.from({ length: n }, (_, i) => `Line number ${i + 1} is here now.`);
const reelOf = (say) => ({ format: 'pixelreel/1', title: 'Tea', scenes: say.map((words, i) => ({ title: `S${i + 1}`, caption: `cap ${i + 1}`, say: words, picture: { type: 'big', text: `S${i + 1}` } })) });
const clipsOf = (say, seconds = 4) => say.map((text, i) => ({ text, file: `${BASE}/r/${id}/audio/s${i + 1}.mp3`, seconds }));
const ready = (say, seconds) => ({ state: 'ready', title: 'Tea', reel: reelOf(say), clips: clipsOf(say, seconds) });
/** A browser that keeps what it is given and passes its events on, as watched.js's does not by itself. */
const browser = () => {
  const page = new EventTarget(), kept = {};
  return { kept, addEventListener: page.addEventListener.bind(page), removeEventListener: page.removeEventListener.bind(page), dispatchEvent: page.dispatchEvent.bind(page),
    localStorage: { getItem: (key) => kept[key] ?? null, setItem: (key, value) => { kept[key] = value; }, removeItem: (key) => { delete kept[key]; } } };
};
const pace = () => globalThis.document.documentElement.dataset.pace;
const apart = (page) => Math.abs(page.player.elapsedMs - page.audio.currentTime * 1000);

describe('the speeds', () => {
  it('go round, each a press on from the last, from the usual one up, and then the slow one', () => {
    const round = ['usual'];
    for (let i = 0; i < 5; i++) round.push(paceAfter(round.at(-1)));
    assert.deepEqual(round.map((name) => PACES[name]), [1, 1.25, 1.5, 2, 0.8, 1]);
    assert.deepEqual([paceAfter(undefined), paceAfter('ludicrous')], ['quick', 'quick'], 'from none chosen, or one nobody knows, as from the usual');
    assert.deepEqual([PACES.slow, PACES.quick], [0.8, 1.25], 'what devices have kept means what it did');
  });

  it('leave the voice as deep as it was, in the browser now and in Safari before 17, and stay for the next recording', () => {
    const audio = {};
    playsAt(audio, 2);
    assert.deepEqual(audio, { preservesPitch: true, webkitPreservesPitch: true, defaultPlaybackRate: 2, playbackRate: 2 });
    for (const file of ['player', 'crowd', 'theatre']) assert.doesNotMatch(readFileSync(new URL(`../site/js/${file}.js`, import.meta.url), 'utf8'), /playbackRate\s*=/i, `${file}.js sets a voice's rate only so`);
  });
});

describe('the speed key', () => {
  const html = playerHtml('gas-meter'), css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
  it('holds every speed, one over another so it is always as wide, and shows the one chosen before any script has woken', () => {
    const key = /<button class="reel-speed" type="button"><span class="sr-only">Speed: <\/span>(.*?)<\/button>/.exec(html)[1];
    assert.deepEqual([...key.matchAll(/data-pace="(\w+)"( class="on")?>([^<]+)</g)].map(([, name, on, says]) => [name, says, Boolean(on)]), Object.entries(PACES).map(([name, rate]) => [name, `${rate}x`, name === 'usual']));
    for (const name of Object.keys(PACES).filter((one) => one !== 'usual')) assert.ok(css.includes(`html[data-pace="${name}"] .reel-speed > [data-pace="${name}"]`), `${name} is shown`);
    assert.match(css, /\.reel-speed > \[data-pace\] \{ grid-area: 1 \/ 1; \}/);
    assert.match(playerHtml(null, { waiting: { state: 'writing', who: 'Peter' } }), /<button class="reel-speed" type="button" disabled>/, 'off while there is nothing to play');
  });

  it('is at once the speed of the line being said, without stopping it, and of every line after, and is kept', () => {
    const own = browser(), say = lines(3);
    return watching({ id, state: 'ready', answer: () => ready(say, 8), seconds: () => 8, browser: own }, async ({ page, said, pass }) => {
      page.start();
      await pass(1000);
      const plays = said.length;
      page.speedKey.onclick();
      assert.deepEqual([pace(), page.audio.playbackRate, JSON.parse(own.kept['pixelreel-comfort'])], ['quick', 1.25, { pace: 'quick' }]);
      page.speedKey.onclick(); page.speedKey.onclick();
      assert.deepEqual([pace(), page.audio.playbackRate, page.player.playing], ['double', 2, true]);
      const from = page.audio.currentTime;
      await pass(1000);
      assert.ok(Math.abs(page.audio.currentTime - from - 2) < 0.11, 'two seconds of it in one');
      assert.ok(apart(page) < 150, `the pictures are with the voice, ${apart(page)} ms apart`);
      assert.equal(said.length, plays, 'and it was not begun again');
      await pass(4000);
      assert.deepEqual([page.player.index, page.audio.playbackRate], [1, 2], 'the next line starts at it');
      assert.ok(apart(page) < 150);
      page.speedKey.onclick(); page.speedKey.onclick();
      assert.deepEqual([pace(), page.audio.playbackRate, own.kept['pixelreel-comfort']], [undefined, 1, undefined], 'and round to the usual one, which nothing is kept for');
      await pass(20000);
      assert.deepEqual([said.map(({ by }) => /s\d/.exec(by)[0]), page.player.ended], [['s1', 's2', 's3'], true]);
    });
  });

  it('keeps its place while paused, between two lines and as the reel is moved along, and the reel is as long as ever', () => watching({ id, state: 'ready', answer: () => ready(lines(3), 4), browser: browser() }, async ({ page, pass }) => {
    const total = page.player.timeline.total;
    page.start();
    await pass(1500);
    page.toggle();
    const at = page.player.elapsedMs;
    page.speedKey.onclick(); page.speedKey.onclick();
    await pass(500);
    assert.deepEqual([page.player.playing, page.player.elapsedMs], [false, at], 'paused, it stays paused, where it was');
    page.toggle();
    await pass(1000);
    assert.ok(Math.abs(page.player.elapsedMs - at - 1500) < 150);
    page.player.seek(page.player.timeline.starts[1] + 1000);
    await pass(1000);
    assert.deepEqual([page.player.index, page.audio.playbackRate], [1, 1.5]);
    assert.ok(apart(page) < 150 && Math.abs(page.player.elapsedMs - 2500) < 150);
    await pass(1200);   // into the pause after the second line
    assert.ok(page.audio.ended);
    page.speedKey.onclick();
    await pass(900);
    assert.deepEqual([page.player.index, page.audio.playbackRate], [2, 2]);
    assert.equal(page.player.timeline.total, total, 'the length it says is the reel\'s own');
  }));

  it('leaves a line heard by itself to stop at its end', () => watching({ id, state: 'ready', answer: () => ready(lines(3), 4), browser: browser() }, async ({ page, pass }) => {
    page.start();
    page.player.playOne(1);
    await pass(4300);   // said, and in the pause after it
    page.speedKey.onclick();
    await pass(3000);
    assert.deepEqual([page.player.index, page.player.playing], [1, false]);
  }));

  it('follows Easier reading, and the other way about', () => {
    const own = browser();
    return watching({ id, state: 'ready', answer: () => ready(lines(2), 8), browser: own }, async ({ page, pass }) => {
      const { choose, keep, chosen } = await import('../site/js/choices.js');
      page.start();
      await pass(500);
      choose('pace', 'fast'); keep('pace');   // as the panel does it (comfort.js)
      assert.equal(page.audio.playbackRate, 1.5);
      page.speedKey.onclick();
      assert.equal(chosen().pace, 'double', 'what the panel ticks as it opens');
      assert.deepEqual(JSON.parse(own.kept['pixelreel-comfort']), { pace: 'double' });
    });
  });
});

describe('a reel still being recorded', () => {
  it('is read as quick as asked only where no line is come to before it is there, and never slower than usual for it', () => {
    const line = (wait, seconds = 5) => ({ seconds, wait });
    assert.equal(keepsBehind(2, [line(0), line(0), line(0)]), 2, 'all of it there');
    assert.equal(keepsBehind(2, [line(0), line(0), line(6.2)]), 2, '12.4 seconds of the reel away: 6.2 at 2x');
    assert.equal(keepsBehind(2, [line(0), line(0), line(6.3)]), 1.5);
    assert.equal(keepsBehind(1.25, [line(0), line(0), line(6.3)]), 1.25, 'never quicker than was asked');
    assert.equal(keepsBehind(2, [line(0), line(0), line(6.2)], 1), 1.5, 'a second of the line gone already');
    assert.equal(keepsBehind(2, [line(0), line(5.5)]), 1);
    assert.equal(keepsBehind(2, [line(0), line(0), line(0), line(null)]), 1, 'nobody can say when');
    assert.equal(keepsBehind(0.8, [line(0), line(null)]), 0.8, 'slower than usual, as it was asked');
  });

  /** Plays a reel of 5-second lines recorded at `per` seconds a second of speech, as the service tells of it, with 2x pressed as it starts; gives what it was like. */
  const made = async (n, per, { tells = true } = {}) => {
    const say = lines(n), seconds = 5, began = 1_000_000, own = browser();
    const now = () => {
      const gone = (Date.now() - began) / 1000 + seconds * per, done = Math.min(n, Math.floor(gone / (seconds * per) + 1e-9)), all = say.map((_, i) => ({ seconds, ready: i < done })), spent = gone - done * seconds * per;
      if (done === n) return ready(say, seconds);
      const times = readyTimes(all, per, { spent });
      return { state: 'recording', title: 'Tea', reel: reelOf(say), clips: clipsOf(say, seconds).slice(0, done), playable: staysAhead(all, per, { spent }), lines: n, recorded: done,
        guesses: say.map((text, i) => ({ text, seconds, ...(tells && times[i] !== null ? { readyIn: times[i] } : {}) })).slice(done) };
    };
    const seen = { rates: new Set(), waited: 0, held: 0 };
    await watching({ id, answer: now, seconds: () => seconds, browser: own }, async ({ page, said, pass }) => {
      for (let i = 0; i < 400 && !page.player; i++) await pass(100);
      page.start();
      for (let i = 0; i < 3; i++) page.speedKey.onclick();
      const from = Date.now();
      while (!page.player.ended && Date.now() - from < 300_000) {
        await pass(100);
        if (page.narrator.lastSource === 'waiting') seen.waited += 100;
        seen.rates.add(page.audio.playbackRate);
        if (page.root.querySelector('.reel-speed').classList.contains('is-held')) seen.held += 100;
      }
      Object.assign(seen, { took: Date.now() - from, last: page.audio.playbackRate, lines: said.map(({ by }) => /s(\d+)\./.exec(by)?.[1] ?? by).map(Number), kept: JSON.parse(own.kept['pixelreel-comfort']).pace });
    });
    return seen;
  };

  for (const per of [0.3, 0.6, 1, 1.5]) {
    it(`plays every line once and in order at 2x, waiting for none, recorded at ${per} seconds a second of speech`, async () => {
      const seen = await made(8, per);
      assert.deepEqual(seen.lines, [1, 2, 3, 4, 5, 6, 7, 8]);
      assert.equal(seen.waited, 0, 'never stood still for a line');
      assert.deepEqual([seen.last, seen.kept], [2, 'double'], 'at 2x once it can be, and kept as chosen all along');
      assert.ok(Math.min(...seen.rates) >= 1, 'and never slower than if nothing had been pressed');
      assert.ok(seen.took < 8 * 6200, 'over sooner than at 1x');
      if (per >= 0.6) assert.ok(seen.held > 0, 'the key says while it is not read so yet');
    });
  }

  it('is read at the usual speed until it is all there, where nobody says when its lines will come', async () => {
    const seen = await made(6, 0.6, { tells: false });
    assert.deepEqual([seen.lines, seen.waited, seen.last], [[1, 2, 3, 4, 5, 6], 0, 2]);
  });
});
