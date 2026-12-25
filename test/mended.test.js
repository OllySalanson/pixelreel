// A reel plays while it is still being made, and the fact check may change what a scene says before it is recorded, or after. These
// play a reel's own page through (watched.js) as that happens: Olly's was read by the phone's own voice in its fifth scene, in the
// middle of a reel in the voice they had chosen, with the words that had been wrong (23 December 2026).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { watching } from './watched.js';

const id = 'abcdefghijklmnopqrstuv', BASE = 'https://reels.example';
const scene = (title, say, caption = `${title}, in short.`) => ({ title, caption, say, picture: { type: 'big', text: title.toUpperCase() } });
const FIRST = [scene('Door', 'Come in by the side door.'), scene('Fridge', 'Clean the fridge every Monday.'), scene('Bleach', 'Never mix bleach.'), scene('Stuck', 'Ask Dave in the kitchen.')];
const MENDED = [FIRST[0], scene('Fridge day', 'Clean the fridge every Tuesday.'), FIRST[2], scene('Help', 'Ask Priya in the kitchen.')];
const FILES = { 'Come in by the side door.': 'door', 'Clean the fridge every Monday.': 'monday', 'Clean the fridge every Tuesday.': 'tuesday', 'Never mix bleach.': 'bleach', 'Ask Dave in the kitchen.': 'dave', 'Ask Priya in the kitchen.': 'priya' };
const clips = (...says) => says.map((text) => ({ text, file: `${BASE}/r/${id}/audio/${FILES[text]}.mp3`, seconds: 4 }));
const file = (name) => `/r/${id}/audio/${name}.mp3`;
const play = (state, scenes, read, more = {}) => ({ state, title: 'Tea', reel: { format: 'pixelreel/1', title: 'Tea', scenes }, clips: clips(...read), ...(state === 'recording' ? { playable: true, lines: 4, recorded: read.length, guesses: [] } : {}), ...more });
const says = (scenes) => scenes.map((one) => one.say);
/** What was said, as [who by, the scene's name, the words under the picture]. */
const heard = (said) => said.map(({ by, title, under }) => [by, title, under]);
const all = (scenes) => scenes.map((one, i) => [file(FILES[one.say]), `${i + 1}. ${one.title}`, one.caption]);

describe('a reel put right while it plays', () => {
  it('says the mended words in the chosen voice, with their own caption and name, though the mend comes with the last recording', () => {
    let now = play('recording', FIRST, says(FIRST).slice(0, 3));
    return watching({ id, answer: () => now }, async ({ page, said, pass }) => {
      page.start();
      const began = page.show.reel.scenes.map((one) => one.draw);
      await pass(1000);
      now = play('ready', MENDED, says(MENDED));   // scene 2 had been read as it was, and scene 4 never was
      await pass(20_000);
      assert.deepEqual(heard(said), all(MENDED));
      assert.deepEqual([said[1].draw === began[1], said[3].draw === began[3]], [false, false], 'and its picture');
      assert.equal(page.player.ended, true);
    });
  });

  it('waits for the new recording of a scene whose words have changed, and never says or shows the old ones', () => {
    let now = play('recording', FIRST, says(FIRST));
    return watching({ id, answer: () => now }, async ({ page, said, pass }) => {
      page.start();
      await pass(2500);
      now = play('recording', MENDED, [FIRST[0].say, FIRST[2].say]);
      await pass(3500);
      assert.deepEqual([said.length, page.player.index, page.narrator.lastSource], [1, 1, 'waiting']);
      assert.equal(page.title.textContent, '2. Fridge day');
      now = play('ready', MENDED, says(MENDED));
      await pass(20_000);
      assert.deepEqual(heard(said), all(MENDED));
    });
  });

  it('changes nothing of the scene being said until it has gone, and says it as it is now when it is played again', () => {
    let now = play('recording', FIRST, says(FIRST));
    return watching({ id, answer: () => now }, async ({ page, said, pass }) => {
      page.start();
      await pass(5500);   // in the middle of scene 2, the fridge
      const was = page.show.reel.scenes[1];
      now = play('ready', MENDED, says(MENDED));
      await pass(2100);
      assert.equal(page.show.reel.scenes[1], was);
      assert.deepEqual([page.player.index, page.title.textContent, said.length], [1, '2. Fridge', 2], 'nor its picture, nor its name');
      await pass(16_000);
      assert.deepEqual(heard(said).slice(1), [[file('monday'), '2. Fridge', FIRST[1].caption], ...all(MENDED).slice(2)]);
      page.start();
      await pass(20_000);
      assert.deepEqual(heard(said).slice(4), all(MENDED));
    });
  });

  it('takes the length of a scene from its new recording', () => {
    let now = play('recording', FIRST, says(FIRST));
    return watching({ id, answer: () => now }, async ({ page, pass }) => {
      page.start();
      await pass(5500);
      now = play('ready', MENDED, says(MENDED));
      now.clips.find((clip) => /tuesday/.test(clip.file)).seconds = 9;
      await pass(1500);
      assert.deepEqual([page.player.index, page.player.durations[1]], [1, 4000], 'as long as what is being said');
      await pass(9000);
      assert.deepEqual([page.player.index, page.player.durations[1], page.show.durations[1]], [3, 9000, 9000], 'and once it has gone, as long as it is now');
    });
  });
});

