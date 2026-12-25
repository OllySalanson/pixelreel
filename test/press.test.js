// The press page (/press): what it gives away is there to take, says what is so now, and is all in the one file it offers.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { FILM, FILM_STILL, filmPrint } from '../scripts/film.mjs';
import { offered, PRESS_PACK, pressPack, wordsOf } from '../service/press.mjs';
import { embedPage, sitePage } from '../service/site.mjs';
import { startFilm } from '../site/js/film.js';

const root = (path) => new URL(`../${path}`, import.meta.url);
const page = sitePage('press', 'https://reels.example', { values: { here: 'on' } });
/** How big a PNG is, from its own first bytes. */
const sizeOf = (file) => { const png = readFileSync(root(`site/art/${file}`)); return [png.readUInt32BE(16), png.readUInt32BE(20)]; };

describe('the press page', () => {
  it('says how to reach us in its first lines and in its last', () => {
    const main = page.slice(page.indexOf('<main'), page.indexOf('</main>')), write = 'href="mailto:hello@pixelreel.pro"';
    assert.equal(main.split(write).length - 1, 2);
    assert.ok(main.indexOf(write) < main.indexOf('daily-front'), 'before the story');
  });

  it('offers only pictures there are, big enough to print, saved under names that say what they are', () => {
    const files = offered(page), prints = files.filter(({ file }) => file.startsWith('press-'));
    assert.equal(prints.length, 7);
    for (const { file, name } of files) {
      assert.ok(existsSync(root(`site/art/${file}`)), file);
      assert.match(name, /^[a-z0-9-]+\.(png|mp4)$/);
    }
    for (const { file } of prints) assert.deepEqual(sizeOf(file), [1920, 1080], file);
    assert.equal(new Set(files.map(({ name }) => name)).size, files.length, 'no two saved under one name');
  });

  // eleven keys all called Save were "Save, Save, Save" to somebody listening, and no help to somebody who works a phone by speaking
  it('calls each Save by what it saves, and what is seen is still one word', () => {
    const saves = [...page.matchAll(/<a class="daily-save"[^>]*>([^<]*)<span class="sr-only">([^<]+)<\/span><\/a>/g)];
    assert.equal(saves.length, page.split('class="daily-save"').length - 1, 'every one');
    assert.deepEqual(new Set(saves.map(([, seen]) => seen)), new Set(['Save']));
    assert.equal(new Set(saves.map(([, , heard]) => heard)).size, saves.length, 'no two alike');
    for (const [, , heard] of saves) assert.match(heard, /^ the /);
  });

  // where an office blocks a site's letters the big name is wider than a phone, and pushed the page 177 pixels off its side
  it('lets its big name take a second line where the letters are not its own', () => {
    assert.doesNotMatch(readFileSync(root('site/css/press.css'), 'utf8').match(/\n\.daily-top h1 \{[^}]*\}/)[0], /nowrap/);
  });

  it('gives all of it in one file, words first', () => {
    assert.ok(page.includes(`href="${PRESS_PACK}"`));
    const pack = pressPack(page, 'https://reels.example'), names = pack.toString('latin1');
    assert.equal(pack.readUInt32LE(0), 0x04034b50, 'a zip');
    for (const name of ['Read me first.txt', ...offered(page).map((one) => one.name)]) assert.ok(names.includes(`Pixel Reel/${name}`), name);
    const words = wordsOf(page, 'https://reels.example');
    assert.match(words, /^Pixel Reel\nhttps:\/\/reels\.example\n\nIn one line\nPixel Reel turns anything wordy into a short cartoon, read to you in a warm voice\.\n/);
    for (const name of ['In a paragraph', 'Is it AI?', 'Who it is for', 'What it costs']) assert.ok(words.includes(`\n${name}\n`), name);
    assert.ok(words.endsWith('\nWrite to us\nhello@pixelreel.pro\n'));
    assert.doesNotMatch(words, /[<>{}]|&\w+;/, 'plain words');
  });

  it('gives away a film made from the reel as it is now', () => {
    // the film is a copy: for a month it told writers "It's free" and "just ask Claude" after neither was so (24 Dec 2026)
    assert.ok(readFileSync(root(FILM)).includes(filmPrint()), `reels/pixel-reel-till has changed since ${FILM} was made: npm run film`);
    assert.ok(existsSync(root(FILM_STILL)));
    const said = JSON.parse(readFileSync(root('reels/pixel-reel-till/reel.json'), 'utf8')).scenes.map(({ caption, say }) => `${caption} ${say}`).join(' ');
    assert.doesNotMatch(said, /it'?s free(?! to try)|just ask Claude|watch it\. don'?t read it/i);
  });

  it('shows the film as its own picture until it is played, and the browser\'s keys only then', () => {
    assert.match(page, /<div class="daily-screen" data-film>\s*<video controls preload="none"/, 'with no scripts it has them from the first');
    assert.match(page, /<button class="btn btn-gold daily-play" type="button" hidden>Play<\/button>/);
    let press = null, played = 0, focused = 0;
    const film = { controls: true, focus() { focused += 1; }, play() { played += 1; return Promise.reject(new Error('refused')); } }, key = { hidden: true, addEventListener: (name, run) => { press = run; } };
    startFilm({ querySelector: (what) => (what === 'video' ? film : key) });
    assert.deepEqual([film.controls, key.hidden, played], [false, false, 0], 'nothing plays unasked');
    press();
    assert.deepEqual([film.controls, key.hidden, played, focused], [true, true, 1, 1]);
    assert.doesNotThrow(() => startFilm(null));
  });

  it('gives a frame of that reel for a writer\'s own page', () => {
    const code = /<code id="press-frame" translate="no" hidden>([\s\S]*?)<\/code>/.exec(page)[1];
    assert.match(code, /&lt;iframe src=&quot;https:\/\/reels\.example\/watch\/pixel-reel\/embed&quot;/);
    // and the page in it asks for that reel's lines at its own address, never a made reel's
    assert.match(embedPage('https://reels.example', { id: 'pixel-reel', title: 'What is Pixel Reel?', at: '/watch/pixel-reel' }), /data-embed="pixel-reel" data-at="\/watch\/pixel-reel"/);
    assert.match(readFileSync(root('site/js/embed.js'), 'utf8'), /inquire\(`\$\{at\}\/play\.json`/);
  });
});
