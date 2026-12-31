import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { after, describe, it } from 'node:test';
import { checkReel } from '../scripts/check-reel.mjs';
import { parseScript, plainWords, reelSource } from '../scripts/from-script.mjs';
import { createReel, readScript, titleFromName } from '../scripts/new-reel.mjs';
import { clipFile, ENGINES, findFfmpeg, main as recordVoices, narrator, noVoiceIn, planClips, POCKET_LANGUAGES, reelDir, speak, SPEECHIFY_LANGUAGE, SPEECHIFY_SPEECH, SpeechifyError, SpeechifyTurns, speakSpeechify, SPEECHIFY_LINE_MS, SPEECHIFY_REEL_MS } from '../scripts/voices.mjs';
import { NARRATORS, recordWith } from '../service/reels.mjs';
import { normalizeReel } from '../src/reel.js';
import { toneWav } from './tone.js';

describe('npm run new', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-test-'));
  after(() => rmSync(dir, { recursive: true, force: true }));

  it('makes a reel that loads and validates', async () => {
    const { file } = createReel('my-first-reel', { reelsDir: dir });
    const reel = normalizeReel((await import(pathToFileURL(file).href)).default);
    assert.equal(reel.title, 'My first reel');
    assert.ok(reel.scenes.length >= 1);
    assert.match(readFileSync(file, 'utf8'), /^\/\/ My first reel\n/);
    assert.deepEqual(JSON.parse(readFileSync(join(dir, 'my-first-reel', 'audio', 'manifest.json'), 'utf8')), { clips: [] });
  });

  it('keeps an awkward title safe inside the file', async () => {
    const { file } = createReel('quotes', { reelsDir: dir, title: "It's a \\ test" });
    const reel = normalizeReel((await import(pathToFileURL(file).href)).default);
    assert.equal(reel.title, "It's a \\ test");
  });

  it('refuses bad or taken names', () => {
    assert.throws(() => createReel('../escape', { reelsDir: dir }), /not a usable reel name/);
    assert.throws(() => createReel(undefined, { reelsDir: dir }), { message: 'Which reel? Give it a name of lowercase letters, digits and dashes, for example: npm run new my-reel' });
    assert.throws(() => createReel('my-first-reel', { reelsDir: dir }), /already exists/);
  });

  it('titles a reel from its name', () => {
    assert.equal(titleFromName('a-b-c'), 'A b c');
  });

  it('makes a reel from a Markdown script', async () => {
    const { file, warnings } = createReel('from-notes', { reelsDir: dir, script: SCRIPT, from: 'notes.md' });
    assert.deepEqual(warnings, []);
    const text = readFileSync(file, 'utf8');
    assert.match(text, /^\/\/ Tea, explained\n\/\/ Made with npm run new from notes\.md\.\n/);
    const reel = normalizeReel((await import(pathToFileURL(file).href)).default);
    assert.deepEqual(reel.scenes.map((s) => s.title), ['Tea, explained', 'Picking', 'Brewing', 'The kettle chat', 'Questions?']);
  });

  it('will not make a reel from a script with no scenes', () => {
    assert.throws(() => createReel('empty-script', { reelsDir: dir, script: 'just words' }), /no scenes/);
  });

  it('says plainly when the script it is given is not there', () => {
    assert.equal(readScript(undefined), undefined);
    assert.throws(() => readScript(join(dir, 'missing.md')), { message: `There is no file ${join(dir, 'missing.md')} to make the reel from. Check its name, or give its full path.` });
    assert.throws(() => readScript(dir), { message: `${dir} is a folder. Give the Markdown file in it to make the reel from.` });
  });
});

const SCRIPT = `# Tea, explained

How a leaf becomes a cup, in four short scenes.

## Picking

Only the top two leaves and a bud are picked.

> First, the picking. Only the top two leaves and a bud are taken from each bush.

- Two leaves
- One **bud**
- No [stalks](https://example.com/stalks)

## Brewing

\`\`\`sh
kettle --boil
steep --minutes 3
\`\`\`

## The kettle chat

\`\`\`chat
Kettle: Ready when you are.
You: Born ready.
\`\`\`

## Questions?
`;

describe('reels from a script', () => {
  const { reel, warnings } = parseScript(SCRIPT);

  it('opens with a title scene, said over the intro', () => {
    assert.equal(reel.title, 'Tea, explained');
    assert.deepEqual(reel.scenes[0], {
      title: 'Tea, explained',
      caption: 'How a leaf becomes a cup, in four short scenes.',
      say: 'How a leaf becomes a cup, in four short scenes.',
      picture: { type: 'title', text: 'Tea, explained', sub: 'How a leaf becomes a cup, in four short scenes.' }
    });
    assert.deepEqual(warnings, []);
  });

  it('turns paragraphs, quotes, lists and code blocks into captions, narration and pictures', () => {
    const [, picking, brewing, chat, questions] = reel.scenes;
    assert.equal(picking.caption, 'Only the top two leaves and a bud are picked.');
    assert.equal(picking.say, 'First, the picking. Only the top two leaves and a bud are taken from each bush.');
    assert.deepEqual(picking.picture, { type: 'list', items: ['Two leaves', 'One bud', 'No stalks'] });
    assert.deepEqual(brewing.picture, { type: 'terminal', lines: ['$ kettle --boil', '$ steep --minutes 3'] });
    assert.equal(brewing.say, 'Brewing.');
    assert.deepEqual(chat.picture.messages, [{ from: 'Kettle', text: 'Ready when you are.' }, { from: 'You', text: 'Born ready.' }]);
    assert.deepEqual(questions.picture, { type: 'big', text: 'Questions?' });
  });

  it('reads release notes as they come', () => {
    const notes = parseScript([
      '## What\'s Changed', '* Dark mode by @sam in https://github.com/o/r/pull/12', '* Faster start', '',
      '## New Contributors', '* @kim made their first contribution in https://github.com/o/r/pull/13', '',
      '**Full Changelog**: https://github.com/o/r/compare/v1...v2'
    ].join('\n'), { title: 'Version 2' });
    assert.equal(notes.reel.title, 'Version 2');
    assert.deepEqual(notes.reel.scenes[0].picture, { type: 'title', text: 'Version 2' }, 'an opening title card');
    assert.deepEqual(notes.reel.scenes[1].picture.items, ['Dark mode', 'Faster start']);
    assert.equal(notes.reel.scenes[1].say, "What's Changed. Dark mode. Faster start.");
    assert.equal(notes.reel.scenes[1].caption, "What's Changed");
    assert.deepEqual(notes.reel.scenes[2].picture.items, ['kim made their first contribution']);
    assert.equal(notes.reel.scenes[2].caption, 'New Contributors', 'the bare "Full Changelog" link is left out');
    assert.doesNotThrow(() => normalizeReel(notes.reel));
  });

  it('loses no change from a release, however its notes are laid out', () => {
    // the shapes of Requests 2.34.0 and 2.34.2, Prettier 3.10.3 and Flask 3.1.3: each lost its list of changes (23 Dec 2026)
    const said = (lines) => parseScript(lines.join('\n'), { title: 'New' }).reel.scenes.slice(1).map((s) => [s.title, s.say]);
    assert.deepEqual(said(['2.34.0 (2026-05-11)', '-------------------', '', '**Announcements**', '- Types are now', '  built in. (#7272)', '', '**Bugfixes**', '- No more loops. (#7328)', '- Slashes are kept. (#7315, #7316 by @kim)', '', '## New Contributors', '* @kim made their first contribution in https://github.com/o/r/pull/1']), [
      ['Announcements', 'Announcements. Types are now built in.'],
      ['Bugfixes', 'Bugfixes. No more loops. Slashes are kept.'],
      ['New Contributors', 'New Contributors. kim made their first contribution.']
    ], 'a line in bold is a heading, a wrapped line is one, and no number or row of dashes is read out');
    assert.deepEqual(said(['2.34.2 (2026-05-14)', '-------------------', '- Headers are a `Mapping` again. (#7441)', '', '**Full Changelog**: https://github.com/o/r/x']), [['What changed', 'What changed. Headers are a Mapping again.']]);
    assert.deepEqual(said(['- Fix a semicolon ([#20716](https://x.y/1) by [@sam](https://x.y/sam))', '', '🔗 [Changelog](https://x.y/log)']), [['What changed', 'What changed. Fix a semicolon.']], 'and a line that is only a link does not take its place');
    const { reel: flask } = parseScript('A security release.\n\n- The session is marked as read. GHSA-68rp-wp8r-4726', { title: 'Flask' });
    assert.deepEqual(flask.scenes.map((s) => s.say), ['A security release.', 'What changed. The session is marked as read.']);
    const { reel: two, warnings: none } = parseScript('## Improvements\nQuicker.\n```js\nlet a = 1;\n```\n- One\n- Two');
    assert.deepEqual([two.scenes.map((s) => [s.title, s.picture.type, s.say]), none], [[['Improvements', 'code', 'Quicker.'], ['Improvements', 'list', 'Improvements. One. Two.']], []], 'a list under another picture has a scene of its own');
  });

  it('keeps an ordinary heading, a year and words in bold as they are', () => {
    const { reel: r } = parseScript('## 1984\nA **bold** book.\n\n**Note** the date.\n\n---\n\n## Prices (from 2)\nTwo (or more) pounds.');
    assert.deepEqual(r.scenes.map((s) => [s.title, s.say]), [['1984', 'A bold book. Note the date.'], ['Prices (from 2)', 'Two (or more) pounds.']]);
  });

  it('stops at a script nobody would sit through, unless told to go on', () => {
    const dir = mkdtempSync(join(tmpdir(), 'pixelreel-long-'));
    const script = Array.from({ length: 12 }, (_, i) => `## Part ${i}\n${'word '.repeat(100)}`).join('\n');
    assert.throws(() => createReel('long', { reelsDir: dir, script }), { message: 'Read out, this script is about 8 minutes long, and nobody watches a reel past three. Cut it to what matters most, or add --long to make it as it is.' });
    assert.doesNotThrow(() => createReel('long', { reelsDir: dir, script, long: true }), 'and it left nothing behind to be in the way');
    rmSync(dir, { recursive: true, force: true });
  });

  it('numbers ordered lists, titles code and says what it left out', () => {
    const { reel: r, warnings: w } = parseScript('- stray\n## Steps\n1. One\n2. Two\n```js reel.js\nlet a = 1;\n```\n## Code\n```py\nprint(1)\n```\n```sh\nls\n```');
    assert.deepEqual(r.scenes[0].picture, { type: 'list', items: ['stray'] });
    assert.deepEqual(r.scenes[1].picture, { type: 'list', items: ['One', 'Two'], numbered: true });
    assert.deepEqual(r.scenes[2].picture, { type: 'code', title: 'example.py', lines: ['print(1)'] });
    assert.deepEqual(w, ['scene "Steps" has more than one picture; it shows the first',
      'scene "Code" has more than one picture; it shows the first']);
  });

  it('cleans links, credits, addresses and emphasis out of the words', () => {
    assert.equal(plainWords('See [the docs](https://x.y) or https://x.y/z, **now** by @someone in https://x.y/1'), 'See the docs or now');
    assert.equal(plainWords('An _emphasised_ word and a `code` word'), 'An emphasised word and a code word');
  });

  it('writes tidy JavaScript that loads back as the same reel', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'pixelreel-src-')), 'reel.js');
    writeFileSync(file, reelSource(reel, { from: 'notes.md' }));
    const back = (await import(pathToFileURL(file).href)).default;
    assert.deepEqual(back, reel);
    const text = readFileSync(file, 'utf8');
    assert.match(text, /\n {6}picture: \{ type: 'big', text: 'Questions\?' \}\n/);
    assert.match(reelSource({ title: "It's", scenes: [] }), /title: "It's"/, 'apostrophes read naturally');
    assert.ok(text.split('\n').every((l) => l.length <= 120), 'no line runs off the screen');
    rmSync(dirname(file), { recursive: true, force: true });
  });
});

