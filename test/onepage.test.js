import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { after, describe, it } from 'node:test';
import { bundle } from '../scripts/bundle.mjs';
import { onePage, pageHtml } from '../scripts/page.mjs';
import { readReel } from '../scripts/reel-file.mjs';
import { GAP, PLUGIN_SKILL, SKILL_ZIP, skillFiles, skillZip } from '../scripts/skill.mjs';
import { unzip, zip } from '../scripts/zip.mjs';
import { parseReelJson, REEL_FORMAT } from '../src/format.js';
import { createKit } from '../src/kit.js';
import { THING_GROUPS } from '../src/library.js';
import { PICTURES } from '../src/pictures.js';
import { MOVES, PLACES } from '../src/stage.js';
import { crc32 } from '../src/png.js';
import { fakeContext } from './fake-canvas.js';

const src = (name) => new URL(`../src/${name}`, import.meta.url).pathname;
const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-page-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
const tea = { format: REEL_FORMAT, title: 'Tea', scenes: [{ title: 'Kettle', caption: 'Boil it. </script> stays words.', picture: { type: 'big', text: 'BOIL' } }] };

/** The JSON in the page's <script type="application/json" id="..."> element. */
const pageJson = (page, id) => JSON.parse(new RegExp(`<script type="application/json" id="${id}">(.*?)</script>`, 's').exec(page)[1]);

