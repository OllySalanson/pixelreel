import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { frameLayout, MADE_WITH, NAME_MS, renderVideo } from '../scripts/video.mjs';
import { findFfmpeg } from '../scripts/voices.mjs';
import { UPRIGHT_SIZE, VIDEO_SIZE, videoWith } from '../service/reels.mjs';
import { WINDUP_S } from '../site/js/windup.js';
import { ASK_YOURS, drawName } from '../site/js/ending.js';
import { createKit } from '../src/kit.js';
import { GAP_MS, MIN_SCENE_MS } from '../src/timing.js';
import { LANGUAGES } from '../src/reel.js';

let ffmpeg = null;
try { ffmpeg = findFfmpeg(); } catch { /* the video tests skip */ }
const canvas = await import('@napi-rs/canvas').then(() => true, () => false);
const skip = (!ffmpeg && 'needs ffmpeg') || (!canvas && 'needs @napi-rs/canvas (npm install)');

/** What ffprobe says about a video's streams and length. */
function probe(file) {
  const ffprobe = ffmpeg.replace(/ffmpeg(\.exe)?$/, 'ffprobe$1');
  const run = spawnSync(ffprobe, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,color_range,color_space,color_transfer,color_primaries:format=duration', '-of', 'json', file], { encoding: 'utf8' });
  return JSON.parse(run.stdout);
}

/** What a film says of its colours, without which a player guesses (FILM_COLOURS in film-frame.mjs). */
const coloursOf = (stream) => [stream.color_primaries, stream.color_transfer, stream.color_space, stream.color_range], COLOURS_SAID = ['bt709', 'bt709', 'bt709', 'tv'];

describe('frameLayout', () => {
  it('puts the picture on top at a whole-number scale, and the caption under it', () => {
    assert.deepEqual(frameLayout(4), { width: 1280, height: 1080, picture: 720, band: 360, pad: 40 });
    assert.deepEqual(frameLayout(1), { width: 320, height: 270, picture: 180, band: 90, pad: 10 });
  });
});

describe('npm run video', { skip }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-video-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  const reel = join(dir, 'tea');
  mkdirSync(join(reel, 'audio'), { recursive: true });
  const said = 'The kettle sings.';
  writeFileSync(join(reel, 'reel.json'), JSON.stringify({
    format: 'pixelreel/1',
    title: 'Tea',
    scenes: [
      { title: 'Kettle', caption: 'Boil it.', say: said, picture: { type: 'big', text: 'BOIL' } },
      { title: 'Cup', caption: 'Pour it.', transition: 'fade', captions: 'typewriter', picture: { type: 'icons', items: [{ icon: 'cup', label: 'Tea' }] } }
    ]
  }));
  // one second of tone stands in for a recording of the first scene
  spawnSync(ffmpeg, ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', '-ac', '1', join(reel, 'audio', 'kettle.mp3')]);
  writeFileSync(join(reel, 'audio', 'manifest.json'), JSON.stringify({ clips: [{ text: said, file: 'kettle.mp3', seconds: 1 }] }));

  const lasts = (2 * MIN_SCENE_MS + 2 * GAP_MS) / 1000;   // both scenes are shorter than the shortest scene

  /** Every frame of a video, each as its grey dots. */
  const framesOf = (file, size = 320 * 270) => {
    const run = spawnSync(ffmpeg, ['-loglevel', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 1 << 28 });
    return Array.from({ length: run.stdout.length / size }, (_, i) => run.stdout.subarray(i * size, (i + 1) * size));
  };
  /** How far apart two frames are: the mean difference of a dot, of 255. */
  const apart = (a, b) => a.reduce((sum, dot, i) => sum + Math.abs(dot - b[i]), 0) / a.length;

  it('draws the reel on the player clock, with its recordings, and says which scenes are silent', async () => {
    const out = join(dir, 'tea.mp4');
    const result = await renderVideo(reel, out, { fps: 4, scale: 1 });
    const seconds = lasts + NAME_MS / 1000;   // the reel, then what made it
    assert.deepEqual(result, { frames: Math.ceil(seconds * 4), seconds, silent: [2] });
    const info = probe(out);
    const video = info.streams.find((s) => s.codec_type === 'video'), audio = info.streams.find((s) => s.codec_type === 'audio');
    assert.deepEqual([video.codec_name, video.width, video.height, video.r_frame_rate], ['h264', 320, 270, '4/1']);
    assert.equal(audio?.codec_name, 'aac', 'the recording is in it');
    assert.ok(Math.abs(Number(info.format.duration) - seconds) < 0.5, `about ${seconds}s long, not ${info.format.duration}`);
  });

  it('is drawn the same by the service, in a program of its own', async () => {
    const out = join(dir, 'service.mp4'), told = [];
    await videoWith()(reel, out, (part) => told.push(part));
    const info = probe(out), video = info.streams.find((s) => s.codec_type === 'video');
    assert.deepEqual([video.codec_name, video.width, video.height, video.r_frame_rate], ['h264', VIDEO_SIZE.width, VIDEO_SIZE.height, '20/1']);
    assert.ok(Math.abs(Number(info.format.duration) - lasts - NAME_MS / 1000) < 0.5);
    assert.deepEqual(coloursOf(video), COLOURS_SAID, 'and says how its colours are to be read');
    assert.ok(told.length > 2 && told[0] === 0 && told.every((part, i) => !i || part > told[i - 1]), `it says how far it has got: ${told}`);
    await assert.rejects(videoWith()(join(dir, 'nowhere'), out), /There is no reel|no reel/i, 'and why it could not be');
  });

  it('is drawn for a phone held upright too, as long, and in the same program', async () => {
    const out = join(dir, 'upright.mp4');
    await videoWith()(reel, out, () => {}, { upright: true });
    const info = probe(out), video = info.streams.find((s) => s.codec_type === 'video');
    assert.deepEqual([video.codec_name, video.width, video.height, video.r_frame_rate], ['h264', UPRIGHT_SIZE.width, UPRIGHT_SIZE.height, '20/1']);
    assert.deepEqual(coloursOf(video), COLOURS_SAID);
    assert.ok(info.streams.some((s) => s.codec_type === 'audio'), 'with its recordings');
    assert.ok(Math.abs(Number(info.format.duration) - lasts - NAME_MS / 1000) < 0.5);
  });

  // a chat shows the first frame of a film until it is pressed: that was an empty sky, as everything in a scene comes on (24 Dec 2026)
  it('begins with its first scene as it ends, for the picture a chat shows of it, whichever way it is held', async () => {
    for (const upright of [false, true]) {
      const out = join(dir, `first-${upright}.mp4`);
      await renderVideo(reel, out, { fps: 4, scale: 1, upright });
      const frames = framesOf(out, 320 * (upright ? 568 : 270)), last = Math.floor((MIN_SCENE_MS / 1000) * 4) - 2;
      assert.ok(apart(frames[0], frames[1]) > 0.5, 'then the scene begins as it did');
      assert.ok(apart(frames[0], frames[last]) < apart(frames[1], frames[last]), `the first is as the scene ends: ${upright}`);
    }
  });

  it('leaves a little picture out of its words, which was drawn as an empty box', async () => {
    const made = [];
    for (const [cake, folder] of [['', 'without'], [' \u{1F382}', 'with']]) {
      const at = join(dir, folder); mkdirSync(at);
      writeFileSync(join(at, 'reel.json'), JSON.stringify({ format: 'pixelreel/1', title: `Nan${cake}`, scenes: [{ title: `Nan${cake}`, caption: `Happy birthday${cake}`, say: 'Happy birthday.', picture: { type: 'icons', items: [{ icon: 'cup', label: `Nan${cake}` }] } }] }));
      await renderVideo(at, join(dir, `${folder}.mp4`), { fps: 2, scale: 1, end: { name: `Cakes${cake}` } });
      made.push(framesOf(join(dir, `${folder}.mp4`)));
    }
    assert.ok(made[0].length > 0 && made[1].length === made[0].length && made[0].every((frame, i) => frame.equals(made[1][i])), 'every frame the same as without it');   // said in one line: a list of what differs in two films takes minutes
  });

  it('says what made it after the reel, never over it, and not at all when told not to', async () => {
    const files = { named: join(dir, 'named.mp4'), plain: join(dir, 'plain.mp4'), french: join(dir, 'french.mp4') };
    await renderVideo(reel, files.named, { fps: 4, scale: 1 });
    const plain = await renderVideo(reel, files.plain, { fps: 4, scale: 1, named: false });
    await renderVideo(reel, files.french, { fps: 4, scale: 1, language: 'french' });
    assert.equal(plain.seconds, lasts, 'the reel alone');
    const [named, bare, french] = [files.named, files.plain, files.french].map((file) => framesOf(file)), of = Math.ceil(lasts * 4);
    // ffmpeg may leave off the last frame or so, as it stops with the sound
    assert.ok(bare.length >= of - 1 && bare.length <= of, `${bare.length} frames of ${of}`);
    assert.ok(named.length > of + 4, 'over a second of its end');
    bare.forEach((frame, i) => assert.ok(apart(frame, named[i]) < 2, `frame ${i + 1} is the reel's own`));
    const end = named.slice(of);
    for (const frame of end) {
      assert.ok(apart(frame, bare.at(-1)) > 20, 'its end is a picture of its own');
      assert.ok(apart(frame, end[0]) < 2, 'and stands still');
    }
    assert.ok(apart(french.at(-1), end.at(-1)) > 0.5, 'in the language the reel is in');
  });

  it('shows who made it and none of its words before Play, where the reel is about somebody\'s own trouble', async () => {
    for (const upright of [false, true]) {
      const size = 320 * (upright ? 568 : 270), [ours, theirs] = [join(dir, `trouble-${upright}.mp4`), join(dir, `ordinary-${upright}.mp4`)];
      await renderVideo(reel, ours, { fps: 4, scale: 1, upright, still: true });
      await renderVideo(reel, theirs, { fps: 4, scale: 1, upright });
      const [quiet, plain] = [framesOf(ours, size), framesOf(theirs, size)];
      assert.ok(apart(quiet[0], quiet.at(-1)) < 2, `the picture a chat shows is its end, who made it: ${upright}`);
      assert.ok(apart(quiet[0], plain[0]) > 5, `and never its first scene: ${upright}`);
      for (const at of [1, 2, 6, 12]) assert.ok(apart(quiet[at], plain[at]) < 2, `then it begins as any other does, frame ${at + 1}: ${upright}`);
    }
  });

  it('ends an upright scene that faded in with the colours over it that are its own', async () => {
    const at = join(dir, 'strip'); mkdirSync(at);
    const scenes = (transition) => ['night', 'park', 'night'].map((place, i) => ({ title: `Scene ${i + 1}`, caption: 'Here.', say: 'Here.', ...(i ? { transition } : {}), picture: { type: 'stage', place, things: [{ id: 'cup', is: 'cup', spot: 'middle' }], moves: [{ do: 'mark', on: 'cup', with: 'star' }] } }));
    const made = [];
    for (const transition of ['fade', 'cut']) {
      writeFileSync(join(at, 'reel.json'), JSON.stringify({ format: 'pixelreel/1', title: 'Strip', scenes: scenes(transition) }));
      await renderVideo(at, join(dir, `${transition}.mp4`), { fps: 8, scale: 1, upright: true });
      made.push(framesOf(join(dir, `${transition}.mp4`), 320 * 568));
    }
    const each = Math.round(((MIN_SCENE_MS + GAP_MS) / 1000) * 8), strip = (frame) => frame.subarray(0, 320 * 12), mean = (dots) => dots.reduce((sum, dot) => sum + dot, 0) / dots.length;
    for (const scene of [1, 2]) assert.ok(Math.abs(mean(strip(made[0][each * (scene + 1) - 4])) - mean(strip(made[1][each * (scene + 1) - 4]))) < 0.5, `scene ${scene + 1}: ${[0, 1].map((n) => mean(strip(made[n][each * (scene + 1) - 4])))}`);
  });

  it('ends with nobody smiling, where the reel is about somebody\'s own trouble', async () => {
    const drawn = (how) => {
      const layout = frameLayout(320), canvas = createCanvas(320, layout.height), g = canvas.getContext('2d'), sprites = [], words = [];
      const px = new Proxy(createKit(g, {}), { get: (kit, name) => (name === 'sprite' ? (...of) => sprites.push(of) : name === 'text' ? (word) => words.push(word) : typeof kit[name] === 'function' ? kit[name].bind(kit) : kit[name]) });
      drawName(g, px, layout, 1, 'english', how);
      return { sprites: sprites.length, words };
    };
    const { createCanvas } = await import('@napi-rs/canvas');
    assert.deepEqual([drawn({}), drawn({ still: true })], [{ sprites: 1, words: [MADE_WITH.english, 'Pixel Reel'] }, { sprites: 0, words: [MADE_WITH.english, 'Pixel Reel'] }]);
  });

  it('ends with its maker\'s own name and logo in place of ours, through the service\'s own worker, or just ends where they gave none', async () => {
    const own = join(dir, 'own'), size = 320 * 270, { createCanvas } = await import('@napi-rs/canvas');
    mkdirSync(own);
    writeFileSync(join(own, 'reel.json'), JSON.stringify({ format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'Kettle', caption: 'Boil it.', picture: { type: 'big', text: 'BOIL' } }] }));
    const logo = createCanvas(120, 60), g = logo.getContext('2d');
    g.fillStyle = '#b3261e';
    g.fillRect(0, 0, 120, 60);
    writeFileSync(join(own, 'end.png'), logo.toBuffer('image/png'));
    const made = async (name, end) => { const out = join(dir, `${name}.mp4`); await videoWith()(own, out, () => {}, { end }); return out; };
    const last = (file) => {
      const run = spawnSync(ffmpeg, ['-loglevel', 'error', '-sseof', '-0.5', '-i', file, '-frames:v', '1', '-vf', 'scale=320:270', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 1 << 28 });
      assert.equal(run.stdout.length, size);
      return run.stdout;
    };
    const ours = await made('ours', null), theirs = await made('theirs', { name: 'Mill Lane', web: 'mill.example', logo: true }), nothing = await made('nothing', {});
    const [a, b, c] = [ours, theirs, nothing].map(last), bright = (frame, from, to) => frame.subarray(from * 320, to * 320).filter((dot) => dot > 200).length;
    assert.ok(apart(a, b) > 2, 'a picture of its own, not ours');
    assert.ok(bright(b, 0, 180) > bright(a, 0, 180), 'with the white card its logo stands on');
    assert.ok(apart(b, c) > 5, 'and the reel\'s last scene is what one with nothing given ends on');
    const long = (file) => Number(probe(file).format.duration);
    assert.ok(Math.abs(long(ours) - long(theirs)) < 0.3 && long(ours) - long(nothing) > NAME_MS / 1000 - 0.5, 'as long as ours is, and no longer than the reel where nothing was given');
  });

  it('winds the story back on to its reel over its name, for one that may be played with, and never for a sad one', async () => {
    const plain = join(dir, 'plain.mp4'), wound = join(dir, 'wound.mp4'), sorry = join(dir, 'sorry');
    await renderVideo(reel, plain, { fps: 4, scale: 1 });
    const { seconds } = await renderVideo(reel, wound, { fps: 4, scale: 1, wound: true });
    assert.ok(Math.abs(seconds - lasts - WINDUP_S - NAME_MS / 1000) < 0.01, 'the name stands as long as it did, after');
    const was = framesOf(plain), now = framesOf(wound), of = Math.ceil(lasts * 4), moving = now.slice(of, of + Math.floor(WINDUP_S * 4));
    for (let i = 0; i < of; i++) assert.ok(apart(was[i], now[i]) < 1, `the reel itself is the same at ${i / 4} seconds`);
    assert.ok(moving.slice(1).filter((frame, i) => apart(frame, moving[i]) > 0.5).length >= moving.length / 2, 'it moves');
    assert.ok(apart(was.at(-1), now.at(-1)) < 1, 'and ends as it did');
    mkdirSync(sorry);
    writeFileSync(join(sorry, 'reel.json'), JSON.stringify({ format: 'pixelreel/1', title: 'When a pet dies', scenes: [{ title: 'Sorry', caption: 'It is sad.' }] }));
    assert.equal((await renderVideo(sorry, join(dir, 'sorry.mp4'), { fps: 2, scale: 1, wound: true })).seconds, (await renderVideo(sorry, join(dir, 'sorry.mp4'), { fps: 2, scale: 1 })).seconds);
  });

  it('has the words for its end in every language a reel can be in', () => {
    for (const words of [MADE_WITH, ASK_YOURS]) assert.deepEqual(Object.keys(words).sort(), [...LANGUAGES].sort());
  });

  it('says at its end what to ask for and that it is free, each on a line that fits, clear of an app\'s own bar, and neither after a reel about somebody\'s own trouble', async () => {
    const { createCanvas, GlobalFonts } = await import('@napi-rs/canvas'), { uprightLayout } = await import('../scripts/upright.mjs');
    GlobalFonts.registerFromPath(join(import.meta.dirname, '..', 'fonts', 'orange-kid.woff2'), 'Orange Kid');
    const linesOf = (layout, language, how) => {
      const g = createCanvas(layout.width, layout.height).getContext('2d'), fill = g.fillText.bind(g), lines = [];
      g.fillText = (text, x, y) => { const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down, width } = g.measureText(text); if (y > layout.picture) lines.push({ text, width, top: y - up, foot: y + down }); fill(text, x, y); };
      drawName(g, createKit(g, {}), layout, layout.width / 320, language, how);
      return lines;
    };
    for (const layout of [frameLayout(4), uprightLayout(3).end]) for (const language of LANGUAGES) {
      const [ask, free] = ASK_YOURS[language], lines = linesOf(layout, language);
      assert.deepEqual(lines.map(({ text }) => text), [ask, 'pixelreel.pro', free]);
      const foot = layout.height > layout.width ? layout.height * 0.88 : layout.height;
      lines.forEach((line, i) => assert.ok(line.width <= layout.width * 0.93 && line.top > (lines[i - 1]?.foot ?? layout.picture) && line.foot < foot, `${language}: ${JSON.stringify(line)}`));
      assert.deepEqual(linesOf(layout, language, { still: true }).map(({ text }) => text), ['pixelreel.pro']);
    }
  });

  it('makes a silent video of a reel with no recordings', async () => {
    const quiet = join(dir, 'quiet');
    mkdirSync(quiet);
    writeFileSync(join(quiet, 'reel.json'), JSON.stringify({ format: 'pixelreel/1', title: 'Hush', scenes: [{ title: 'Hush', caption: 'Shh.' }] }));
    const out = join(dir, 'quiet.mp4');
    assert.deepEqual((await renderVideo(quiet, out, { fps: 2, scale: 1 })).silent, [1]);
    assert.deepEqual(probe(out).streams.map((s) => s.codec_type), ['video']);
  });

  it('says what is wrong with a broken reel instead of making a video', async () => {
    const broken = join(dir, 'broken');
    mkdirSync(broken);
    writeFileSync(join(broken, 'reel.json'), JSON.stringify({ format: 'pixelreel/1', title: 'T', scenes: [{ title: 'A' }] }));
    const said = [];
    await assert.rejects(renderVideo(broken, join(dir, 'broken.mp4'), { fps: 2, scale: 1, log: (line) => said.push(line) }), (err) => err.problems?.includes('scene 1: needs a caption'));
    assert.deepEqual(said, [], 'not "Drawing broken..." first, as if it had begun');
  });
});