describe('which reel a tool is given', () => {
  it('finds a reel by its name, its folder or its file', () => {
    const dir = fileURLToPath(new URL('../reels/volcano', import.meta.url));
    assert.equal(reelDir('volcano'), dir);
    assert.equal(reelDir(join(dir, 'reel.json')), dir);
  });

  it('says which command to give a name to, and which reels there are', () => {
    assert.throws(() => reelDir(undefined, 'page'), { message: 'Which reel? For example: npm run page what-is-pixelreel' });
    assert.throws(() => reelDir('no-such-reel', 'video'), (err) => {
      assert.match(err.message, /^There is no reel called "no-such-reel" in reels\/\. The reels there are: [a-z0-9-]+(, [a-z0-9-]+)*\. To start one: npm run new no-such-reel$/);
      assert.match(err.message, /\bvolcano\b/);
      return true;
    });
    assert.throws(() => reelDir(fileURLToPath(new URL('../README.md', import.meta.url))), /^Error: There is no reel\.js or reel\.json in .*README\.md\.$/);
  });
});

describe('npm run voices planning', () => {
  const settings = narrator({});
  const scenes = [{ say: 'One.' }, { say: 'Two.' }, { say: 'One.' }];

  it('names a clip after its words and its narrator', () => {
    assert.equal(clipFile('One.', settings), clipFile('One.', settings));
    assert.notEqual(clipFile('One.', settings), clipFile('One!', settings));
    assert.notEqual(clipFile('One.', settings), clipFile('One.', { ...settings, voice: 'stuart_bell' }));
    const kokoro = narrator({ engine: 'kokoro' });
    assert.notEqual(clipFile('One.', kokoro), clipFile('One.', { ...kokoro, voice: 'bf_emma' }));
    assert.notEqual(clipFile('One.', kokoro), clipFile('One.', { ...kokoro, speed: 1 }));
    assert.notEqual(clipFile('One.', settings), clipFile('One.', kokoro));
    assert.match(clipFile('One.', settings), /^[0-9a-f]{16}\.mp3$/);
  });

  it('knows Kokoro clips by the names they always had, so that a recorded reel is levelled and never read again', () => {
    const text = "Let's be honest. Nobody reads the docs. Not the read me, not the wiki, and definitely not the change log. So here's a cartoon instead.";
    assert.equal(clipFile(text, narrator({ engine: 'kokoro' }), null), 'bf8ee0fbe6f303d9.mp3', 'the showreel\'s first clip');
  });

  it('only levels what was recorded before every narrator was as loud as the next, and gives it a new name', () => {
    const before = clipFile('One.', settings, null), now = clipFile('One.', { ...settings, pace: 'natural' });
    assert.notEqual(before, now, 'a phone that has kept the quiet one asks for the new one');
    const manifest = { clips: [{ text: 'One.', file: before, seconds: 1.2 }] }, existing = [before, 'manifest.json'];
    const plan = planClips([{ say: 'One.' }, { say: 'Two.' }], settings, { manifest, existing });
    assert.deepEqual(plan.evener, [{ clip: { text: 'One.', file: now, seconds: 0 }, from: before, by: 1, seconds: 1.2 }]);
    assert.deepEqual([plan.todo.map((c) => c.text), plan.stale], [['Two.'], [before]]);
    const again = planClips([{ say: 'One.' }], settings, { manifest: { clips: [{ ...plan.clips[0], seconds: 1.2 }] }, existing: [now] });
    assert.deepEqual([again.evener, again.todo, again.stale], [[], [], []], 'and only once');
    assert.equal(planClips([{ say: 'One.' }], settings, { manifest, existing, all: true }).evener.length, 0, 'with --all it is read again');
  });

  it('records each distinct line once, the first time', () => {
    const { clips, todo, stale } = planClips(scenes, settings);
    assert.deepEqual(clips.map((c) => c.text), ['One.', 'Two.']);
    assert.equal(todo.length, 2);
    assert.deepEqual(stale, []);
  });

  it('keeps unchanged clips, records changed lines and drops unused files', () => {
    const one = clipFile('One.', settings), two = clipFile('Two.', settings);
    const manifest = { clips: [{ text: 'One.', file: one, seconds: 1.2 }, { text: 'Two.', file: two, seconds: 2 }] };
    const changed = [{ say: 'One.' }, { say: 'Three.' }];
    const { clips, todo, stale } = planClips(changed, settings, { manifest, existing: [one, two, 'manifest.json'] });
    assert.deepEqual(clips.map((c) => [c.text, c.seconds]), [['One.', 1.2], ['Three.', 0]]);
    assert.deepEqual(todo.map((c) => c.text), ['Three.']);
    assert.deepEqual(stale, [two]);
  });

  it('records again when the file has gone missing, or with --all', () => {
    const one = clipFile('One.', settings);
    const manifest = { clips: [{ text: 'One.', file: one, seconds: 1.2 }] };
    assert.equal(planClips([{ say: 'One.' }], settings, { manifest, existing: [] }).todo.length, 1);
    assert.equal(planClips([{ say: 'One.' }], settings, { manifest, existing: [one], all: true }).todo.length, 1);
  });

  it('keeps recordings someone made themselves, even with --all, and never clears them away', () => {
    const one = clipFile('One.', { ...settings, pace: 'natural' });
    const manifest = { clips: [{ text: 'One.', file: one, seconds: 1.2 }, { text: 'Two.', file: 'my-take.mp3', seconds: 2.5 }] };
    const existing = [one, 'my-take.mp3', 'outtake.mp3', 'manifest.json'];
    const { clips, todo, stale } = planClips([{ say: 'One.' }, { say: 'Two.' }], settings, { manifest, existing, all: true });
    assert.deepEqual(clips.map((c) => [c.text, c.file]), [['One.', one], ['Two.', 'my-take.mp3']]);
    assert.deepEqual(todo.map((c) => c.text), ['One.']);
    assert.deepEqual(stale, [], 'files it did not make are left alone');
    const unused = planClips([{ say: 'Three.' }], settings, { manifest, existing });
    assert.deepEqual(unused.stale, [one]);
  });

});