describe('bundle', () => {
  it('joins modules into one script that works as they do', () => {
    const script = bundle([src('format.js')], { run: `result = __m['format.js'].parseReelJson(text).scenes[0].say;` });
    const context = { text: JSON.stringify(tea), result: null };
    runInNewContext(script, context);
    assert.equal(context.result, 'Boil it. </script> stays words.');
    assert.doesNotMatch(script, /^\s*(import|export)\b/m, 'no module syntax is left');
  });

  it('takes each module once, after the ones it needs', () => {
    const script = bundle([src('format.js'), src('reel.js')]);
    const order = [...script.matchAll(/^__m\['([a-z]+\.js)'\]/gm)].map((m) => m[1]);
    assert.deepEqual(order, ['busts.js', 'icons.js', 'library.js', 'palette.js', 'camera.js', 'calm.js', 'stage.js', 'grave.js', 'drawn.js', 'demos.js', 'pictures.js', 'figures.js', 'timing.js', 'said.js', 'transitions.js', 'words.js', 'reel.js', 'format.js']);
  });

  it('refuses forms of import and export it does not understand', () => {
    const dir = join(tmp, 'odd');
    mkdirSync(dir);
    writeFileSync(join(dir, 'a.js'), "import * as b from './b.js';\n");
    assert.throws(() => bundle([join(dir, 'a.js')]), /a\.js:1: the bundler only takes "import \{ a, b \} from/);
    writeFileSync(join(dir, 'c.js'), 'export default 3;\n');
    assert.throws(() => bundle([join(dir, 'c.js')]), /c\.js:1: the bundler only takes exported functions/);
  });
});

describe('npm run page', () => {
  it('makes a page that needs no other file', () => {
    assert.match(pageHtml({ reelJson: '{}', title: 'Save $$$ & $& more' }), /<title>Save \$\$\$ &amp; \$&amp; more<\/title>/, 'a title is never read as a pattern');
    const page = pageHtml({ reelJson: JSON.stringify(tea), title: 'Tea - pixelreel' });
    assert.doesNotMatch(page, /\b(src|href)="(?!data:)[^"#]/, 'nothing to fetch');
    assert.doesNotMatch(page, /url\('\.\.\//);
    assert.match(page, /url\('data:font\/woff2;base64,/);
    assert.match(page, /<title>Tea - pixelreel<\/title>/);
    assert.match(page, /<body data-sound="off">/, 'with no recordings, it starts quiet');
    assert.equal((page.match(/<\/script>/g) || []).length, 2, 'the bundled player cannot end its own script early');
  });

  it('carries a reel.json, its pictures and the recordings its scenes use', async () => {
    const dir = join(tmp, 'tea');
    mkdirSync(join(dir, 'audio'), { recursive: true });
    writeFileSync(join(dir, 'reel.json'), JSON.stringify({ ...tea, images: { pot: 'pot.png', web: 'https://example.com/a.png' } }));
    writeFileSync(join(dir, 'pot.png'), Buffer.from([137, 80, 78, 71]));
    writeFileSync(join(dir, 'audio', 'a.mp3'), 'ID3');
    writeFileSync(join(dir, 'audio', 'old.mp3'), 'ID3');
    writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ clips: [
      { text: 'Boil it. </script> stays words.', file: 'a.mp3', seconds: 2 },
      { text: 'Words no scene says any more.', file: 'old.mp3', seconds: 1 }
    ] }));
    const page = await onePage(dir);
    const reel = pageJson(page, 'reel-data');
    assert.equal(reel.scenes[0].caption, tea.scenes[0].caption, '"</script>" in a caption is kept safe');
    assert.deepEqual(reel.images, { pot: 'data:image/png;base64,iVBORw==', web: 'https://example.com/a.png' });
    assert.deepEqual(pageJson(page, 'reel-audio').clips, [{ text: tea.scenes[0].caption, file: 'data:audio/mpeg;base64,SUQz', seconds: 2 }]);
    assert.match(page, /<body>/, 'with recordings, the sound starts on');
    assert.match(page, /<title>Tea - pixelreel<\/title>/);
  });

  it('has its pictures timed to its voice, as the player times nothing itself', async () => {
    const dir = join(tmp, 'timed'), say = 'First you walk over there, and much later on the pot begins to glow.';
    mkdirSync(join(dir, 'audio'), { recursive: true });
    const moves = [{ do: 'walk', who: 'you', to: 'right', cue: 'walk over there' }, { do: 'glow', on: 'pot', cue: 'begins to glow' }];
    writeFileSync(join(dir, 'reel.json'), JSON.stringify({ ...tea, scenes: [{ title: 'A', caption: 'A.', say, picture: { type: 'stage', place: 'plain', things: [{ id: 'you', is: 'person', spot: 'left' }, { id: 'pot', is: 'cup', spot: 'middle' }], moves } }] }));
    writeFileSync(join(dir, 'audio', 'a.mp3'), 'ID3');
    writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ clips: [{ text: say, file: 'a.mp3', seconds: 8, said: [0.1, 0.4, 0.6, 1, 1.3, 1.6, 1.8, 2, 4, 4.4, 4.6, 5, 5.4, 6] }] }));
    const paged = pageJson(await onePage(dir), 'reel-data');
    assert.deepEqual(paged.scenes[0].picture.moves.map(({ at }) => at), [0.4, 4.8]);
    const drawnAt = ({ scenes: [scene] }) => [1, 3, 5.5].map((t) => { const g = fakeContext(); scene.draw(t, createKit(g, {}), scene); return g.rects; });
    const filmed = drawnAt(await readReel(dir, { manifest: JSON.parse(readFileSync(join(dir, 'audio', 'manifest.json'), 'utf8')) }));
    assert.deepEqual(filmed, drawnAt(parseReelJson(JSON.stringify(paged))), 'and its video is drawn the same (renderVideo)');
    assert.notDeepEqual(filmed, drawnAt(await readReel(dir)), 'which is not as it was written');
  });

  it('makes a page of a reel.js that is all data, as npm run new makes from notes', async () => {
    const dir = join(tmp, 'notes');
    mkdirSync(dir);
    writeFileSync(join(dir, 'reel.js'), "export default { title: 'Tea', scenes: [{ title: 'Boil', caption: 'Boil the kettle.', picture: { type: 'big', text: 'Boil' } }] };\n");
    const reel = pageJson(await onePage(dir), 'reel-data');
    assert.equal(reel.format, 'pixelreel/1');
    assert.deepEqual(reel.scenes[0].picture, { type: 'big', text: 'Boil' });
  });

  it('only makes pages from reels that hold no code', async () => {
    const dir = join(tmp, 'code');
    mkdirSync(dir);
    writeFileSync(join(dir, 'reel.js'), "export default { title: 'T', scenes: [{ title: 'A', caption: 'a' }, { title: 'B', caption: 'b', draw() {} }] };\n");
    await assert.rejects(onePage(dir), { message: 'code cannot be made into one page: scene 2 draws its own picture, and a page to send holds no code. Make a video of it instead (npm run video code), or give that scene a ready-made picture (docs/scenes.md).' });
    const bad = join(tmp, 'bad');
    mkdirSync(bad);
    writeFileSync(join(bad, 'reel.json'), JSON.stringify({ ...tea, format: undefined }));
    await assert.rejects(onePage(bad), (err) => err.problems?.[0].startsWith('format: say which format'));
  });
});

