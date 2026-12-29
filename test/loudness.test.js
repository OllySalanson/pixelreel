// Every narrator is as loud as the next (scripts/loudness.mjs), as it is recorded, and where it was recorded before.
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { levelled, LOUD, loudnessOf } from '../scripts/loudness.mjs';
import { speechIn } from '../scripts/heard.mjs';
import { audioSeconds, clipFile, main as record } from '../scripts/voices.mjs';
import { staticFile } from '../service/static.mjs';

const ffmpeg = spawnSync('ffmpeg', ['-version']).status === 0 ? 'ffmpeg' : null;
const REELS = join(dirname(fileURLToPath(import.meta.url)), '..', 'reels');

describe('how loud a recording is', { skip: !ffmpeg && 'needs ffmpeg' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-loudness-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  const make = (name, source, more = []) => { const file = join(dir, name); assert.equal(spawnSync(ffmpeg, ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', source, ...more, file]).status, 0); return file; };

  it('is about the same for a quiet voice and a loud one, once each is levelled', async () => {
    for (const [name, volume] of [['quiet', 0.3], ['loud', 6]]) {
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
  it('is waited for only so long, and half of it is never taken for the whole', { skip: process.platform === 'win32' && 'its stand-in is a shell script' }, async () => {
    const stuck = join(dir, 'stuck');   // an ffmpeg that gives half a second of sound and says no more
    writeFileSync(stuck, `#!/bin/sh\n"${ffmpeg}" -v error -f lavfi -i sine=frequency=300:duration=0.5 -ar 8000 -f s16le -\nexec sleep 30\n`);
    chmodSync(stuck, 0o755);
    const began = Date.now(), [loud, speech, read] = await Promise.all([loudnessOf(stuck, 'a.wav', 1500), speechIn(stuck, 'a.wav', 1500), audioSeconds(stuck, 'a.wav', 1500).catch((err) => err.message)]);
    assert.deepEqual([loud, speech, read], [null, null, 'ffmpeg could not read a.wav: it did not end by itself']);
    assert.ok(Date.now() - began < 20_000);
  });
  it('is brought to the rest where it was recorded before, not read again, and only once the new lines are read', async () => {
    const reel = join(dir, 'reel'), audio = join(reel, 'audio'), peter = { engine: 'pocket', voice: 'peter_yearsley' }, before = clipFile('One.', peter, null);
    mkdirSync(audio, { recursive: true });
    writeFileSync(join(reel, 'reel.json'), JSON.stringify({ format: 'pixelreel/1', title: 'T', scenes: [{ title: 'A', caption: 'One.', say: 'One.' }, { title: 'B', caption: 'Two.', say: 'Two.' }] }));
    renameSync(make('one.mp3', 'sine=frequency=300:duration=2,volume=0.3', ['-b:a', '48k']), join(audio, before));
    writeFileSync(join(audio, 'manifest.json'), JSON.stringify({ ...peter, clips: [{ text: 'One.', file: before, seconds: 2 }] }));
    const manifest = () => JSON.parse(readFileSync(join(audio, 'manifest.json'), 'utf8')).clips;

    await assert.rejects(record([reel], { log: () => {}, speaker: async () => { throw new Error('no voice'); } }), /no voice/);
    assert.deepEqual(manifest(), [{ text: 'One.', file: before, seconds: 2 }], 'where the reading fails, the old one still plays');
    assert.ok(existsSync(join(audio, before)));

    const read = [], told = [];
    const speaker = async (lines, _settings, _threads, onWav) => {
      for (const { text, wav } of lines) { read.push(text); renameSync(make('two.wav', 'sine=frequency=300:duration=1,volume=0.3'), wav); await onWav(wav, 1); }
    };
    await record([reel], { log: () => {}, onClip: (clip) => told.push([clip.text, readdirSync(audio).includes(before)]), speaker });
    assert.deepEqual([read, told], [['Two.'], [['Two.', true]]]);
    assert.deepEqual(manifest().map((c) => [c.text, c.seconds]), [['One.', 2], ['Two.', 1]]);
    assert.deepEqual(readdirSync(audio).filter((f) => f.endsWith('.mp3')).sort(), manifest().map((c) => c.file).sort(), 'and the quiet one is cleared away');
    for (const { file } of manifest()) assert.ok(Math.abs((await loudnessOf(ffmpeg, join(audio, file))) - LOUD) < 1.5, file);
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

describe('a page that was open as the louder recordings went live', () => {
  it('is given the same line as it is now, by the name it had before', () => {
    const REEL = 'pension-letter', at = (name) => staticFile(`/reels/${REEL}/audio/${name}`);
    const { clips, ...by } = JSON.parse(readFileSync(join(REELS, REEL, 'audio', 'manifest.json'), 'utf8'));
    for (const { text, file } of clips) {
      const before = clipFile(text, by, null);
      assert.notEqual(before, file);
      assert.equal(at(before)?.tag, at(file).tag, text);
      assert.equal(at(before).type, 'audio/mpeg');
    }
    assert.equal(at('0123456789abcdef.mp3'), null, 'any other name is still not there');
    assert.equal(staticFile(`/reels/offside-rule/audio/${clipFile(clips[0].text, by, null)}`), null, 'nor is one of another film');
    assert.equal(staticFile('/reels/no-such-film/audio/0123456789abcdef.mp3'), null);
  });
});
