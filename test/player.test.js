import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { Player, sceneNews } from '../src/player.js';
import { GAP_MS } from '../src/timing.js';
import { HELD_MS, heldKeys, HOLD_PX, holdBar, PULSE_ICONS, PULSE_MS, pulseFor, SWIPE_MS, SWIPE_PX, swipeAsks } from '../src/touch.js';
import { write } from '../site/js/player.js';

// A narrator that "speaks" each scene for a fixed time, using the mocked timers, and can
// start part of the way in (or, with fromTop, only ever from the top, like the browser voice).
function fakeNarrator(ms = 5000, { fromTop = false } = {}) {
  const calls = [];
  return {
    calls,
    speak(index, { muted, from = 0 }, done) {
      const start = fromTop ? 0 : from;
      const call = { index, muted, from, stopped: false };
      calls.push(call);
      const id = setTimeout(done, Math.max(0, ms - start));
      return { stop: () => { call.stopped = true; clearTimeout(id); }, from: start };
    }
  };
}

const clock = () => Date.now();
// mock.timers counts a timer set inside a callback from the end of the current tick, so
// each test ticks to one timer at a time.

describe('a name tried on for its room (write, site/js/player.js)', () => {
  it('has its letters changed, not itself put in anew, which had a slow phone work out the whole page again for each', () => {
    const letters = { nodeType: 3, data: 'Tea' }, put = [], el = { firstChild: letters, lastChild: letters, set textContent(words) { put.push(words); } };
    write(el, '1. Boil');
    assert.deepEqual([letters.data, put], ['1. Boil', []]);
    write(el, '');
    write({ ...el, firstChild: null, lastChild: null, set textContent(words) { put.push(words); } }, 'x');
    write({ ...el, lastChild: {}, set textContent(words) { put.push(words); } }, 'y');
    assert.deepEqual(put, ['', 'x', 'y'], 'where it holds none, or anything else, it is written as ever');
  });
});