describe('npm run voices speaking', () => {
  it('says so when Python stops at once, rather than taking the service down with it', async () => {
    const was = process.env.PIXELREEL_PYTHON;
    process.env.PIXELREEL_PYTHON = 'false';   // stops before it reads a word, so the job meets a closed pipe
    try {
      const lines = [{ text: 'A line. '.repeat(50000), wav: join(tmpdir(), 'never.wav') }];
      await assert.rejects(speak(lines, { engine: 'pocket', voice: 'peter_yearsley' }, 1, () => {}), /Pocket TTS stopped with exit code 1/);
    } finally {
      if (was === undefined) delete process.env.PIXELREEL_PYTHON;
      else process.env.PIXELREEL_PYTHON = was;
    }
  });
});

describe('npm run voices narrator', () => {
  const george = { voice: 'bm_george', speed: 0.92, lang: 'en-gb', clips: [] };

  it('narrates a new reel with Pocket TTS, voice peter_yearsley', () => {
    assert.deepEqual(narrator({}), { engine: 'pocket', voice: 'peter_yearsley' });
    assert.deepEqual(narrator({ voice: 'stuart_bell' }), { engine: 'pocket', voice: 'stuart_bell' });
  });

  it('picks Kokoro for a Kokoro voice name, or when asked', () => {
    assert.deepEqual(narrator({ voice: 'bf_emma', speed: '1' }), { engine: 'kokoro', voice: 'bf_emma', speed: 1, lang: 'en-gb' });
    const { voice, speed, lang } = ENGINES.kokoro;
    assert.deepEqual(narrator({ engine: 'kokoro' }), { engine: 'kokoro', voice, speed, lang });
  });

  it('has Speechify read a reel when asked, with Imogen unless another voice is named, and keeps it', () => {
    assert.deepEqual(narrator({ engine: 'speechify' }), { engine: 'speechify', voice: 'imogen_32', model: 'simba-3.5' });
    assert.deepEqual(narrator({ engine: 'speechify', voice: 'benjamin' }), { engine: 'speechify', voice: 'benjamin', model: 'simba-3.5' });
    assert.deepEqual(narrator({}, { engine: 'speechify', voice: 'wren', model: 'simba-3.5', clips: [] }), { engine: 'speechify', voice: 'wren', model: 'simba-3.5' });
    assert.deepEqual(narrator({ engine: 'pocket' }, { engine: 'speechify', voice: 'wren', model: 'simba-3.5', clips: [] }), { engine: 'pocket', voice: 'peter_yearsley' }, 'Peter, when Speechify cannot');
    assert.throws(() => narrator({ engine: 'speechify', lang: 'french' }), /Speechify reads English here/);
    const imogen = narrator({ engine: 'speechify' });
    assert.notEqual(clipFile('One.', imogen), clipFile('One.', { ...imogen, voice: 'wren' }));
    assert.notEqual(clipFile('One.', imogen), clipFile('One.', { ...imogen, model: 'simba-4' }), 'another model is another recording');
    assert.notEqual(clipFile('One.', imogen), clipFile('One.', narrator({})));
  });

  it('keeps the narrator a reel was recorded with, unless told otherwise', () => {
    assert.deepEqual(narrator({}, george), { engine: 'kokoro', voice: 'bm_george', speed: 0.92, lang: 'en-gb' }, 'a manifest from before Pocket TTS');
    assert.deepEqual(narrator({ speed: '1' }, george), { engine: 'kokoro', voice: 'bm_george', speed: 1, lang: 'en-gb' });
    assert.deepEqual(narrator({}, { engine: 'pocket', voice: 'charles', clips: [] }), { engine: 'pocket', voice: 'charles' });
    assert.deepEqual(narrator({ engine: 'pocket' }, george), { engine: 'pocket', voice: 'peter_yearsley' });
    assert.deepEqual(narrator({}, { voice: 'command: say -o {out}', speed: 1, lang: 'any', clips: [] }), narrator({}), 'a command is never run from a manifest');
  });

  it('has Pocket TTS read another language when asked, and keeps a reel in its language', () => {
    assert.deepEqual(narrator({ lang: 'french' }), { engine: 'pocket', voice: 'peter_yearsley', lang: 'french' });
    assert.deepEqual(narrator({ lang: 'english' }), { engine: 'pocket', voice: 'peter_yearsley' }, 'English is not named: its recordings are what they always were');
    const french = { engine: 'pocket', voice: 'peter_yearsley', lang: 'french', clips: [] };
    assert.deepEqual(narrator({}, french), { engine: 'pocket', voice: 'peter_yearsley', lang: 'french' });
    assert.deepEqual(narrator({ lang: 'english' }, french), { engine: 'pocket', voice: 'peter_yearsley' }, 'unless told otherwise');
    assert.deepEqual(narrator({ lang: 'dutch', voice: 'anna' }), { engine: 'pocket', voice: 'anna', lang: 'dutch' });
    assert.deepEqual(narrator({ lang: 'French ' }), { engine: 'pocket', voice: 'peter_yearsley', lang: 'french' }, 'as a person writes it');
    assert.deepEqual(narrator({}, { engine: 'pocket', voice: 'peter_yearsley', lang: 'klingon', clips: [] }), { engine: 'pocket', voice: 'peter_yearsley' }, 'a language it does not speak is not kept');
    assert.throws(() => narrator({ lang: 'klingon' }), /--lang must be one of english, french, german, spanish, italian, portuguese, dutch for Pocket TTS/);
    assert.deepEqual(POCKET_LANGUAGES, ['english', 'french', 'german', 'spanish', 'italian', 'portuguese', 'dutch']);
    const english = clipFile('Bonjour.', { engine: 'pocket', voice: 'peter_yearsley' });
    assert.equal(english, clipFile('Bonjour.', narrator({})));
    assert.notEqual(clipFile('Bonjour.', narrator({ lang: 'french' })), english, 'the same words in another language are another recording');
    assert.notEqual(clipFile('Bonjour.', narrator({ lang: 'french' })), clipFile('Bonjour.', narrator({ lang: 'dutch' })));
  });

  it('says what is wrong with a mixed-up choice', () => {
    assert.throws(() => narrator({ speed: '1' }), /Pocket TTS has no --speed/);
    assert.throws(() => narrator({ engine: 'piper' }), /--engine must be pocket or kokoro/);
    assert.throws(() => narrator({ engine: 'kokoro', speed: 'fast' }), /--speed must be a number/);
    assert.throws(() => narrator({ command: 'say {out}', voice: 'bm_george' }), /cannot go with --engine/);
  });
});

