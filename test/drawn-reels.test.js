// The website's drawn reels: what is kept in reels/<name>/reel.json is what its program draws (reels/<name>/draw.mjs, scripts/drawn-reels.mjs).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { drawnReel, drawnReels } from '../scripts/drawn-reels.mjs';
import { GAP_MS, MIN_SCENE_MS } from '../src/timing.js';

describe('a drawn reel on the website', () => {
  for (const name of drawnReels()) {
    it(`${name} is what its program draws, as long as each line takes to read (npm run drawn-reels)`, async () => {
      const kept = JSON.parse(readFileSync(new URL(`../reels/${name}/reel.json`, import.meta.url), 'utf8')), drawn = await drawnReel(name), { title, film } = await import(`../reels/${name}/draw.mjs`);
      kept.scenes.forEach((scene, i) => assert.ok(JSON.stringify(scene) === JSON.stringify(drawn.scenes[i]), `scene ${i + 1} is out of date: run npm run drawn-reels -- ${name}`));
      assert.ok(kept.scenes.every(({ picture }) => picture.type === 'drawn'), 'and every scene of it is drawn');
      assert.equal(kept.scenes.filter(({ picture }) => picture.title).length, title === null ? 0 : 1, 'with words over the first alone');
      const { clips } = JSON.parse(readFileSync(new URL(`../reels/${name}/audio/manifest.json`, import.meta.url), 'utf8'));
      const lasts = (seconds) => (film ? Math.max(MIN_SCENE_MS, seconds * 1000) + GAP_MS : seconds * 1000) / 1000;   // a film moves on through the pause after its line
      for (const { say, picture } of kept.scenes) assert.equal(picture.seconds, lasts(clips.find(({ text }) => text === say).seconds), `its picture moves for as long as "${say}" is read: with nothing said it was over in six seconds, and stood still`);
    });
  }
  it('there are some', () => assert.ok(drawnReels().length > 0));
});