describe('Player timing', () => {
  beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'Date'] }));
  afterEach(() => mock.timers.reset());

  it('starts paused on the first scene and narrates nothing', () => {
    const n = fakeNarrator();
    const p = new Player({ count: 3, narrator: n });
    assert.deepEqual(p.state, { index: 0, playing: false, muted: false, ended: false, count: 3, started: false });
    assert.equal(n.calls.length, 0);
  });

  it('plays one scene by itself when asked, as a line just changed is heard, and Play goes on from there', () => {
    const n = fakeNarrator(5000), p = new Player({ count: 3, narrator: n });
    p.playOne(1);
    assert.deepEqual([p.index, p.playing], [1, true]);
    mock.timers.tick(5000); mock.timers.tick(GAP_MS); mock.timers.tick(5000);
    assert.deepEqual([p.index, p.playing, p.ended], [1, false, false], 'it stops there, and the next is not begun');
    p.play();
    mock.timers.tick(5000); mock.timers.tick(GAP_MS);
    assert.equal(p.ended, false);
    assert.equal(p.playing, true, 'Play plays the reel, not one scene of it');
  });

  it('moves on one gap after the narration ends, and stops at the end', () => {
    const n = fakeNarrator(5000);
    const changes = [];
    const p = new Player({ count: 3, narrator: n, onChange: (s) => changes.push(s) });
    p.play();
    assert.equal(p.index, 0);
    mock.timers.tick(5000);
    assert.equal(p.index, 0, 'waits for the gap before the next scene');
    mock.timers.tick(GAP_MS - 1);
    assert.equal(p.index, 0);
    mock.timers.tick(1);
    assert.equal(p.index, 1);
    mock.timers.tick(5000); mock.timers.tick(GAP_MS);
    assert.equal(p.index, 2);
    mock.timers.tick(5000); mock.timers.tick(GAP_MS);
    assert.equal(p.index, 2, 'stays on the last scene');
    assert.equal(p.playing, false);
    assert.equal(p.ended, true);
    assert.deepEqual(n.calls.map((c) => c.index), [0, 1, 2]);
    assert.equal(changes.at(-1).ended, true);
  });

  it('Play again starts over from the first scene', () => {
    const n = fakeNarrator(1000);
    const p = new Player({ count: 2, narrator: n });
    p.play();
    for (let i = 0; i < 2; i++) { mock.timers.tick(1000); mock.timers.tick(GAP_MS); }
    assert.equal(p.ended, true);
    p.play();
    assert.equal(p.index, 0);
    assert.equal(p.playing, true);
    assert.equal(p.ended, false);
  });

  it('pause stops the narration and holds the moment; Play carries on from it', () => {
    const n = fakeNarrator(5000);
    const p = new Player({ count: 3, narrator: n, now: clock });
    p.play();
    mock.timers.tick(2000);
    p.pause();
    assert.equal(n.calls[0].stopped, true);
    assert.equal(p.held, true);
    assert.equal(p.elapsedMs, 2000);
    mock.timers.tick(60000);
    assert.equal(p.index, 0);
    assert.equal(p.elapsedMs, 2000, 'the clock holds while paused');
    p.play();
    assert.equal(n.calls.length, 2);
    assert.deepEqual([n.calls[1].index, n.calls[1].from], [0, 2000], 'resumes where it stopped');
    mock.timers.tick(1000);
    assert.equal(p.elapsedMs, 3000);
    mock.timers.tick(2000);
    mock.timers.tick(GAP_MS);
    assert.equal(p.index, 1, 'and only the rest of the scene is left to play');
  });

  it('a voice that can only start a line from the top starts the scene clock again too', () => {
    const n = fakeNarrator(5000, { fromTop: true });
    const p = new Player({ count: 2, narrator: n, now: clock });
    p.play();
    mock.timers.tick(3000);
    p.pause();
    p.play();
    assert.equal(n.calls[1].from, 3000, 'asked to carry on');
    assert.equal(p.elapsedMs, 0, 'but the picture follows the voice back to the start');
  });

  it('pausing in the pause after the words waits out only what is left of it', () => {
    const n = fakeNarrator(5000);
    const p = new Player({ count: 2, narrator: n, now: clock, durations: [5000, 5000] });
    p.play();
    mock.timers.tick(5000);
    mock.timers.tick(400);
    p.pause();
    mock.timers.tick(30000);
    p.play();
    assert.equal(n.calls.length, 1, 'the words are not said again');
    mock.timers.tick(GAP_MS - 400 - 1);
    assert.equal(p.index, 0);
    mock.timers.tick(1);
    assert.equal(p.index, 1);
  });

  it('pause during the gap cancels the move to the next scene', () => {
    const n = fakeNarrator(1000);
    const p = new Player({ count: 3, narrator: n });
    p.play();
    mock.timers.tick(1000 + GAP_MS / 2);
    p.pause();
    mock.timers.tick(GAP_MS * 5);
    assert.equal(p.index, 0);
  });

  it('Next and Back clamp to the reel and restart the narration', () => {
    const n = fakeNarrator(5000);
    const p = new Player({ count: 3, narrator: n });
    p.back();
    assert.equal(p.index, 0);
    p.play();
    p.next();
    assert.equal(p.index, 1);
    assert.equal(n.calls[0].stopped, true, 'the old scene stops talking');
    p.next(); p.next(); p.next();
    assert.equal(p.index, 2);
    p.goTo(-5);
    assert.equal(p.index, 0);
    p.goTo(1.7);
    assert.equal(p.index, 1);
  });

  it('a stale done from a skipped scene does not skip the new one', () => {
    const dones = [];
    const narrator = { speak: (_i, _o, done) => { dones.push(done); return () => {}; } };
    const p = new Player({ count: 4, narrator });
    p.play();
    p.next();            // now on scene 1; scene 0's narration is stale
    dones[0]();          // the old clip reports it ended (a narrator that ignores cancel)
    mock.timers.tick(GAP_MS * 2);
    assert.equal(p.index, 1);
    dones[1]();
    mock.timers.tick(GAP_MS);
    assert.equal(p.index, 2);
  });

  it('a narrator that finishes at once still waits for the gap', () => {
    const narrator = { speak: (_i, _o, done) => { done(); done(); return () => {}; } };
    const p = new Player({ count: 3, narrator });
    p.play();
    assert.equal(p.index, 0);
    mock.timers.tick(GAP_MS);
    assert.equal(p.index, 1, 'calling done twice moves on only once');
    mock.timers.tick(GAP_MS);
    assert.equal(p.index, 2);
  });

  it('muting carries on quietly from the same moment', () => {
    const n = fakeNarrator(5000);
    const p = new Player({ count: 2, narrator: n, now: clock });
    p.play();
    mock.timers.tick(1500);
    p.toggleMuted();
    assert.equal(p.muted, true);
    assert.deepEqual(n.calls.map((c) => [c.index, c.muted, c.from, c.stopped]), [[0, false, 0, true], [0, true, 1500, false]]);
    mock.timers.tick(3500);
    mock.timers.tick(GAP_MS);
    assert.equal(p.index, 1, 'the scene still ends on time');
  });

  it('muting in the pause after the words just waits on', () => {
    const n = fakeNarrator(1000);
    const p = new Player({ count: 2, narrator: n, now: clock });
    p.play();
    mock.timers.tick(1000);
    mock.timers.tick(200);
    p.toggleMuted();
    assert.equal(n.calls.length, 1);
    mock.timers.tick(GAP_MS - 200);
    assert.equal(p.index, 1);
    assert.equal(n.calls[1].muted, true);
  });

  it('marks the reel started from the first Play', () => {
    const p = new Player({ count: 2, narrator: fakeNarrator() });
    p.next();
    assert.equal(p.started, false);
    p.play();
    assert.equal(p.started, true);
    p.pause();
    assert.equal(p.state.started, true);
  });

  it('moving while paused shows the scene fresh, or held at a moment', () => {
    const n = fakeNarrator(5000);
    const p = new Player({ count: 3, narrator: n, now: clock });
    p.goTo(1);
    assert.equal(p.held, false);
    assert.equal(p.elapsedMs, 0);
    p.goTo(2, 1500);
    assert.equal(p.held, true);
    assert.equal(p.elapsedMs, 1500);
    p.play();
    assert.deepEqual([n.calls[0].index, n.calls[0].from], [2, 1500]);
  });

  it('lays the scenes on a timeline and seeks to any moment', () => {
    const n = fakeNarrator(5000);
    const p = new Player({ count: 3, narrator: n, now: clock, durations: [5000, 3000, 4000] });
    assert.deepEqual(p.timeline.starts, [0, 5000 + GAP_MS, 8000 + 2 * GAP_MS]);
    assert.equal(p.timeline.total, 12000 + 3 * GAP_MS);
    p.seek(5000 + GAP_MS + 800);
    assert.equal(p.index, 1);
    assert.equal(p.elapsedMs, 800);
    assert.equal(p.positionMs, 5000 + GAP_MS + 800);
    p.play();
    assert.deepEqual([n.calls[0].index, n.calls[0].from], [1, 800]);
    p.seek(-50);
    assert.equal(p.index, 0);
    assert.equal(n.calls.at(-1).from, 0);
  });

  it('seeking into the pause after a scene\'s words rests there, then moves on', () => {
    const n = fakeNarrator(5000);
    const p = new Player({ count: 2, narrator: n, now: clock, durations: [5000, 5000] });
    p.play();
    p.seek(5500);
    assert.equal(n.calls.length, 1, 'nothing more is said for scene 1');
    mock.timers.tick(GAP_MS - 500 - 1);
    assert.equal(p.index, 0);
    mock.timers.tick(1);
    assert.equal(p.index, 1);
  });

  it('keeps the picture clock running after the end', () => {
    const n = fakeNarrator(1000);
    const p = new Player({ count: 1, narrator: n, now: clock, durations: [1000] });
    p.play();
    mock.timers.tick(1000);
    mock.timers.tick(GAP_MS);
    assert.equal(p.ended, true);
    mock.timers.tick(500);
    assert.equal(p.elapsedMs, 1000 + GAP_MS + 500);
    assert.equal(p.positionMs, p.timeline.total, 'but the position stops at the end');
  });

  it('needs at least one scene', () => {
    assert.throws(() => new Player({ count: 0, narrator: fakeNarrator() }), /at least one scene/);
  });
  it('takes new lengths for its scenes without disturbing what is playing', () => {
    const n = fakeNarrator(5000);
    const changes = [];
    const p = new Player({ count: 3, narrator: n, durations: [5000, 8000, 5000], onChange: (s) => changes.push(s), now: clock });
    assert.equal(p.timeline.total, 18000 + 3 * GAP_MS);
    p.play();
    mock.timers.tick(2000);
    const before = changes.length;
    p.retime([5000, 4000, 5000]);   // the second scene's recording came, shorter than was guessed
    assert.equal(changes.length, before + 1, 'whoever draws it is told');
    assert.equal(p.timeline.total, 14000 + 3 * GAP_MS);
    assert.deepEqual(p.timeline.starts, [0, 5000 + GAP_MS, 9000 + 2 * GAP_MS]);
    assert.equal(p.elapsedMs, 2000, 'the scene in hand carries on from where it was');
    assert.equal(n.calls.length, 1, 'and is not said again');
    p.seek(5000 + GAP_MS + 1000);
    assert.deepEqual([p.index, p.elapsedMs], [1, 1000], 'seeking goes by the new lengths');
  });

  it('starts a scene\'s clock again for a narrator that had to wait', () => {
    const n = fakeNarrator(5000);
    const p = new Player({ count: 2, narrator: n, now: clock });
    p.resync();
    assert.equal(p.elapsedMs, 0, 'nothing to do while it is not playing');
    p.play();
    mock.timers.tick(3000);
    assert.equal(p.elapsedMs, 3000);
    p.resync();
    assert.equal(p.elapsedMs, 0, 'the picture starts again with the voice');
    mock.timers.tick(2000);   // the narrator, who began 5 seconds ago, finishes
    mock.timers.tick(100);
    p.resync();
    assert.ok(p.elapsedMs >= 2000, 'not in the pause after the words');
  });

  it('holds the pictures while a recording is still coming, and carries on with the words when it plays', () => {
    const n = fakeNarrator(20000);
    const p = new Player({ count: 2, narrator: n, now: clock });
    p.stall();
    assert.equal(p.elapsedMs, 0, 'nothing to hold while it is not playing');
    p.play();
    p.stall();   // a slow connection: the scene's recording has not come yet
    mock.timers.tick(2600);
    assert.equal(p.elapsedMs, 0, 'the pictures wait for the words');
    assert.equal(p.positionMs, 0);
    p.resync(0);   // it came, and plays from the top
    mock.timers.tick(1000);
    assert.equal(p.elapsedMs, 1000, 'and run with them');
    p.resync(1100);   // the sound says where it is, near enough where the pictures are
    assert.equal(p.elapsedMs, 1000, 'a clock already with its narrator is left as it was');
    p.stall();   // it ran out part of the way through
    mock.timers.tick(1500);
    assert.equal(p.elapsedMs, 1000);
    p.resync(1000);
    mock.timers.tick(500);
    assert.equal(p.elapsedMs, 1500);
    p.stall();
    p.pause();
    assert.equal(p.elapsedMs, 1500, 'paused while held: Play carries on from there');
    p.play();
    mock.timers.tick(500);
    assert.equal(p.elapsedMs, 2000, 'a held clock is let go by anything that narrates afresh');
    p.stall();
    p.next();
    mock.timers.tick(300);
    assert.deepEqual([p.index, p.elapsedMs], [1, 300]);
    p.stall();
    mock.timers.tick(19700);   // its words end while the clock is held
    assert.equal(p.elapsedMs, 300, 'held to the end of the words');
    mock.timers.tick(GAP_MS / 2);
    assert.equal(p.elapsedMs, 300 + GAP_MS / 2, 'and let go for the pause after them');
  });
});

