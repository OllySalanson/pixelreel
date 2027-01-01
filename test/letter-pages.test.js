// The pages of letters people search for (service/letter-pages.mjs): what each says, where it is from, and how it is found.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { lettersHtml } from '../service/examples.mjs';
import { LASTING } from '../service/lasting.mjs';
import { letterOf, LETTERS, letterStill } from '../service/letter-pages.mjs';
import { LINES } from '../service/official.mjs';
import { createService } from '../service/server.mjs';
import { addressMeant, lastingPage, sitemapXml, sitePage, WATCH } from '../service/site.mjs';

const BASE = 'https://reels.example';
const unescaped = (html) => html.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const main = (html) => unescaped(/<main[\s\S]*<\/main>/.exec(html)[0]);

describe('a letter people search for', () => {
  for (const name of LETTERS) {
    const letter = letterOf(name), page = lastingPage(name, BASE, { listed: true, here: true });
    it(`${name}: its page answers first, plays, says every word, and says who says so and on what day`, () => {
      const said = main(page);
      assert.ok(said.includes(`<h1 id="watch-title" data-quiet>${letter.question}</h1>`) && said.includes(`<p class="answer-says" data-quiet>${letter.scenes[0].say}</p>`));
      letter.scenes.forEach(({ say, caption }, i) => assert.ok(said.includes(`<p>${say}</p>`) && said.includes(`src="/watch/${name}/${i + 1}.png"`) && said.includes(`alt="${caption}"`), say));
      for (const [asks, words] of letter.more) assert.ok(said.includes(`<summary>${asks}</summary><p>${words}</p>`), asks);
      for (const { url } of letter.from) assert.ok(said.includes(`href="${url}"`) && /^https:\/\/(?:www\.gov\.uk|data\.parliament\.uk|www\.nidirect\.gov\.uk|nationaldebtline\.org|www\.carersuk\.org|taxaid\.org\.uk|www\.turn2us\.org\.uk|www\.nhs\.uk|stopthinkfraud\.campaign\.gov\.uk|bills\.parliament\.uk|www\.legislation\.gov\.uk)\//.test(url), url);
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
      const all = [...letter.scenes.flatMap(({ say, caption, title }) => [say, caption, title]), ...letter.more.flatMap(([asks, words]) => [asks, words]), letter.says].join(' ');
      assert.doesNotMatch(all, /\b0\d{2,4}[ -]?\d{3}/);
    });
    it(`${name}: where it sends somebody is a key to press there, to an official page or a number read off one`, () => {
      const rings = new Set(Object.values(LINES).flatMap(({ says }) => [...says.matchAll(/\{([^}|]+)/g)].map(([, ring]) => ring))), asked = [...letter.more, ...(letter.first ?? []).map(([says, keys]) => [says, says, keys])];
      for (const [asks, , keys = []] of asked) for (const key of keys) {
        if (!Array.isArray(key)) { assert.ok(key === 'emergency' || LINES[key], `${asks}: ${key}`); continue; }
        assert.match(key[1], /^(?:#also-\d+$|https:\/\/(?:www\.gov\.uk|(?:coldweatherpayments|find-your-nearest-jobcentre)\.dwp\.gov\.uk|www\.gov\.wales|www\.mygov\.scot|(?:www\.nidirect|www\.communities-ni)\.gov\.uk|bills\.parliament\.uk|www\.citizensadvice\.org\.uk|www\.trussell\.org\.uk)\/)/, asks);
        assert.ok(key[0].length <= 45, key[0]);
        if (key[1].startsWith('#')) assert.ok(page.includes(`id="${key[1].slice(1)}"`), key[1]);
      }
      const told = [...page.matchAll(/<a class="btn btn-paper" href="tel:(\d+)">([^<]+)<\/a>/g)];
      for (const [, to, shown] of told) assert.ok(shown === 'Ring 999' ? to === '999' : rings.has(shown) && to === shown.replace(/\D/g, ''), shown);
      for (const [asks, words, keys] of letter.more) if (/\bring HMRC\b|\btell HMRC\b/i.test(words) && letter.go !== undefined) assert.ok(keys?.length, asks);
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
      const lines = [...part.matchAll(/<details id="([^"]+)"( open)?><summary>([^<]+)<\/summary><p>/g)];
      assert.deepEqual(lines.map(([, id, , asks]) => [id, asks]), more.map(([asks], i) => [`also-${i + 1}`, asks]), `${name}: one press, and no line that only opens on more lines`);
      // what to do in danger, or with money going out this minute, is never behind a press
      for (const [asks, words] of more) if (/\b999\b|ring your bank now/i.test(words)) assert.ok(lines.some(([, , open, line]) => open && line === asks), asks);
    }
    assert.match(readFileSync(new URL('../site/css/besides.css', import.meta.url), 'utf8'), /html:has\(\.besides\) \{ scroll-behavior: auto; \}/, 'gone to by a jump, as a glide stops halfway on an iPhone');
    assert.ok(!main(lastingPage(LASTING[0], BASE)).includes('besides-all'), 'and a question\'s page has none');
  });

  it('opens the answer that a link names, and goes to it', async () => {
    const { openNamed } = await import('../site/js/answer.js');
    const line = () => ({ open: false, came: 0, matches: (what) => what === '.besides details', scrollIntoView() { assert.ok(this.open); this.came += 1; } });
    const one = line(), other = line(), title = { ...line(), matches: () => false }, all = { 'also-2': one, 'also-1': other, 'watch-title': title }, doc = { getElementById: (id) => all[id] ?? null };
    for (const hash of ['#also-2', '', '#', '#nothing', '#watch-title']) openNamed(doc, { hash });
    assert.deepEqual([one, other, title].map(({ open, came }) => [open, came]), [[true, 1], [false, 0], [false, 0]]);
  });

  it('says beside a number whether its line is shut, or shuts early today, by the clock of whoever reads', async () => {
    const { sayWhenShut } = await import('../site/js/answer.js'), [, kept] = /data-hours="([^"]+)"/.exec(lastingPage('why-has-my-tax-code-gone-down', BASE));
    const at = (now) => { const said = [], hours = { dataset: { hours: unescaped(kept) }, after: (_, { className, textContent }) => said.push(className, textContent) }; sayWhenShut({ querySelectorAll: () => [hours], createElement: () => ({}) }, Date.parse(now)); return said; };
    assert.deepEqual(at('2026-12-30T10:00Z'), []);
    assert.deepEqual(at('2026-12-31T10:00Z'), ['go-shut', 'Open until 4pm today.']);
    assert.deepEqual(at('2026-12-31T16:30Z'), ['go-shut', 'Shut now. Opens 8am on Monday.']);
    assert.deepEqual(at('2027-01-05T07:00Z'), ['go-shut', 'Shut now. Opens 8am today.']);
  });

  it('has help for somebody cold this minute over the film, before anything has to be pressed or scrolled to', () => {
    const said = main(lastingPage('why-no-cold-weather-payment', BASE)), [go] = said.match(/<div class="answer-go"[\s\S]*?<\/div>/);
    assert.ok(said.indexOf(go) < said.indexOf('data-asks'));
    const [danger] = said.match(/<div class="answer-danger"[\s\S]*?<\/div>/);
    assert.ok(danger.includes('href="tel:999"') && said.indexOf(danger) < said.indexOf('class="answer-says"'), '999 over the answer: under it, a phone held on its side did not show it');
    assert.ok(!go.includes('tel:999') && go.includes('href="#also-2"') && go.includes('href="https://coldweatherpayments.dwp.gov.uk/"'));
    assert.ok(!main(lastingPage('what-is-a-p800-letter', BASE)).match(/answer-(?:go|danger)/), 'and nothing where a letter has none');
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
