// Every narrator is as loud as the next (scripts/loudness.mjs), as it is recorded and in the reels the site has of its own.
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { levelled, LOUD, loudnessOf } from '../scripts/loudness.mjs';

const REELS = join(dirname(fileURLToPath(import.meta.url)), '..', 'reels');
const ffmpeg = spawnSync('ffmpeg', ['-version']).status === 0 ? 'ffmpeg' : null;

describe('how loud a recording is', { skip: !ffmpeg && 'needs ffmpeg' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-loudness-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  const make = (name, source, more = []) => { const file = join(dir, name); assert.equal(spawnSync(ffmpeg, ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', source, ...more, file]).status, 0); return file; };

  it('is about the same for a quiet voice and a loud one, once each is levelled', async () => {
    for (const [name, volume] of [['quiet', 0.03], ['loud', 0.9]]) {
      const file = make(`${name}.wav`, `sine=frequency=300:duration=3,volume=${volume}`), now = await loudnessOf(ffmpeg, file);
      assert.ok(Math.abs(now - LOUD) > 3, `${name} starts at ${now}`);
      const out = join(dir, `${name}-level.wav`);
      assert.equal(spawnSync(ffmpeg, ['-loglevel', 'error', '-y', '-i', file, '-af', levelled(now), out]).status, 0);
      const then = await loudnessOf(ffmpeg, out);
      assert.ok(Math.abs(then - LOUD) < 1, `${name} comes to ${then}`);
    }
  });
  it('is left alone where it is near enough, silent, or cannot be read', async () => {
    assert.equal(levelled(LOUD + 0.6), null);
    assert.equal(levelled(await loudnessOf(ffmpeg, make('nothing.wav', 'anullsrc=r=16000:cl=mono', ['-t', '1']))), null);
    assert.equal(levelled(await loudnessOf(ffmpeg, join(dir, 'missing.wav'))), null);
  });
  it('is within three decibels of the rest in every reel of the site, and every narrator to choose from', async () => {
    const files = readdirSync(REELS).filter((name) => existsSync(join(REELS, name, 'audio'))).map((name) => join(REELS, name, 'audio')).flatMap((audio) => readdirSync(audio).filter((f) => f.endsWith('.mp3')).slice(0, 1).map((f) => join(audio, f)));
    assert.ok(files.length > 20);
    const off = [];
    for (let i = 0; i < files.length; i += 8) {
      await Promise.all(files.slice(i, i + 8).map(async (file) => { const loud = await loudnessOf(ffmpeg, file); if (!(Math.abs(loud - LOUD) <= 3)) off.push(`${file.slice(REELS.length + 1)}: ${loud}`); }));
    }
    assert.deepEqual(off, []);
  });
});