describe('what a screen reader is told of each scene', () => {
  // told each scene's words as it started, a screen reader said them over the narrator, two voices at once (round 139,
  // Lee, with a screen reader): the narrator says them, and the reader is told only what nobody is saying
  const scene = { heading: 'Scene 2 of 6', title: 'Find it', caption: 'Often outside, in the hall, or under the stairs.' };
  it('is nothing as the reel plays on with the narrator saying it', () => {
    assert.equal(sceneNews({ ...scene, saying: true }), '');
  });
  it('is its number and name when a key moved to it while the narrator says it', () => {
    assert.equal(sceneNews({ ...scene, saying: true, asked: true }), 'Scene 2 of 6: Find it.');
  });
  it('is all of it while nobody says it: paused, or the sound off', () => {
    assert.equal(sceneNews({ ...scene, saying: false }), 'Scene 2 of 6: Find it. Often outside, in the hall, or under the stairs.');
    assert.equal(sceneNews({ ...scene, saying: false, asked: true }), 'Scene 2 of 6: Find it. Often outside, in the hall, or under the stairs.');
  });
  it('ends a name that has its own stop with that alone', () => {
    assert.equal(sceneNews({ heading: 'Scene 6 of 6', title: 'Why bother?', caption: 'So your bill is right.', saying: false }), 'Scene 6 of 6: Why bother? So your bill is right.');
  });
  it('is told so by both players, with a key\'s move asked for', () => {
    const site = readFileSync(new URL('../site/js/player.js', import.meta.url), 'utf8'), page = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    assert.match(site, /this\.live\.textContent = sceneNews\(\{ heading: `\$\{this\.righting === state\.index \? 'Put right, scene' : 'Scene'\} \$\{state\.index \+ 1\} of \$\{scenes\.length\}`, title: s\.title, caption: this\.unsaid\.has\(state\.index\) \? s\.say : s\.caption, saying: state\.playing && !state\.muted && !this\.unsaid\.has\(state\.index\), asked: this\.asked \}\);/, 'every word of a line that nothing says, as they stand on the screen (25 Dec 2026)');
    assert.match(page, /\$\('cap-live'\)\.textContent = sceneNews\(\{ heading: filled\(words\.scene, \{ n: state\.index \+ 1, of: scenes\.length \}\), title: s\.title, caption: s\.caption, saying: state\.playing && !state\.muted, asked \}\);/);
    for (const [code, moves] of [[site, ['asking(this, () => p.next())', 'asking(this, () => this.player.seek(to))', "asking(this, () => { if (p.ended) p.goTo(p.index); else p.back(); })"]], [page, ['asking(() => player.next())', 'asking(() => player.back())', 'asking(() => player.seek(to))']]]) {
      for (const move of moves) assert.ok(code.includes(move), move);
    }
  });
});

