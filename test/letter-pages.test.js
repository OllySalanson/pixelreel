// The pages of letters people search for (service/letter-pages.mjs): what each says, where it is from, and how it is found.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { lettersHtml } from '../service/examples.mjs';
import { LASTING } from '../service/lasting.mjs';
import { letterOf, LETTERS, letterStill } from '../service/letter-pages.mjs';
import { createService } from '../service/server.mjs';
import { addressMeant, lastingPage, sitemapXml, sitePage, WATCH } from '../service/site.mjs';

const BASE = 'https://reels.example';
const unescaped = (html) => html.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
/** Everything said under a letter's film, each [heading, words], those kept behind a line with their kind too. */
const everyOne = (more) => more.flatMap(([asks, words]) => (Array.isArray(words) ? words : [[asks, words]]));
const main = (html) => unescaped(/<main[\s\S]*<\/main>/.exec(html)[0]);

describe('a letter people search for', () => {
  for (const name of LETTERS) {
    const letter = letterOf(name), page = lastingPage(name, BASE, { listed: true, here: true });
    it(`${name}: its page answers first, plays, says every word, and says who says so and on what day`, () => {
      const said = main(page);
      assert.ok(said.includes(`<h1 id="watch-title" data-quiet>${letter.question}</h1>`) && said.includes(`<p class="answer-says" data-quiet>${letter.scenes[0].say}</p>`));
      letter.scenes.forEach(({ say, caption }, i) => assert.ok(said.includes(`<p>${say}</p>`) && said.includes(`src="/watch/${name}/${i + 1}.png"`) && said.includes(`alt="${caption}"`), say));
      for (const [asks, words] of everyOne(letter.more)) assert.ok(said.includes(`<summary>${asks}</summary><p>${words}</p></details>`), asks);
      for (const { url } of letter.from) assert.ok(said.includes(`href="${url}"`) && /^https:\/\/(?:www\.gov\.uk|data\.parliament\.uk|www\.nidirect\.gov\.uk|nationaldebtline\.org|www\.carersuk\.org|taxaid\.org\.uk|www\.turn2us\.org\.uk|www\.nhs\.uk)\//.test(url), url);
      const day = new Date(`${letter.on}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
      assert.ok(said.includes(letter.from.length > 6 ? `<details class="strip-from"><summary>As it was on ${day}. See all ${letter.from.length} pages it is from</summary>` : `<p class="strip-from">As it was on ${day}: `), day);
      assert.match(letter.on, /^20\d\d-\d\d-\d\d$/);
      assert.doesNotMatch(page, /\{\{/);
    });
    it(`${name}: a search shows what it asks and what it answers, and nothing calls it a cartoon there`, () => {
      const [, title] = /<title>([^<]+)</.exec(page), [, says] = /<meta name="description" content="([^"]+)"/.exec(page), [, json] = /<script type="application\/ld\+json">(.*?)<\/script>/.exec(page), facts = JSON.parse(json);
      assert.deepEqual([unescaped(title), unescaped(says)], [`${letter.question} - Pixel Reel`, letter.says]);
      assert.ok(letter.question.length < 56 && letter.says.length >= 80 && letter.says.length <= 180, `${letter.says.length}`);
      assert.deepEqual([facts.name, facts.description, facts.uploadDate], [letter.question, letter.says, `${letter.since}T09:00:00+00:00`]);
      assert.ok(facts.duration && facts.transcript === letter.scenes.map(({ say }) => say).join(' '));
      assert.ok(sitemapXml(BASE).includes(`<loc>${BASE}/watch/${name}</loc>`));
      assert.equal(addressMeant(`/watch/${name.toUpperCase()}.`, () => false), `/watch/${name}`);
    });
    it(`${name}: no number to ring is on it but the one on the letter`, () => {
      const all = [...letter.scenes.flatMap(({ say, caption, title }) => [say, caption, title]), ...letter.more.flat(3), letter.says].join(' ');
      assert.doesNotMatch(all, /\b0\d{2,4}[ -]?\d{3}/);
    });
  }

  it('asks for the letter in the hand of whoever is reading, in the box under it, where the service makes reels, and on paper has room for what they need to do', () => {
    const here = main(lastingPage(LETTERS[0], BASE, { here: true })), away = main(lastingPage(LETTERS[0], BASE));
    assert.match(here, /<h2 class="mynotes-title" id="mynotes-title">What does your letter say\?<\/h2>/);
    assert.match(here, /<a class="btn btn-gold" href="#mynotes-box">Put your letter in<\/a>/);
    // and beside its first picture, for whoever came from a search: their letter, not any question
    for (const [page, to] of [[here, '#mynotes-box'], [away, '/#make']]) assert.ok(page.includes(`<p class="answer-own" data-quiet><a class="btn btn-paper" href="${to}">Put your letter in</a> <span>What yours says, in a cartoon like this. `), to);
    assert.match(away, /<a href="\/#make"><span>What does your letter say\?<\/span>/);
    assert.ok(here.includes('What I need to do:') && !here.includes('In your own words'));
    assert.doesNotMatch(here, /What have you always wondered/);
  });

  it('leads to the others, and is led to from Examples', () => {
    for (const name of LETTERS) {
      const to = [...lettersHtml({ besides: name }).matchAll(/href="\/watch\/([^"]+)"/g)].map(([, one]) => one);
      assert.deepEqual([to.length % 4, to.includes(name)], [0, false], 'whole rows of four');
      for (const one of LETTERS.filter((other) => other !== name)) assert.ok(to.includes(one));
      for (const one of to) assert.ok([...LETTERS, ...LASTING].includes(one));
      assert.ok([...lettersHtml({ besides: name, here: false }).matchAll(/href="\/watch\/([^"]+)"/g)].every(([, one]) => LETTERS.includes(one)), 'and to no page that is not there');
      assert.equal(lettersHtml({ besides: name, here: false }).match(/<li/g).length, 4);
      assert.ok(lettersHtml().includes(`href="/watch/${name}" data-film="-1" data-still="${name}"`), 'pressed here, it plays as its page opens');
    }
    const examples = sitePage('examples', BASE, { values: { here: 'on' } });
    for (const name of LETTERS) assert.ok(examples.includes(`href="/watch/${name}"`), name);
  });

  it('has each thing it may say, or people ask, on a line straight under its film, once, and answers under the line that is pressed', () => {
    for (const name of LETTERS) {
      const said = main(lastingPage(name, BASE)), { more, over } = letterOf(name), [part] = said.match(/<section class="section besides"[\s\S]*?<\/section>/);
      assert.ok(said.indexOf('data-asks') < said.indexOf(part) && said.indexOf(part) < said.indexOf('<ol class="strip"') && part.includes(`>${over}</h2>`), name);
      const lines = [...part.matchAll(/<details id="([^"]+)"( open)?><summary>([^<]+)<\/summary>/g)], wanted = more.flatMap(([asks, words], i) => [[`also-${i + 1}`, asks], ...(Array.isArray(words) ? words.map(([one], n) => [`also-${i + 1}-${n + 1}`, one]) : [])]);
      assert.deepEqual(lines.map(([, id, , asks]) => [id, asks]), wanted, name);
      assert.ok(more.length <= 12, `${name}: a tired reader stops long before ${more.length} lines`);
      // what to do in danger is never behind a press
      for (const [asks, words] of everyOne(more)) if (/\b999\b/.test(words)) assert.ok(lines.some(([, , open, line]) => open && line === asks), asks);
    }
    assert.ok(!main(lastingPage(LASTING[0], BASE)).includes('besides-all'), 'and a question\'s page has none');
  });

  it('opens the answer that a link names, and the line it is kept behind', async () => {
    const { openNamed } = await import('../site/js/answer.js');
    const line = (over = null) => ({ open: false, came: 0, matches: (what) => what === '.besides details', parentElement: { closest: () => over }, scrollIntoView() { assert.ok(this.open); this.came += 1; } });
    const kind = line(), one = line(kind), other = line(), all = { 'also-5': kind, 'also-5-2': one, 'also-1': other }, doc = { getElementById: (id) => all[id] ?? null };
    openNamed(doc, { hash: '#also-5-2' });
    assert.deepEqual([kind, one, other].map(({ open, came }) => [open, came]), [[true, 0], [true, 1], [false, 0]]);
    for (const hash of ['', '#', '#nothing']) openNamed(doc, { hash });
    assert.deepEqual([other.open, one.came], [false, 1]);
  });

  it('has a name no other reel of the site has', () => assert.equal(new Set([...WATCH, ...LASTING, ...LETTERS]).size, WATCH.length + LASTING.length + LETTERS.length));

  it('is served with its pictures, its voice, its own player for a frame and what a chat plays, whether or not there is a store', async () => {
    const shown = [], picture = async (raw, { still, things }) => { shown.push([raw.title, still, things]); return Buffer.from('a card'); };
    const server = createService({ baseUrl: BASE, reels: { idle: async () => {}, picture }, log: () => {}, listed: true });
    await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
    const at = `http://127.0.0.1:${server.address().port}`, [name] = LETTERS, { scenes } = letterOf(name), ask = async (path) => { const res = await fetch(`${at}${path}`); return [res.status, res.headers.get('content-type'), await res.arrayBuffer()]; };
    try {
      const png = await ask(`/watch/${name}/2.png`);
      assert.deepEqual(png.slice(0, 2), [200, 'image/png']);
      assert.ok(Buffer.from(png[2]).equals(letterStill(name, 2)));
      assert.equal((await ask(`/watch/${name}/${scenes.length + 1}.png`))[0], 404);
      assert.deepEqual((await ask(`/watch/${name}/card.png`)).slice(0, 2), [200, 'image/png']);
      assert.deepEqual(shown, [[letterOf(name).question, 0, null]], 'a link to it shows its own first picture, not one the bank has for a word in its name');
      for (const path of [`/watch/${name}`, `/watch/${name}/embed`]) assert.deepEqual((await ask(path)).slice(0, 2), [200, 'text/html; charset=utf-8'], path);
      const play = JSON.parse(Buffer.from((await ask(`/watch/${name}/play.json`))[2]));
      assert.deepEqual([play.state, play.clips.map(({ text }) => text)], ['ready', scenes.map(({ say }) => say)]);
      for (const file of ['reel.json', 'audio/manifest.json']) assert.equal((await ask(`/reels/${name}/${file}`))[0], 200, file);
      assert.equal((await ask(`/reels/${name}/draw.mjs`))[0], 404, 'and not the program that draws it');
    } finally { server.close(); }
  });

  it('is drawn by a program of its own, with what the letters share', () => {
    for (const name of LETTERS) assert.match(readFileSync(new URL(`../reels/${name}/draw.mjs`, import.meta.url), 'utf8'), /from '\.\.\/\.\.\/answers\/letter-kit\.mjs'/);
  });
});