describe('zip', () => {
  it('stores files so any unzip tool can open them, and reads them back', () => {
    const files = [{ name: 'a/', data: '' }, { name: 'a/b.txt', data: 'hello' }, { name: 'a/c.bin', data: Uint8Array.of(0, 255) }];
    const back = unzip(zip(files));
    assert.deepEqual(back.map((f) => f.name), ['a/', 'a/b.txt', 'a/c.bin']);
    assert.equal(back[1].data.toString(), 'hello');
    assert.deepEqual([...back[2].data], [0, 255]);
    assert.equal(back[1].crc, crc32(Buffer.from('hello')));
    assert.deepEqual(zip(files), zip(files), 'the same files always make the same bytes');
  });
});

describe('the Claude skill', () => {
  const files = Object.fromEntries(skillFiles().map((f) => [f.name, f.data]));
  const skill = files['pixel-reel/SKILL.md'];

  it('is up to date: run npm run skill after changing the player or the skill', () => {
    assert.ok(readFileSync(SKILL_ZIP).equals(skillZip()), 'skill/pixel-reel.zip is out of date');
  });

  it('comes as a Claude Code plugin too, the same files unzipped', () => {
    for (const [name, data] of Object.entries(files)) {
      if (name.endsWith('/')) continue;
      assert.equal(readFileSync(join(PLUGIN_SKILL, name), 'utf8'), data, `${name} is out of date: run npm run skill`);
    }
    const root = new URL('../', import.meta.url).pathname;
    const market = JSON.parse(readFileSync(join(root, '.claude-plugin', 'marketplace.json'), 'utf8'));
    const plugin = JSON.parse(readFileSync(join(root, 'plugins', 'pixel-reel', '.claude-plugin', 'plugin.json'), 'utf8'));
    assert.deepEqual(market.plugins.map((p) => [p.name, p.source]), [['pixel-reel', './plugins/pixel-reel']]);
    assert.equal(plugin.name, 'pixel-reel');
    assert.equal(market.plugins[0].description, plugin.description);
    // with no version, Claude Code takes each commit as a new one; a version that is never raised keeps everyone on their first copy
    assert.equal('version' in plugin || 'version' in market.plugins[0], false, 'leave version out of plugin.json and marketplace.json');
  });

  it('is a skill Claude can load', () => {
    const front = /^---\nname: ([a-z0-9-]+)\ndescription: (.+)\n---\n/.exec(skill);
    assert.ok(front, 'SKILL.md starts with a name and a description');
    assert.equal(front[1], 'pixel-reel');
    assert.ok(front[2].length <= 1024, 'the description fits in 1024 characters');
    assert.deepEqual(Object.keys(files), ['pixel-reel/', 'pixel-reel/SKILL.md', 'pixel-reel/example.json', 'pixel-reel/stage.md', 'pixel-reel/make-page.mjs', 'pixel-reel/template.html']);
    // the stage's every field is in the skill itself: Claude often has no internet where it runs one
    assert.match(files['pixel-reel/SKILL.md'], /`stage\.md` beside this file/);
    assert.doesNotMatch(files['pixel-reel/SKILL.md'], /docs\/scenes\.md/);
    for (const place of Object.keys(PLACES)) assert.match(files['pixel-reel/stage.md'], new RegExp(`^- \`${place}\`: `, 'm'), place);
    for (const move of Object.keys(MOVES)) assert.match(files['pixel-reel/stage.md'], new RegExp(`^- \`${move}\` `, 'm'), move);
    for (const thing of Object.values(THING_GROUPS).flat()) assert.ok(files['pixel-reel/stage.md'].includes(`\`${thing}\``), thing);
  });

  it('documents every ready-made picture, with its fields', () => {
    for (const [type, { fields }] of Object.entries(PICTURES)) {
      const row = new RegExp(`^\\| \`${type}\` \\| (.*) \\|.*\\|$`, 'm').exec(skill);
      assert.ok(row, `SKILL.md has a row for ${type}`);
      for (const [key, want] of Object.entries(fields)) assert.ok(row[1].includes(`\`${key}${want.endsWith('?') ? '?' : ''}\``), `${type} lists ${key}`);
    }
  });

  it('has a template with one gap for the reel', () => {
    assert.equal(files['pixel-reel/template.html'].split(GAP).length, 2);
  });

  it('makes a page from the example, and lists every problem in a bad reel', () => {
    const dir = join(tmp, 'skill');
    mkdirSync(dir);
    for (const [name, data] of Object.entries(files)) if (!name.endsWith('/')) writeFileSync(join(dir, name.split('/')[1]), data);
    const ok = spawnSync(process.execPath, [join(dir, 'make-page.mjs'), join(dir, 'example.json'), join(dir, 'tea.html')], { encoding: 'utf8' });
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /^Wrote .*tea\.html: "How to make a cup of tea", 6 scenes, about 0:\d\d\.\n$/);
    const page = readFileSync(join(dir, 'tea.html'), 'utf8');
    assert.deepEqual(pageJson(page, 'reel-data'), JSON.parse(files['pixel-reel/example.json']));
    assert.match(page, /<title>How to make a cup of tea - pixelreel<\/title>/);

    writeFileSync(join(dir, 'bad.json'), JSON.stringify({ format: REEL_FORMAT, title: 'T', colour: 1, scenes: [{ title: 'A', picture: { type: 'big' } }] }));
    const bad = spawnSync(process.execPath, [join(dir, 'make-page.mjs'), join(dir, 'bad.json')], { encoding: 'utf8', cwd: dir });
    assert.equal(bad.status, 1);
    assert.equal(bad.stderr, 'This reel has problems. Fix them all, then run this again:\n' +
      '- colour: a reel has format, title, intro, note, transition, captions, language, tone, real, images, drawings, scenes, not colour\n' +
      '- scene 1: needs a caption\n- scene 1: picture.text is needed for a big picture\n');

    // a reel that is not there, or a folder that is not, is said plainly, not as a stack trace
    const missing = spawnSync(process.execPath, [join(dir, 'make-page.mjs'), join(dir, 'nothere.json')], { encoding: 'utf8', cwd: dir });
    assert.deepEqual([missing.status, missing.stderr], [1, `There is no file at ${join(dir, 'nothere.json')}. Write the reel there first, or give its path.\n`]);
    const nowhere = spawnSync(process.execPath, [join(dir, 'make-page.mjs'), join(dir, 'example.json'), join(dir, 'no', 'such', 'tea.html')], { encoding: 'utf8', cwd: dir });
    assert.deepEqual([nowhere.status, nowhere.stderr], [1, `There is no folder for ${join(dir, 'no', 'such', 'tea.html')}. Make the folder first, or write the page somewhere that is there.\n`]);

    // a reel may bring drawings of its own by name, and the page it makes carries them with it
    const bees = { format: REEL_FORMAT, title: 'Bees', drawings: { bee: { rows: ['.kk.', 'kyyk', '.kk.'] } },
      scenes: [{ title: 'A bee', caption: 'A bee.', picture: { type: 'stage', place: 'park', things: [{ id: 'b', is: 'bee', spot: 'middle' }], moves: [{ do: 'pulse', on: 'b' }] } }] };
    writeFileSync(join(dir, 'bees.json'), JSON.stringify(bees));
    const drew = spawnSync(process.execPath, [join(dir, 'make-page.mjs'), join(dir, 'bees.json'), join(dir, 'bees.html')], { encoding: 'utf8', cwd: dir });
    assert.equal(drew.status, 0, drew.stderr);
    assert.deepEqual(pageJson(readFileSync(join(dir, 'bees.html'), 'utf8'), 'reel-data').drawings, bees.drawings);
    writeFileSync(join(dir, 'wasps.json'), JSON.stringify({ ...bees, drawings: {} }));
    const undrawn = spawnSync(process.execPath, [join(dir, 'make-page.mjs'), join(dir, 'wasps.json')], { encoding: 'utf8', cwd: dir });
    assert.match(undrawn.stderr, /scene 1: picture\.things\[0\]: "bee" is not something the stage can draw/);

    // and a reel of one scene is "1 scene"
    const example = JSON.parse(files['pixel-reel/example.json']);
    writeFileSync(join(dir, 'one.json'), JSON.stringify({ ...example, scenes: example.scenes.slice(0, 1) }));
    // a compare that shows one picture twice would play, but whoever wrote it is there to mend it
    writeFileSync(join(dir, 'same.json'), JSON.stringify({ format: 'pixelreel/1', title: 'One place', scenes: [{ title: 'A', caption: 'a', picture: { type: 'compare', bad: { icon: 'document', label: 'Two folders' }, good: { icon: 'document', label: 'One folder' } } }] }));
    const same = spawnSync(process.execPath, [join(dir, 'make-page.mjs'), join(dir, 'same.json')], { encoding: 'utf8', cwd: dir });
    assert.equal(same.status, 1);
    assert.match(same.stderr, /^This reel has problems\. Fix them all, then run this again:\n- scene 1: both cards of the compare show the same picture \(document\)/);

    const one = spawnSync(process.execPath, [join(dir, 'make-page.mjs'), join(dir, 'one.json')], { encoding: 'utf8', cwd: dir });
    assert.match(one.stdout, /: "How to make a cup of tea", 1 scene, about 0:\d\d\.\n$/);
  });
});