// A pretend speech engine: reads the words on stdin and writes a WAV of 50 ms per character.
const FAKE_TTS = `import { readFileSync, writeFileSync } from 'node:fs';
const text = readFileSync(0, 'utf8'), rate = 8000, n = Math.round(rate * text.length * 0.05);
const b = Buffer.alloc(44 + n * 2);
b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20);
b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
b.write('data', 36); b.writeUInt32LE(n * 2, 40);
for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / 9) * 6000), 44 + i * 2);
writeFileSync(process.argv[2], b);
`;

let ffmpeg = null;
try { ffmpeg = findFfmpeg(); } catch { /* the test below is skipped */ }

describe('npm run voices --command', { skip: !ffmpeg && 'needs ffmpeg' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-voices-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  const reel = join(dir, 'reel');
  mkdirSync(reel);
  writeFileSync(join(reel, 'reel.js'), `export default { title: 'T', scenes: [
    { title: 'A', caption: 'One.', say: 'Hello there.' }, { title: 'B', caption: 'Two.', say: 'Twenty characters!!!' }] };\n`);
  writeFileSync(join(dir, 'tts.mjs'), FAKE_TTS);
  const command = `node "${join(dir, 'tts.mjs')}" {out}`;
  const quiet = { log: () => {} };
  const manifest = () => JSON.parse(readFileSync(join(reel, 'audio', 'manifest.json'), 'utf8'));

  it('records every line with any speech engine that writes an audio file', async () => {
    await recordVoices([reel, '--command', command], quiet);
    const m = manifest();
    assert.equal(m.voice, `command: ${command}`);
    assert.deepEqual(m.clips.map((c) => [c.text, c.seconds]), [['Hello there.', 0.6], ['Twenty characters!!!', 1]]);
    for (const c of m.clips) assert.ok(readFileSync(join(reel, 'audio', c.file)).length > 500, 'an MP3 for each line');
  });

  it('records nothing again until the words or the command change', async () => {
    const before = manifest();
    await recordVoices([reel, '--command', command], quiet);
    assert.deepEqual(manifest(), before);
    await recordVoices([reel, '--command', command + ' '], quiet);
    assert.deepEqual(manifest(), before, 'spaces around the command do not count');
    await recordVoices([reel, '--command', `${command} --louder`], quiet);
    assert.notDeepEqual(manifest().clips.map((c) => c.file), before.clips.map((c) => c.file));
    assert.equal(readdirSync(join(reel, 'audio')).filter((f) => f.endsWith('.mp3')).length, 2, 'old clips are cleared away');
  });

  it('records a reel.json just the same, found by its folder or its file', async () => {
    const data = join(dir, 'data');
    mkdirSync(data);
    writeFileSync(join(data, 'reel.json'), JSON.stringify({ format: 'pixelreel/1', title: 'T', scenes: [{ title: 'A', caption: 'Data reels talk too.' }] }));
    await recordVoices([join(data, 'reel.json'), '--command', command], quiet);
    const m = JSON.parse(readFileSync(join(data, 'audio', 'manifest.json'), 'utf8'));
    assert.deepEqual(m.clips.map((c) => c.text), ['Data reels talk too.']);
    assert.equal((await checkReel(data, { recorded: true })).ok, true);
  });

  it('insists on {out}, and says when the engine fails', async () => {
    await assert.rejects(recordVoices([reel, '--command', 'say hello'], quiet), /--command needs \{out\}/);
    const before = manifest();
    await assert.rejects(recordVoices([reel, '--all', '--command', 'node -e "process.exit(3)" {out}'], quiet), /exit code 3/);
    assert.deepEqual(manifest().clips, before.clips, 'a failed run keeps the recordings it had');
  });
});

// A pretend Python: given pocket_speak.py or kokoro_tts.py and a job on stdin, it notes the job in
// jobs.jsonl and answers like the real script, with a WAV of 50 ms per character for each line.
// It fails at once for the voice "nobody".
const FAKE_PYTHON = `#!/usr/bin/env node
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
const job = JSON.parse(readFileSync(0, 'utf8'));
appendFileSync(join(dirname(process.argv[1]), 'jobs.jsonl'), JSON.stringify({ script: basename(process.argv[2]), ...job }) + '\\n');
if (job.voice === 'nobody') process.exit(1);
for (const { text, wav } of job.lines) {
  const rate = 8000, n = Math.round(rate * text.length * 0.05), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / 9) * 6000), 44 + i * 2);
  writeFileSync(wav, b);
  console.log(JSON.stringify({ wav, seconds: n / rate }));
}
`;

