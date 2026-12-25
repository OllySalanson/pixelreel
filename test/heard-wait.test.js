// What somebody who cannot see hears of a made reel's own page (/r/<id>), and where their keyboard is, while it is made and as it ends.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { watching } from './watched.js';

const id = 'abcdefghijklmnopqrstuv', LINES = ['You owe £140.', 'You have fourteen days to pay.', 'Ring them if you cannot.'];
const file = (i) => `https://reels.example/r/${id}/audio/${i}.mp3`, clips = LINES.map((text, i) => ({ text, file: file(i), seconds: 4 }));
const reel = { format: 'pixelreel/1', title: 'Your letter', scenes: LINES.map((say, i) => ({ title: `S${i + 1}`, caption: `cap ${i}`, say, picture: { type: 'big', text: `S${i + 1}` } })) };
const part = (name) => globalThis.document.getElementById(name);

describe('a reel being made, for somebody who cannot see', () => {
  // each scene and every five seconds of the count were said whole, over whoever was reading who to ring: 13 times in 46 seconds (25 Dec 2026)
  it('says each thing that happens once, and where it has got to every half a minute, though its words in sight go on', () => {
    let now = { state: 'writing', title: 'Your letter' };
    return watching({ id, state: 'writing', answer: (path) => (path.includes('/play.json') ? now : {}) }, async ({ pass }) => {
      const heard = [], seen = new Set();
      const go = async (seconds, play) => {
        now = play;
        for (let at = 0; at < seconds * 2; at++) {
          await pass(500);
          if (part('watch-says').textContent !== heard.at(-1)) heard.push(part('watch-says').textContent);
          seen.add(globalThis.document.querySelector('.reel-words .on').textContent);
        }
      };
      for (let written = 0; written < 6; written++) await go(3, { state: 'writing', title: 'Your letter', written });
      await go(3, { state: 'queued', title: 'Your letter' });
      for (let left = 30; left > 0; left -= 5) await go(5, { state: 'recording', title: 'Your letter', lines: 6, recorded: 6 - left / 5, readyIn: left });
      assert.ok(seen.size > 9, `in sight they go on: ${[...seen].join(' / ')}`);
      const said = heard.filter(Boolean).map((words) => words.replace(/\u00a0/g, ' ').split(/[:.]/)[0]);
      assert.deepEqual(said, ['Writing it', 'It is written', 'Pixel Reel is adding the voice'], heard.join(' / '));
    });
  });

  it('has a bar that is no stop for the keyboard until there is a reel to move along', () => {
    let now = { state: 'recording', title: 'Your letter' };
    return watching({ id, answer: (path) => (path.includes('/play.json') ? now : {}) }, async ({ pass }) => {
      const bar = globalThis.document.querySelector('.reel-seek');
      assert.deepEqual([bar.getAttribute('tabindex'), bar.getAttribute('aria-disabled')], ['-1', 'true']);
      await pass(1000);
      now = { state: 'ready', title: 'Your letter', reel, clips };
      await pass(5000);
      assert.deepEqual([bar.tabIndex, bar.getAttribute('aria-disabled')], [0, null]);
    });
  });

  it('has the keyboard on the reel\'s name, not on nothing, as Stop goes', () => {
    let now = { state: 'writing', title: 'Your letter' };
    return watching({
      id, state: 'writing', kept: { 'pixelreel-mine': JSON.stringify([{ id, title: 'Your letter', key: 'k'.repeat(22), at: 1_000_000 }]) },
      tab: { [`pixelreel-asked:${id}`]: JSON.stringify({ words: ['What does my letter say?'], at: 1_000_000 }) }, answer: (path) => (path.includes('/play.json') ? now : {})
    }, async ({ pass }) => {
      const { document } = globalThis, stop = document.querySelector('.reel-stop'), on = () => document.activeElement?.id || document.activeElement?.className;
      await pass(1000);
      assert.equal(stop.hidden, false);
      stop.focus();
      now = { state: 'queued', title: 'Your letter' };
      await pass(3000);
      assert.deepEqual([stop.hidden, on()], [true, 'watch-title']);
    });
  });
});

it('a key among the words at the end has its own words, and the rest under the picture are said by the voice alone', () => (
  watching({ id, state: 'ready', answer: (path) => (path.includes('/play.json') ? { state: 'ready', title: 'Your letter', reel, clips, taught: 'You have fourteen days.' } : {}) }, async ({ page, pass }) => {
    const words = globalThis.document.querySelector('.reel-words'), hidden = () => words.getAttribute('aria-hidden');
    await pass(1000);
    page.takeEnd({ end: { taught: 'You have fourteen days.', over: '. Next: Tea', own: { says: 'Ask your own', press() {} } } });   // as watch.js gives it, for whoever was sent it
    page.start();
    await pass(6000);
    assert.equal(hidden(), 'true');
    await pass(30_000);
    assert.equal(page.player.ended, true);
    const key = words.querySelector('.on button');
    assert.deepEqual([key.textContent, hidden()], ['Ask your own', null]);
    page.start();
    await pass(1000);
    assert.equal(hidden(), 'true');
    assert.equal(typeof page.keyed, 'function', 'and the keys that move along a reel still do');
  })
));

it('the bar says where it is as a key moves it, at each scene and as the reel stops, and not every second over the voice', () => (
  watching({ id, state: 'ready', answer: (path) => (path.includes('/play.json') ? { state: 'ready', title: 'Your letter', reel, clips } : {}) }, async ({ page, pass }) => {
    const { seek } = page, told = [], go = async (seconds) => {
      for (let at = 0; at < seconds * 4; at++) {
        await pass(250);
        page.paintProgress();
        if (seek.getAttribute('aria-valuetext') !== told.at(-1)) told.push(seek.getAttribute('aria-valuetext'));
      }
    };
    await pass(1000);
    page.start();
    await go(3);
    assert.ok(told.length > 2, `with the keyboard elsewhere it is always right: ${told.join(' / ')}`);
    seek.focus();
    told.length = 0;
    await go(6);
    assert.deepEqual(told.map((words) => words.split(', ')[1]), ['scene 1: S1', 'scene 2: S2'], told.join(' / '));
    seek.dispatchEvent({ type: 'keydown', key: 'ArrowLeft', target: seek, preventDefault() {} });
    await go(1);
    assert.equal(told.length, 3, told.join(' / '));
    await go(3);
    page.player.goTo(page.player.index);   // Back, to the start of the scene it is in: the bar said 0:10 with the reel at 0:01
    await go(1);
    assert.equal(told.length, 4, told.join(' / '));
    await go(1);
    assert.equal(told.length, 4, 'and no more');
    page.pause();
    await go(1);
    assert.equal(Number(seek.getAttribute('aria-valuenow')), Math.floor(page.player.positionMs / 1000), 'and right where it stopped');
    const was = seek.getAttribute('aria-valuetext');
    page.show.clipFor = () => ({ seconds: 16 });   // how long each line lasts, known at last: it went on saying the guess
    page.retime();
    const [at, whole] = page.time.textContent.split(' / ');
    assert.ok(seek.getAttribute('aria-valuetext').startsWith(`${at} of ${whole},`) && !was.includes(whole), `${was} / ${seek.getAttribute('aria-valuetext')}`);
  })
));