describe('a reel with a recording missing', () => {
  const missing = (files) => (src) => (files.some((name) => src.endsWith(`/${name}.mp3`)) ? null : 4);

  it('asks for the reel again, and says the line in the same voice once it is there', () => {
    const now = play('ready', MENDED, says(MENDED));
    const gone = ['bleach'];
    return watching({ id, state: 'ready', answer: () => now, seconds: (src) => missing(gone)(src) }, async ({ page, said, asked, pass }) => {
      page.start();
      await pass(10_500);
      gone.pop();
      await pass(12_000);
      assert.deepEqual(heard(said), all(MENDED));
      assert.deepEqual(asked.filter(([path]) => path.endsWith('/unheard')), [[`/r/${id}/unheard`, { scene: 3, how: 'found' }]]);
    });
  });

  it('goes on quietly with every word on the screen where it cannot be had, never in the device\'s voice, and tells the service', () => {
    const now = play('ready', MENDED, says(MENDED));
    now.reel.scenes = now.reel.scenes.map((one) => (one.title === 'Bleach' ? { ...one, caption: 'Bleach alone.' } : one));
    return watching({ id, state: 'ready', answer: () => now, seconds: missing(['bleach']) }, async ({ page, said, asked, pass }) => {
      page.start();
      await pass(13_500);
      assert.deepEqual([page.player.index, page.narrator.lastSource], [2, 'unsaid']);
      assert.equal(page.lines.find((line) => line.classList.contains('on')).textContent, 'Never mix bleach.');
      await pass(12_000);
      assert.deepEqual(said.map(({ by }) => by), [file('door'), file('tuesday'), file('priya')]);
      assert.equal(page.player.ended, true);
      assert.deepEqual(asked.filter(([path]) => path.endsWith('/unheard')), [[`/r/${id}/unheard`, { scene: 3, how: 'unsaid' }]]);
    });
  });
});

describe('a reel\'s own page', () => {
  it('pauses for Space, and hears M and F, once the bar under the picture has been pressed, which keeps the keys that move along it', () =>
    watching({ id, answer: () => play('ready', FIRST, says(FIRST)), state: 'ready' }, async ({ page, pass }) => {
      page.start();
      await pass(1000);
      const did = [];
      Object.assign(page, { toggleSound: () => did.push('sound'), toggleFull: () => did.push('full'), pulse: (mark) => did.push(mark), fullKey: {} });
      // a key pressed with the keyboard on the bar: the bar hears it, then the player round it. True where the page is not to move for it
      const typed = (key) => { const e = { type: 'keydown', key, repeat: false, target: page.seek, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } }; page.seek.dispatchEvent(e); return e.defaultPrevented; };
      assert.deepEqual([page.player.playing, typed(' '), page.player.playing], [true, true, false], 'the page stays where it is, and the reel stops');
      assert.deepEqual([typed('k'), page.player.playing], [true, true]);
      typed('m'); typed('f');
      assert.deepEqual([did[0], ...did.slice(-2)], ['pause', 'sound', 'full']);
      const { index, positionMs } = page.player;
      assert.equal(typed('ArrowRight'), true);
      assert.deepEqual([index, page.player.index, Math.round((page.player.positionMs - positionMs) / 1000)], [0, 1, 5], 'five seconds on, not a scene and five seconds');
      assert.equal(typed('Tab'), false, 'and Tab leaves the bar');
    }));

  it('is sent on by its own name when it is named just as it was asked for', () => {
    let now = { state: 'writing', title: 'Your reel' };
    const asked = 'How a volcano works', tab = { [`pixelreel-asked:${id}`]: JSON.stringify({ words: [asked], at: 1_000_000 }) };
    return watching({ id, answer: () => now, state: 'writing', titled: 'Your reel', tab }, async ({ page, pass }) => {
      const said = () => [...page.root.ownerDocument.querySelectorAll('button[data-send], button[data-website]')].map((button) => button.dataset.send ?? button.dataset.website);
      assert.equal(page.root.ownerDocument.querySelector('h1').textContent, asked, 'what was asked for stands there meanwhile');
      assert.ok(said().length > 1 && said().every((name) => name === 'Your reel'), 'until it has a name');
      now = { ...play('ready', FIRST, says(FIRST)), title: asked };
      await pass(20_000);
      assert.deepEqual([...new Set(said())], [asked]);
    });
  });

  it('can be sent as soon as it plays, and put on a website once every line is read, with Save', () => {
    let now = play('recording', FIRST, says(FIRST).slice(0, 1), { playable: false });
    return watching({ id, answer: () => now }, async ({ page, pass }) => {
      const keys = () => ['data-send-it', 'data-website'].map((one) => !page.root.ownerDocument.querySelector(`.watch-foot button[${one}]`).hidden);
      assert.deepEqual(keys(), [false, false]);
      now = play('recording', FIRST, says(FIRST).slice(0, 2));
      await pass(4000);
      assert.deepEqual(keys(), [true, false], 'by itself it stood at the right, beside the room Save keeps');
      now = play('ready', FIRST, says(FIRST));
      await pass(6000);
      assert.deepEqual(keys(), [true, true]);
    });
  });

  it('says a reel deleted while a friend watched it has gone, where the words of its scenes were', () => {
    let now = play('recording', FIRST, says(FIRST).slice(0, 2));
    return watching({ id, answer: () => now }, async ({ page, pass }) => {
      page.start();
      await pass(1000);
      now = { state: 'gone' };
      await pass(20_000);
      const shown = page.words.children.filter((line) => line.classList.contains('on')).map((line) => line.textContent);
      assert.deepEqual(shown, ['This reel has gone: whoever made it has deleted it.']);
      assert.equal(page.player, null, 'and nothing plays it');
    });
  });
});