describe('a press or a finger on a reel\'s picture', () => {
  // overnight round 6, someone who has Claude make a reel of every answer: in a chat a press on the picture stopped it
  // with nothing there to say why, and a finger drawn across it did nothing, where the website's reel does both
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

  it('the bar under the picture is held by a mouse at once, and by a finger only once it goes along it or lifts, so a finger can move the page from there', () => {
    // every drag up or down that began on the bar moved the reel, and the page not at all (24 Dec 2026)
    const bar = () => {
      const on = {}, did = [], one = { focus() {}, setPointerCapture() {}, addEventListener: (kind, each) => { on[kind] = each; } };
      let ready = true;
      holdBar(one, { ready: () => ready, grab: (e) => did.push(`grab ${e.clientX}`), along: (e) => did.push(`along ${e.clientX}`), drop: () => did.push('drop') });
      return { did, empty: () => { ready = false; }, does: (kind, x, y = 10, more = {}) => on[`pointer${kind}`]({ button: 0, pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, preventDefault() {}, ...more }) };
    };
    const mouse = { pointerType: 'mouse' };
    for (const [says, steps, wanted] of [
      ['a finger moving the page', [['down', 100, 10], ['move', 101, 14], ['move', 101, 22], ['cancel', 0, 0]], []],
      ['one that wandered a little sideways on its way up', [['down', 100, 10], ['move', 100 + HOLD_PX + 2, 30], ['cancel', 0, 0], ['move', 180, 60], ['up', 180, 60]], []],
      ['a tap', [['down', 100, 10], ['up', 101, 11]], ['grab 101', 'drop']],
      ['a finger drawn along it', [['down', 100, 10], ['move', 103, 10], ['move', 110, 12], ['move', 150, 60], ['up', 150, 60]], ['grab 110', 'along 150', 'drop']],
      ['one the browser takes back half way', [['down', 100, 10], ['move', 120, 10], ['cancel', 0, 0], ['move', 130, 10]], ['grab 120', 'drop']],
      ['a second finger', [['down', 100, 10], ['down', 200, 10, { isPrimary: false }], ['move', 220, 10, { isPrimary: false }], ['up', 220, 10, { isPrimary: false }], ['up', 100, 10]], ['grab 100', 'drop']],
      ['a mouse', [['down', 100, 10, mouse], ['move', 100, 40, mouse], ['up', 100, 40, mouse], ['move', 140, 40, mouse]], ['grab 100', 'along 100', 'drop']],
      ['a mouse\'s other button', [['down', 100, 10, { ...mouse, button: 2 }], ['up', 100, 10, { ...mouse, button: 2 }]], []]
    ]) {
      const { did, does } = bar();
      for (const step of steps) does(...step);
      assert.deepEqual(did, wanted, says);
    }
    const early = bar(); early.empty(); early.does('down', 100); early.does('up', 100);
    assert.deepEqual(early.did, [], 'and nothing before there is a reel');
    const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
    assert.match(read('../site/css/site.css'), /\n\.reel-seek \{[^}]*touch-action: pan-y pinch-zoom;/, 'or the browser never moves the page from there');
    assert.match(read('../site/js/player.js'), /holdBar\(this\.seek, \{/);
    assert.match(read('../src/main.js'), /holdBar\(seek, \{/);
  });

  it('asks the same of every player: a scene on or back for a finger drawn across, a mark for a press that pauses or plays on', () => {
    assert.equal(swipeAsks({ dx: -SWIPE_PX, dy: 0, ms: 100 }), 'next');
    assert.equal(swipeAsks({ dx: 90, dy: 20, ms: SWIPE_MS }), 'back');
    assert.equal(swipeAsks({ dx: -30, dy: 0, ms: 100 }), null, 'a tap that slid');
    assert.equal(swipeAsks({ dx: -60, dy: 50, ms: 100 }), null, 'a finger moving the page');
    assert.equal(swipeAsks({ dx: -200, dy: 0, ms: SWIPE_MS + 1 }), null, 'a finger that rested');
    assert.equal(pulseFor({}, false), 'pause');
    assert.equal(pulseFor({}, true), 'play');
    for (const none of [{ intro: true }, { ended: true }, { still: true }]) assert.equal(pulseFor(none, true), null);
    assert.deepEqual(Object.keys(PULSE_ICONS), ['pause', 'play']);
    assert.equal(PULSE_MS, 600);
    const site = read('../site/js/player.js'), page = read('../src/main.js');
    assert.match(site, /\nimport \{ heldKeys, holdBar, PULSE_ICONS, PULSE_MS, pulseFor, swipeAsks \} from '\.\.\/\.\.\/src\/touch\.js';\n/);
    assert.match(page, /\nimport \{ heldKeys, holdBar, PULSE_ICONS, PULSE_MS, pulseFor, swipeAsks \} from '\.\/touch\.js';\n/);
    assert.doesNotMatch(site, /function (swipeAsks|pulseFor)\(/, 'one rule, not two');
  });

  // F held for three seconds filled the screen with the reel and shrank it again 36 times, and M switched the sound 64 times
  // (24 December 2026). A picture that flashes more than three times a second can bring on a fit
  it('takes a key held down as one press, and an arrow held as no more than three moves a second', () => {
    let now = 0;
    const heldDown = heldKeys(() => now), left = (event, moves) => { const alone = heldDown(event, moves); now += 33; return alone; };
    assert.equal(left({ repeat: false }), false, 'the press');
    for (let i = 0; i < 90; i++) assert.equal(left({ repeat: true }), true, 'and what is left of it');
    assert.equal(left({ repeat: false }), false, 'pressed again');
    for (let second = 0; second < 5; second++) {
      let moved = 0;
      for (const until = now + 1000; now < until;) moved += left({ repeat: true }, true) ? 0 : 1;
      assert.ok(moved > 1 && moved <= 3, `${moved} moves`);
    }
    assert.ok(HELD_MS > 1000 / 3);
    const page = read('../src/main.js');
    assert.match(page, /\(e\.key === ' ' \|\| e\.key === 'Enter'\)\) \{ if \(e\.repeat\) e\.preventDefault\(\); return; \}/, 'Enter held on a button presses it once');
    assert.match(page, /\n {4}if \(held\(e, e\.key\.startsWith\('Arrow'\)\)\) \{/);
    assert.match(page, /\n {4}if \(held\(e, true\)\) return;\n {4}leaveIntro\(\);\n {4}asking\(\(\) => player\.seek\(to\)\);/, 'and along the bar');
  });

  it('is taken by the one-page player as the website\'s takes it', () => {
    const page = read('../src/main.js'), html = read('../index.html'), css = read('../src/pixelreel.css');
    assert.match(page, /canvas\.onclick = playShown;/);
    assert.match(page, /if \(e\.key === ' '\) \{ e\.preventDefault\(\); playShown\(\); \}/, 'Space shows it too');
    assert.match(page, /playBtn\.onclick = play;/, 'the Play key says what it did itself');
    assert.match(page, /const before = \{ intro, ended: player\.ended, still: calm\.matches \};\n {4}play\(\);\n {4}const mark = pulseFor\(before, player\.playing\);/);
    assert.match(page, /drawn = e\.pointerType === 'mouse' \? null : \{ x: e\.clientX, y: e\.clientY, at: e\.timeStamp, id: e\.pointerId \};/, 'a mouse is not a finger');
    assert.match(page, /asking\(\(\) => \(asks === 'next' \? player\.next\(\) : player\.back\(\)\)\);/, 'as Next and Back do, told to a screen reader as a key\'s move is');
    assert.match(page, /if \(e\?\.detail > 1 \|\| swiped\) return;/, 'the finger\'s lift is no press');
    assert.match(html, /<span id="pulse" class="pulse" aria-hidden="true"><svg viewBox="0 0 7 8"><path d=""\/><\/svg><\/span>/);
    assert.match(css, /\ncanvas \{[^}]*touch-action: pan-y; -webkit-tap-highlight-color: transparent; \}/, 'up and down still moves the page, and a press washes no colour over the picture');
    assert.match(css, /\n\.pulse \{[^}]*pointer-events: none; opacity: 0; \}/);
    assert.match(css, /\n\.pulse\.on \{ animation: pulse 0\.6s steps\(6, end\) both; \}\n@keyframes pulse \{ 0%, 50% \{ opacity: 1; \} 100% \{ opacity: 0; \} \}/);
  });
});
