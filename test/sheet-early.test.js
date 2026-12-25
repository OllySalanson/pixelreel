// Every scene of a reel, under it and on paper (site/js/sheet.js), played by the real page (watched.js).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fakeContext } from './fake-canvas.js';
import { watching } from './watched.js';

const id = 'printedwhileitismadeyes', BASE = 'https://reels.example';
const scenes = (second) => ['OLD1', second, 'OLD3', 'OLD4'].map((text, i) => ({ title: `S${i}`, caption: `Line ${i}.`, say: `This is line ${i} of it.`, picture: { type: 'big', text } }));
const play = (state, second, n) => ({ state, title: 'Tea', reel: { format: 'pixelreel/1', title: 'Tea', scenes: scenes(second) },
  clips: scenes(second).slice(0, n).map(({ say }, i) => ({ text: say, file: `${BASE}/r/${id}/audio/c${i}.mp3`, seconds: 4 })), ...(state === 'recording' ? { playable: true, lines: 4, recorded: n } : {}) });

describe('the scenes under a reel', () => {
  // a reader of the code, 25 Dec 2026: the reel said £54 by then, and the paper £45, until the page was loaded again
  it('are drawn again once it is whole, with a picture that was put right while its last lines were read', async () => {
    let now = play('recording', 'OLD2', 3);
    await watching({ id, answer: () => now }, async ({ page, pass }) => {
      const { document } = globalThis, make = document.createElement.bind(document), drawn = [];
      document.createElement = (tag) => { const el = make(tag); if (tag === 'canvas') { const g = fakeContext(); drawn.push(g); el.getContext = () => g; } return el; };
      const { startSheet } = await import('../site/js/sheet.js'), shows = () => drawn.slice(-4).map((g) => g.texts.map(({ str }) => str).filter((words) => /OLD|NEW/.test(words)).join(''));
      startSheet();
      assert.deepEqual(shows(), ['OLD1', 'OLD2', 'OLD3', 'OLD4']);
      page.start();
      await pass(1000);
      now = play('ready', 'NEW2', 4);
      await pass(2500);
      assert.deepEqual(shows(), ['OLD1', 'NEW2', 'OLD3', 'OLD4']);
    });
  });
});