describe('npm run voices with Speechify', { skip: !ffmpeg && 'needs ffmpeg' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-speechify-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  const sent = [];
  /** Speechify as its API answers: a line's audio and the letters it bills, or `refuse`'s status. */
  const speechify = (refuse = 0) => async (url, request) => {
    const body = JSON.parse(request.body);
    sent.push({ url, auth: request.headers.authorization, ...body });
    if (refuse) return new Response(JSON.stringify({ error: { code: 'quota_exceeded', message: 'Your allowance is used up' } }), { status: refuse });
    return Response.json({ audio_data: toneWav(body.input.length * 0.05).toString('base64'), audio_format: 'wav', billable_characters_count: body.input.length });
  };
  const reelIn = (name) => {
    const reel = join(dir, name);
    mkdirSync(reel);
    writeFileSync(join(reel, 'reel.js'), `export default { title: 'T', scenes: [
      { title: 'A', caption: 'One.', say: 'Hello there.' }, { title: 'B', caption: 'Two.', say: 'Twenty characters!!!' }] };\n`);
    return reel;
  };
  const manifest = (reel) => JSON.parse(readFileSync(join(reel, 'audio', 'manifest.json'), 'utf8'));

  it('asks Speechify for each line, with the key, and says what it billed', async () => {
    sent.length = 0;
    const written = [];
    await speakSpeechify([{ text: 'Hello there.', wav: join(dir, 'a.wav') }], { voice: 'imogen_32', model: 'simba-3.5' }, (wav, seconds, { characters }) => written.push([wav, characters]),
      { key: 'k3y', fetch: speechify() });
    assert.deepEqual(sent, [{ url: SPEECHIFY_SPEECH, auth: 'Bearer k3y', input: 'Hello there.', voice_id: 'imogen_32', model: 'simba-3.5', audio_format: 'wav' }]);
    assert.deepEqual(written, [[join(dir, 'a.wav'), 12]]);
    assert.ok(readFileSync(join(dir, 'a.wav')).length > 1000);
    const asked = [];
    await speakSpeechify([{ text: 'Hi.', wav: join(dir, 'b.wav') }], { voice: 'mihika', model: 'simba-3.5' }, () => {}, { key: 'k3y', fetch: (url, request) => { asked.push(JSON.parse(request.body).language); return speechify()(url, request); } });
    assert.deepEqual(asked, ['en-IN'], 'a voice whose own language is Hindi is asked for English, or it reads numbers in Hindi');
    // and so is every voice of an accent from where English is not the first language
    const english = new Set([undefined, 'American', 'Scottish', 'Australian', 'Nigerian', 'Indian']);
    const others = Object.values(NARRATORS).filter(({ engine, accent }) => engine === 'speechify' && !english.has(accent));
    assert.ok(others.length > 30);
    for (const { voice } of others) assert.equal(SPEECHIFY_LANGUAGE[voice], 'en', voice);
    await assert.rejects(speakSpeechify([{ text: 'Hi.', wav: join(dir, 'b.wav') }], ENGINES.speechify, () => {}, { key: '', fetch: speechify() }), SpeechifyError, 'no key');
    await assert.rejects(speakSpeechify([{ text: 'Hi.', wav: join(dir, 'b.wav') }], ENGINES.speechify, () => {}, { key: 'k3y', fetch: speechify(402) }),
      (err) => err instanceof SpeechifyError && err.message === 'Speechify said 402 (quota_exceeded)');
    await assert.rejects(speakSpeechify([{ text: 'Hi.', wav: join(dir, 'b.wav') }], ENGINES.speechify, () => {}, { key: 'k3y', fetch: async () => { throw new Error('getaddrinfo ENOTFOUND'); } }),
      (err) => err instanceof SpeechifyError && /did not answer \(getaddrinfo/.test(err.message));
    await assert.rejects(speakSpeechify([{ text: 'Hi.', wav: join(dir, 'b.wav') }], ENGINES.speechify, () => {}, { key: 'k3y', patience: 20, fetch: (url, { signal }) => new Promise((ok, fail) => signal.addEventListener('abort', () => fail(signal.reason))) }),
      (err) => err instanceof SpeechifyError && /nothing in 0.04 seconds, asked twice/.test(err.message), 'a line it takes too long over is given up on');
  });

  // one line that never came was 30 seconds of silence for whoever was listening, and then the whole reel was Peter's (25 Dec 2026)
  it('asks once more for a line that did not come, and no more than once, and takes whichever comes first', async () => {
    const wav = join(dir, 'late.wav'), never = (signal) => new Promise((ok, fail) => signal.addEventListener('abort', () => fail(signal.reason)));
    const asked = async (slow) => {
      let times = 0;
      const reading = speakSpeechify([{ text: 'Hi.', wav }], ENGINES.speechify, () => {}, { key: 'k3y', patience: 20, fetch: (url, request) => (times++ < slow ? never(request.signal) : speechify()(url, request)) });
      return [await reading.then(() => 'read', (err) => `${err.message}: ${err.billed}`), times];
    };
    assert.deepEqual(await asked(1), ['read', 2]);
    assert.deepEqual(await asked(9), ['Speechify did not answer (nothing in 0.04 seconds, asked twice): 6', 2], 'what either may be billed for is counted');
    // she was given up on, and the reel was Peter's, for an answer that took nine seconds: the first asking was let go as the second went out
    for (const [first, second] of [[90, 900], [900, 20]]) {
      const told = [], stopped = [];
      let times = 0;
      await speakSpeechify([{ text: 'Hi.', wav }], ENGINES.speechify, (_wav, _seconds, { characters }) => { told.push(characters); }, {
        key: 'k3y', patience: 60,
        fetch: async (url, request) => {
          const which = ++times;
          await new Promise((ok, fail) => {
            const timer = setTimeout(ok, which === 1 ? first : second);
            request.signal.addEventListener('abort', () => { clearTimeout(timer); stopped.push(which); fail(request.signal.reason); });
          });
          return speechify()(url, request);
        }
      });
      assert.deepEqual([told, stopped, times], [[6], [first < second ? 2 : 1], 2], 'read once, the other asking let go, and the letters of both counted');
    }
  });

  it('gives up a reel Speechify reads far slower than it does, though no one line takes too long, for another narrator to read', async () => {
    // outside services hunt F8, 18 Dec 2026: at 20 s a line, under the 30 s a line may take, a 5-line reel took 100 s and never went to Peter.
    // Here, as 200 ms a line for a reel given 60 ms a line and 500 ms at the least: five lines may take 500 ms. (A tenth of
    // that was too little for a busy machine, which took longer to write ten quick lines than their reel was given.)
    const slow = (ms) => (url, request) => new Promise((ok, fail) => {
      const timer = setTimeout(() => ok(speechify()(url, request)), ms);
      request.signal.addEventListener('abort', () => { clearTimeout(timer); fail(request.signal.reason); });
    });
    const five = Array.from({ length: 5 }, (_, i) => ({ text: `Line ${i + 1}.`, wav: join(dir, `slow${i}.wav`) })), done = [];
    const started = Date.now();
    await assert.rejects(speakSpeechify(five, ENGINES.speechify, (wav) => done.push(wav), { key: 'k3y', perLine: 60, least: 500, fetch: slow(200) }),
      (err) => err instanceof SpeechifyError && /^Speechify was too slow: [1-3] of 5 lines in 0\.5 seconds$/.test(err.message));
    assert.ok(Date.now() - started < 5_000, `given up within its time (${Date.now() - started} ms)`);
    assert.ok(done.length >= 1 && done.length <= 3, 'the lines read before it are told of');
    // a reel read as quickly as it usually is, or a long one, has its time: here 10 lines at 2 ms are well within
    // 6 seconds (600 ms was too little for a busy machine: five of the ten were written in it, 26 Dec 2026)
    const ten = Array.from({ length: 10 }, (_, i) => ({ text: `Quick ${i + 1}.`, wav: join(dir, `quick${i}.wav`) }));
    await speakSpeechify(ten, ENGINES.speechify, () => {}, { key: 'k3y', perLine: 600, least: 500, fetch: slow(2) });
    // and the reel's time is long enough for what Speechify really takes, and the one line's own limit stands
    assert.deepEqual([SPEECHIFY_LINE_MS, SPEECHIFY_REEL_MS], [6_000, 30_000]);
  });

  it('asks again for a line that something in front of the voices stumbled over, rather than change the voice', async () => {
    // on 23 Dec 2026 about one line in twelve was turned away at random, and both reels asked for in Harper's voice were read by Peter
    const waited = [], done = [], speech = speechify(), lines = ['One.', 'Two.', 'Three.'].map((text, i) => ({ text, wav: join(dir, `stumble${i}.wav`) }));
    const turns = () => { let clock = 0; return new SpeechifyTurns({ now: () => clock, sleep: async (ms) => { waited.push(ms); clock += ms; } }); };
    const page = () => new Response(JSON.stringify({ error: { code: 'forbidden', message: '<html>\r\n<head><title>403 Forbidden</title></head></html>' } }), { status: 403 });
    const down = () => new Response(JSON.stringify({ error: { code: 'upstream_failure' } }), { status: 502 });
    const answers = [speech, page, speech, down, () => { throw new Error('socket hang up'); }, page, speech];
    await speakSpeechify(lines, ENGINES.speechify, (wav) => done.push(wav), { key: 'k3y', turns: turns(), fetch: async (...asked) => answers.shift()(...asked) });
    assert.deepEqual([done.length, answers.length, waited], [3, 0, [250, 250, 750, 1500]], 'every line in the voice asked for, each stumble a little longer apart');
    // but never for ever, and never where it is Speechify itself that says no, or takes too long
    let asks = 0;
    const always = (answer) => ({ key: 'k3y', turns: turns(), fetch: async () => { asks++; return answer(); } });
    await assert.rejects(speakSpeechify(lines, ENGINES.speechify, () => {}, always(down)), { name: 'SpeechifyError', message: 'Speechify said 502 (upstream_failure)' });
    assert.equal(asks, 4);
    asks = 0;
    const no = () => new Response(JSON.stringify({ error: { code: 'forbidden', message: 'Your key may not use this voice.' } }), { status: 403 });
    await assert.rejects(speakSpeechify(lines, ENGINES.speechify, () => {}, always(no)), { message: 'Speechify said 403 (forbidden)' });
    assert.equal(asks, 1);
  });

  it('waits and asks again when Speechify says too much was asked of it at once, rather than change the voice', async () => {
    const waited = [], done = [], line = () => [{ text: 'Hello there.', wav: join(dir, 'again.wav') }];
    let turned = 2;
    const full = (after) => new Response(JSON.stringify({ error: { code: 'rate_limited' } }), { status: 429, headers: after ? { 'retry-after': after } : {} });
    // turns on a clock of their own, which moves as they wait
    const turns = () => { let clock = 0; return new SpeechifyTurns({ now: () => clock, sleep: async (ms) => { waited.push(ms); clock += ms; } }); };
    const spread = [0, 1, 0.5], speech = speechify(), options = { key: 'k3y', random: () => spread.shift() ?? 0.5 };
    await speakSpeechify(line(), ENGINES.speechify, (wav) => done.push(wav), { ...options, turns: turns(), fetch: async (...asked) => (turned-- > 0 ? full('2') : speech(...asked)) });
    assert.deepEqual([waited, done.length], [[2000, 3500], 1], 'as long as it says, and up to a second and a half more at random, so readers turned away together do not ask again together');
    // but not for ever (20 seconds in all), nor for a long time, nor where it does not say when to ask again
    const refused = (err) => err instanceof SpeechifyError && err.message === 'Speechify said 429 (rate_limited)';
    for (const [after, waits] of [['1', 11], ['3600', 0], [null, 0]]) {
      waited.length = 0;
      await assert.rejects(speakSpeechify(line(), ENGINES.speechify, () => {}, { ...options, turns: turns(), fetch: async () => full(after) }), refused);
      assert.equal(waited.length, waits);
    }
  });

  it('reads three reels side by side all in Speechify\'s voice, though it turns away a third ask while two are in flight', async () => {
    // Speechify's limits are for the whole account: a stand-in that refuses (429, Retry-After 1) any ask arriving while
    // two others are in flight, and takes a moment over each line
    let inFlight = 0, refusals = 0;
    const speech = speechify();
    const fetch = async (...asked) => {
      if (inFlight >= 2) {
        refusals++;
        return new Response(JSON.stringify({ error: { code: 'concurrency_limit_reached' } }), { status: 429, headers: { 'retry-after': '1' } });
      }
      inFlight++;
      try {
        await new Promise((ok) => { setTimeout(ok, 5); });
        return await speech(...asked);
      } finally {
        inFlight--;
      }
    };
    // each reel read as the service reads it, with nothing shared but this program
    const reader = (r) => speakSpeechify(Array.from({ length: 8 }, (_, i) => ({ text: `Line ${i} of reel ${r}.`, wav: join(dir, `side-${r}-${i}.wav`) })), ENGINES.speechify,
      () => {}, { key: 'k3y', fetch });
    const read = await Promise.allSettled([1, 2, 3].map(reader));
    assert.deepEqual(read.map((r) => r.status === 'fulfilled' || r.reason.message), [true, true, true], 'every visitor hears the voice they chose');
    assert.equal(refusals, 0, 'no more is asked at once than Speechify takes');
  });

  it('reads three reels side by side all in Speechify\'s voice at its plan\'s rate, ten lines at once and then one a second', async () => {
    // Speechify as measured on 18 Dec 2026: ten lines at once, then one more for each second, saying in each answer
    // how many more it will take now, and turning away (429, Retry-After 1) a line it has no room for
    let clock = 0, room = 10, filled = 0, refusals = 0;
    const speech = speechify();
    const fetch = async (...asked) => {
      const more = Math.floor((clock - filled) / 1000);
      [room, filled] = [Math.min(10, room + more), filled + more * 1000];
      if (room === 0) {
        refusals++;
        return new Response(JSON.stringify({ error: { code: 'rate_limited' } }), { status: 429, headers: { 'retry-after': '1', 'ratelimit-remaining': '0' } });
      }
      room--;
      const answer = await speech(...asked);
      return new Response(answer.body, { headers: { 'content-type': 'application/json', 'ratelimit-remaining': String(room) } });
    };
    const turns = new SpeechifyTurns({ now: () => clock, sleep: async (ms) => { clock += ms; } });
    const reader = (r) => speakSpeechify(Array.from({ length: 8 }, (_, i) => ({ text: `Line ${i} of reel ${r}.`, wav: join(dir, `rate-${r}-${i}.wav`) })), ENGINES.speechify,
      () => {}, { key: 'k3y', fetch, turns, random: () => 0.5 });
    const read = await Promise.allSettled([1, 2, 3].map(reader));
    assert.deepEqual(read.map((r) => r.status === 'fulfilled' || r.reason.message), [true, true, true], 'every visitor hears the voice they chose');
    assert.deepEqual([refusals, clock], [0, 14_000], 'the 14 lines past the first ten go one a second, none turned away');
  });

  it('records a reel in Imogen\'s voice, keeping how many letters it billed in the log', async () => {
    const reel = reelIn('imogen'), said = [], key = process.env.PIXELREEL_SPEECHIFY_KEY, fetch = globalThis.fetch;
    process.env.PIXELREEL_SPEECHIFY_KEY = 'k3y';
    globalThis.fetch = speechify();
    try {
      const { characters } = await recordVoices([reel, '--engine', 'speechify'], { log: (line) => said.push(line) });
      assert.equal(characters, 32);
    } finally {
      globalThis.fetch = fetch;
      if (key === undefined) delete process.env.PIXELREEL_SPEECHIFY_KEY; else process.env.PIXELREEL_SPEECHIFY_KEY = key;
    }
    const m = manifest(reel);
    assert.deepEqual([m.engine, m.voice, m.model], ['speechify', 'imogen_32', 'simba-3.5']);
    assert.deepEqual(m.clips.map((c) => [c.text, c.seconds]), [['Hello there.', 0.6], ['Twenty characters!!!', 1]]);
    assert.match(said.at(-1), /of speech\. Speechify billed 32 characters\.$/);
    // the service's log says which file and how long, never what somebody's reel says
    assert.deepEqual(said.filter((line) => /\.mp3/.test(line)).map((line) => line.replace(/^ {2}[\da-f]{16}/, '')), ['.mp3  0.9s', '.mp3  1.0s']);
    assert.doesNotMatch(said.join('\n'), /Hello|Twenty/);
  });

  it('has a kept reel read afresh take its turns with the reels being made, so neither gives up in a rush', async () => {
    // as the service records them (recordWith): two visitors' reels and a kept one read afresh (spare), side by side,
    // against a Speechify that turns away any line asked for while two others are in flight
    let inFlight = 0, refusals = 0;
    const speech = speechify(), key = process.env.PIXELREEL_SPEECHIFY_KEY, fetch = globalThis.fetch;
    process.env.PIXELREEL_SPEECHIFY_KEY = 'k3y';
    globalThis.fetch = async (...asked) => {
      if (inFlight >= 2) {
        refusals++;
        return new Response(JSON.stringify({ error: { code: 'concurrency_limit_reached' } }), { status: 429, headers: { 'retry-after': '1' } });
      }
      inFlight++;
      try {
        await new Promise((ok) => { setTimeout(ok, 5); });
        return await speech(...asked);
      } finally {
        inFlight--;
      }
    };
    let recorded;
    try {
      const imogen = { engine: 'speechify', voice: 'imogen_32' };
      recorded = await Promise.all([['turns-a', {}], ['turns-b', {}], ['turns-kept', { spare: true }]]
        .map(([name, more]) => recordWith()(reelIn(name), () => {}, () => {}, { voice: imogen, ...more })));
    } finally {
      globalThis.fetch = fetch;
      if (key === undefined) delete process.env.PIXELREEL_SPEECHIFY_KEY; else process.env.PIXELREEL_SPEECHIFY_KEY = key;
    }
    assert.deepEqual(recorded, [{ characters: 32 }, { characters: 32 }, { characters: 32 }], 'all three in Imogen\'s voice: none to Peter, none given unread');
    assert.equal(refusals, 0);
  });

  it('has Peter read every line when Speechify cannot, so a reel is never silent', async () => {
    const reel = reelIn('fallback'), said = [], key = process.env.PIXELREEL_SPEECHIFY_KEY, fetch = globalThis.fetch;
    // Peter, as Pocket TTS reads: a tone for each line; Speechify turns the reel away after its first line
    let lines = 0;
    const peter = [], away = [];
    const speaker = (todo, settings, threads, onDone) => {
      if (settings.engine === 'speechify') return speak(todo, settings, threads, onDone);
      for (const { text, wav } of todo) { writeFileSync(wav, toneWav(text.length * 0.05)); peter.push([settings.voice, text]); onDone(wav); }
    };
    process.env.PIXELREEL_SPEECHIFY_KEY = 'k3y';
    globalThis.fetch = async (url, request) => (lines++ ? speechify(402)(url, request) : speechify()(url, request));
    let recorded;
    try {
      recorded = await recordWith(speaker)(reel, (line) => said.push(line), () => {}, { voice: { engine: 'speechify', voice: 'imogen_32' }, onAway: (why) => away.push([why, peter.length]) });
    } finally {
      globalThis.fetch = fetch;
      if (key === undefined) delete process.env.PIXELREEL_SPEECHIFY_KEY; else process.env.PIXELREEL_SPEECHIFY_KEY = key;
    }
    assert.deepEqual(recorded, { peter: true });
    assert.deepEqual(away, [[{ account: true, empty: true }, 0]], 'told that the account was turned away before Peter reads a line');
    assert.ok(said.includes('Speechify could not read it (Speechify said 402 (quota_exceeded)), so Peter reads it'), said.join('\n'));
    assert.deepEqual(peter, [['peter_yearsley', 'Twenty characters!!!'], ['peter_yearsley', 'Hello there.']], 'every line, the one Speechify read too, but that one last: whoever is listening has heard it, and waits for the other');
    const m = manifest(reel);
    assert.deepEqual([m.engine, m.voice, m.clips.length], ['pocket', 'peter_yearsley', 2]);
    assert.equal(readdirSync(join(reel, 'audio')).filter((f) => f.endsWith('.mp3')).length, 2, 'Imogen\'s one line is cleared away');
  });

  // each was kept as good: a reel with nobody reading a line of it, or one that could not be made at all (25 Dec 2026)
  it('has Peter read a reel where what Speechify sends has no voice in it', async () => {
    const text = 'A line that is long enough to tell by, as it has a good many letters in it.', whole = toneWav(text.length * 0.05), still = Buffer.from(whole);
    still.fill(0, 44);
    const streamed = Buffer.from(whole);
    streamed.writeUInt32LE(0xffffffff, 40);
    for (const [sound, wrong] of [[Buffer.from('{"error":"no"}'), 'what is no sound'], [Buffer.alloc(0), 'what is no sound'], [whole.subarray(0, 44), 'silence'], [whole.subarray(0, 36), 'silence'], [still, 'silence'],
      [toneWav(text.length * 0.02), 'a line cut short'], [toneWav(text.length * 0.059), null], [whole, null], [streamed, null]]) assert.equal(noVoiceIn(sound, text), wrong, `${sound.length} bytes`);
    assert.equal(noVoiceIn(toneWav(0.2), 'Hello there.'), null, 'a line of a word or two is too short to tell by');
    const wav = join(dir, 'still.wav');
    await assert.rejects(speakSpeechify([{ text, wav }], ENGINES.speechify, () => assert.fail('taken as good'), { key: 'k3y', fetch: async () => Response.json({ audio_data: still.toString('base64') }) }),
      (err) => err instanceof SpeechifyError && err.message === 'Speechify sent silence, twice' && err.billed === 2 * text.length);
    assert.throws(() => readFileSync(wav), { code: 'ENOENT' });
  });

  // every line of a reel went to Peter for one of them, and what was paid for it was in no count (25 Dec 2026)
  it('asks once more for a line with no voice in it, and counts what both cost', async () => {
    const text = 'A line that is long enough to tell by, as it has a good many letters in it.', whole = toneWav(text.length * 0.05), still = Buffer.from(whole), wav = join(dir, 'again.wav'), told = [];
    still.fill(0, 44);
    const nothingYet = Buffer.from(whole);
    nothingYet.writeUInt32LE(0, 40);
    assert.equal(noVoiceIn(nothingYet, text), null, 'its length not said');
    const answers = [still, whole];
    await speakSpeechify([{ text, wav }], ENGINES.speechify, (_wav, _seconds, { characters }) => told.push(characters), { key: 'k3y', fetch: async () => Response.json({ audio_data: answers.shift().toString('base64'), billable_characters_count: 80 }) });
    assert.deepEqual([told, readFileSync(wav).equals(whole)], [[160], true]);
    const away = [], peter = [];
    const speaker = (todo, settings, threads, onDone) => {
      if (settings.engine === 'speechify') return speakSpeechify(todo, settings, onDone, { key: 'k3y', fetch: async () => Response.json({ audio_data: still.toString('base64'), billable_characters_count: 30 }) });
      for (const line of todo) { writeFileSync(line.wav, toneWav(line.text.length * 0.05)); peter.push(line.text); onDone(line.wav); }
    };
    assert.deepEqual(await recordWith(speaker)(reelIn('still'), () => {}, () => {}, { voice: { engine: 'speechify', voice: 'imogen_32' }, onAway: (why) => away.push(why) }), { peter: true });
    assert.deepEqual([away, peter.length], [[{ account: false, characters: 60 }], 2]);
  });

  it('has Peter read a reel that names no reader, whoever the list of its recordings names', async () => {
    // Harper could not be had, and the copy that found out was replaced before Peter had read a line: the next one asked for her again, and the reel failed (25 Dec 2026)
    const reel = reelIn('handed-on'), read = [];
    mkdirSync(join(reel, 'audio'), { recursive: true });
    writeFileSync(join(reel, 'audio', 'manifest.json'), JSON.stringify({ engine: 'speechify', voice: 'harper_32', model: ENGINES.speechify.model, clips: [] }));
    const speaker = (todo, settings, threads, onDone) => { for (const { text, wav } of todo) { writeFileSync(wav, toneWav(text.length * 0.05)); read.push(settings.engine); onDone(wav); } };
    await recordWith(speaker)(reel, () => {}, () => {}, {});
    assert.deepEqual([...new Set(read)], ['pocket']);
  });

  it('has Peter read a reel Speechify answers with no audio, and a kept reel read afresh given as it was', async () => {
    const key = process.env.PIXELREEL_SPEECHIFY_KEY, fetch = globalThis.fetch;
    const peter = [];
    const speaker = (todo, settings, threads, onDone) => {
      if (settings.engine === 'speechify') return speak(todo, settings, threads, onDone);
      for (const { text, wav } of todo) { writeFileSync(wav, toneWav(text.length * 0.05)); peter.push(text); onDone(wav); }
    };
    process.env.PIXELREEL_SPEECHIFY_KEY = 'k3y';
    try {
      for (const [n, empty] of [{}, { audio_data: '' }, { audio_data: null, billable_characters_count: 12 }].entries()) {
        globalThis.fetch = async () => Response.json(empty);
        await assert.rejects(speakSpeechify([{ text: 'Hi.', wav: join(dir, `empty-${n}.wav`) }], ENGINES.speechify, () => {}, { key: 'k3y', fetch: globalThis.fetch }),
          (err) => err instanceof SpeechifyError && err.message === 'Speechify sent no audio, twice', JSON.stringify(empty));
        peter.length = 0;
        const said = [];
        const recorded = await recordWith(speaker)(reelIn(`empty-${n}`), (line) => said.push(line), () => {}, { voice: { engine: 'speechify', voice: 'imogen_32' } });
        assert.deepEqual(recorded, { peter: true }, JSON.stringify(empty));
        assert.ok(said.includes('Speechify could not read it (Speechify sent no audio, twice), so Peter reads it'), said.join('\n'));
        assert.deepEqual(peter, ['Hello there.', 'Twenty characters!!!'], 'never a silent line');
        // a kept reel read afresh has its kept recording to give, so the machine's voice is not spent on it
        peter.length = 0;
        const spare = await recordWith(speaker)(reelIn(`empty-spare-${n}`), () => {}, () => {}, { voice: { engine: 'speechify', voice: 'imogen_32' }, spare: true });
        assert.deepEqual([spare, peter], [{ unread: true }, []]);
      }
    } finally {
      globalThis.fetch = fetch;
      if (key === undefined) delete process.env.PIXELREEL_SPEECHIFY_KEY; else process.env.PIXELREEL_SPEECHIFY_KEY = key;
    }
  });
});

describe('npm run voices with Pocket TTS and Kokoro', { skip: (!ffmpeg && 'needs ffmpeg') || (process.platform === 'win32' && 'needs a script it can run directly') }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-engines-'));
  const python = join(dir, 'python.mjs'), jobsFile = join(dir, 'jobs.jsonl');
  const before = process.env.PIXELREEL_PYTHON;
  after(() => {
    if (before === undefined) delete process.env.PIXELREEL_PYTHON; else process.env.PIXELREEL_PYTHON = before;
    rmSync(dir, { recursive: true, force: true });
  });
  writeFileSync(python, FAKE_PYTHON);
  chmodSync(python, 0o755);
  const reel = join(dir, 'reel');
  mkdirSync(reel);
  writeFileSync(join(reel, 'reel.js'), "export default { title: 'T', scenes: [{ title: 'A', caption: 'One.', say: 'Hello there.' }] };\n");
  const quiet = { log: () => {} };
  const manifest = () => JSON.parse(readFileSync(join(reel, 'audio', 'manifest.json'), 'utf8'));
  const jobs = () => readFileSync(jobsFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l));

  it('records a new reel with Pocket TTS, then keeps that narrator', async () => {
    process.env.PIXELREEL_PYTHON = python;
    await recordVoices([reel, '--threads', '3'], quiet);
    const [job] = jobs();
    assert.equal(job.script, 'pocket_speak.py');
    assert.deepEqual({ voice: job.voice, threads: job.threads, text: job.lines[0].text }, { voice: 'peter_yearsley', threads: 3, text: 'Hello there.' });
    const m = manifest();
    assert.deepEqual([m.engine, m.voice, m.clips[0].seconds], ['pocket', 'peter_yearsley', 0.6]);
    await recordVoices([reel], quiet);
    assert.equal(jobs().length, 1, 'nothing to record again');
    assert.equal(job.language, undefined, 'English is not named to the voice');
  });

  it('switches to Kokoro when asked, recording again, and stays with it', async () => {
    process.env.PIXELREEL_PYTHON = python;
    await recordVoices([reel, '--voice', 'bm_george'], quiet);
    const job = jobs().at(-1);
    assert.equal(job.script, 'kokoro_tts.py');
    assert.deepEqual([job.voice, job.speed, job.lang], ['bm_george', 0.92, 'en-gb']);
    assert.match(job.model, /kokoro-v1\.0\.onnx$/);
    assert.deepEqual([manifest().engine, readdirSync(join(reel, 'audio')).filter((f) => f.endsWith('.mp3')).length], ['kokoro', 1], 'the Pocket TTS clip is cleared away');
    await recordVoices([reel], quiet);
    assert.equal(jobs().length, 2);
  });

  it('goes on naming the old narrator when a new one fails before recording anything', async () => {
    process.env.PIXELREEL_PYTHON = python;
    const before = manifest();
    await assert.rejects(recordVoices([reel, '--voice', 'nobody'], quiet), /Pocket TTS stopped with exit code 1/);
    assert.deepEqual(manifest(), before);
    await recordVoices([reel], quiet);
    assert.equal(jobs().length, 3, 'only the failed attempt ran');
  });

  it('records in another language when asked, again from the top, and stays in it', async () => {
    process.env.PIXELREEL_PYTHON = python;
    const before = jobs().length;
    await recordVoices([reel, '--engine', 'pocket', '--lang', 'french'], quiet);   // the reel was last recorded with Kokoro
    const job = jobs().at(-1);
    assert.equal(jobs().length, before + 1);
    assert.deepEqual([job.script, job.voice, job.language], ['pocket_speak.py', 'peter_yearsley', 'french']);
    assert.deepEqual([manifest().engine, manifest().lang], ['pocket', 'french']);
    await recordVoices([reel], quiet);
    assert.equal(jobs().length, before + 1, 'recorded in French already: nothing to do');
    await recordVoices([reel, '--lang', 'english'], quiet);
    assert.equal(jobs().at(-1).language, undefined);
    assert.equal(manifest().lang, undefined, 'back to English, as it was');
  });
});

describe('npm run check', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-check-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  const reel = (name, source) => {
    mkdirSync(join(dir, name, 'audio'), { recursive: true });
    writeFileSync(join(dir, name, 'reel.js'), source);
    return join(dir, name);
  };

  it('passes the example reel, recordings and all', async () => {
    const { ok, report } = await checkReel(fileURLToPath(new URL('../reels/what-is-pixelreel', import.meta.url)), { recorded: true });
    assert.equal(ok, true);
    assert.match(report[0], /"What is pixelreel\?", 8 scenes, about 1:\d\d\./);
    assert.equal(report[1], '  Every scene has an up-to-date recording.');
  });

  it('lists the scenes still waiting for a recording, failing only with --recorded', async () => {
    const d = reel('unrecorded', "export default { title: 'T', scenes: [{ title: 'One', caption: 'Hi.' }, { title: 'Two', caption: 'Bye.' }] };\n");
    const loose = await checkReel(d);
    assert.equal(loose.ok, true);
    assert.match(loose.report[1], /2 without an up-to-date recording, so the browser's voice reads them: 1\. One, 2\. Two\./);
    assert.match(loose.report[2], /npm run voices unrecorded/);
    assert.equal((await checkReel(d, { recorded: true })).ok, false);
  });

  it('checks a reel.json, the format included', async () => {
    mkdirSync(join(dir, 'data'));
    const good = { format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'One', caption: 'Hi.', picture: { type: 'big', text: 'HI' } }] };
    writeFileSync(join(dir, 'data', 'reel.json'), JSON.stringify(good));
    const { ok, report } = await checkReel(join(dir, 'data'));
    assert.equal(ok, true);
    assert.match(report[0], /"Tea", 1 scene, about 0:0\d\./);
    writeFileSync(join(dir, 'data', 'reel.json'), JSON.stringify({ ...good, format: undefined, scenes: [{ title: 'One', caption: 'Hi.', draw: 'x' }] }));
    const broken = await checkReel(join(dir, 'data'));
    assert.equal(broken.ok, false);
    assert.match(broken.report[0], /format: say which format this is/);
    assert.match(broken.report[0], /scene 1: draw is code, which a reel\.json cannot hold/);
    writeFileSync(join(dir, 'data', 'reel.json'), '{ "title": ');
    assert.match((await checkReel(join(dir, 'data'))).report[0], /this is not valid JSON/);
  });

  it('will not guess between a reel.js and a reel.json in one folder', async () => {
    const d = reel('both', "export default { title: 'T', scenes: [{ title: 'One', caption: 'Hi.' }] };\n");
    writeFileSync(join(d, 'reel.json'), '{}');
    const { ok, report } = await checkReel(d);
    assert.equal(ok, false);
    assert.match(report[0], /has both reel\.js and reel\.json\. Keep one of them\./);
  });

  it('says what is wrong with a broken reel, and a missing picture', async () => {
    const broken = await checkReel(reel('broken', "export default { title: 'T', scenes: [{ title: 'One' }] };\n"));
    assert.equal(broken.ok, false);
    assert.match(broken.report[0], /this reel has problems:\n {2}- scene 1: needs a caption/);
    const pictures = await checkReel(reel('pictures', "export default { title: 'T', images: { cat: 'cat.png' }, scenes: [{ title: 'One', caption: 'Hi.' }] };\n"));
    assert.equal(pictures.ok, false);
    assert.match(pictures.report.join('\n'), /picture "cat" is missing: there is no cat\.png/);
    const nothing = await checkReel(join(dir, 'nothing-here'));
    assert.equal(nothing.ok, false);
    assert.match(nothing.report[0], /there is no reel\.js or reel\.json here\./);
  });
});

describe('npm start', () => {
  const serve = fileURLToPath(new URL('../scripts/serve.mjs', import.meta.url));

  it('says plainly when its port is taken, or is not a port, instead of a stack trace', async () => {
    const taken = createServer();
    await new Promise((ok) => taken.listen(0, '127.0.0.1', ok));
    const { port } = taken.address();
    const busy = spawnSync(process.execPath, [serve, '--port', String(port)], { encoding: 'utf8', timeout: 10000 });
    taken.close();
    assert.equal(busy.status, 1);
    assert.equal(busy.stderr.trim(), `Port ${port} is in use already, perhaps by pixelreel itself: try http://localhost:${port}/. To use another port: npm start -- --port 9000`);
    const wrong = spawnSync(process.execPath, [serve, '--port', 'abc'], { encoding: 'utf8', timeout: 10000 });
    assert.equal(wrong.status, 1);
    assert.equal(wrong.stderr.trim(), '"abc" is not a port. Give a number such as 9000: npm start -- --port 9000');
  });
});
