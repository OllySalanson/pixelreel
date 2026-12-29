// What a search finds the site's own pages by, and reads there (service/found.mjs).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ANSWERS_SINCE, cartoonFacts, SEARCHED, toldHtml } from '../service/found.mjs';
import { LASTING, lastingOf } from '../service/lasting.mjs';
import { lastingPage, SITE_PAGES, sitePage, WATCH, watchPage } from '../service/site.mjs';

const BASE = 'https://reels.example';
const told = (html) => [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(([, json]) => JSON.parse(json));
const reel = (name) => JSON.parse(readFileSync(new URL(`../reels/${name}/reel.json`, import.meta.url), 'utf8'));
const unescaped = (html) => html.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const described = (html) => unescaped(/<meta name="description" content="([^"]+)"/.exec(html)[1]);

describe('what a search shows of a page', () => {
  it('is an answer of its own for each of the site\'s reels, where every one of them said "A short cartoon with voice and captions"', () => {
    assert.deepEqual(Object.keys(SEARCHED).sort(), [...WATCH].sort());
    const says = WATCH.map((name) => described(watchPage(name, BASE)));
    assert.equal(new Set(says).size, says.length);
    for (const line of [...says, ...LASTING.map((name) => described(lastingPage(name, BASE)))]) assert.ok(line.length >= 50 && line.length <= 180, `${line.length}: ${line}`);
  });

  it('is never two pages for one search', () => {
    const titles = [...WATCH.map((name) => watchPage(name, BASE)), ...LASTING.map((name) => lastingPage(name, BASE)), ...Object.values(SITE_PAGES).map((name) => sitePage(name, BASE))].map((html) => /<title>([^<]+)</.exec(html)[1].toLowerCase());
    assert.equal(new Set(titles).size, titles.length);
  });
});

describe('what a search engine is told in its own form', () => {
  it('is that a page of a cartoon plays one: called as the page is, said in full, and played at an address that is there', () => {
    for (const name of WATCH) {
      const [facts, more] = told(watchPage(name, BASE, { listed: true })), { title, scenes } = reel(name);
      assert.equal(more, undefined, name);
      assert.deepEqual([facts['@context'], facts['@type'], facts.name, facts.description], ['https://schema.org', 'VideoObject', title, SEARCHED[name].says]);
      assert.deepEqual([facts.thumbnailUrl, facts.embedUrl], [[`${BASE}/watch/${name}/card.png`], `${BASE}/watch/${name}/embed`]);
      assert.match(facts.uploadDate, /^2026-1[12]-\d\dT09:00:00\+00:00$/);
      assert.match(facts.duration, /^PT(?:1M)?(?:[1-5]?\dS)?$/);
      for (const { say } of scenes) assert.ok(facts.transcript.includes(say), `${name}: ${say}`);
      assert.ok(!('contentUrl' in facts), 'it has no file to hand out, and says so by saying nothing');
    }
    const name = 'why-does-popcorn-pop', { question, scenes } = lastingOf(name);
    const [facts] = told(lastingPage(name, BASE, { listed: true, lasts: new Map([[question, 60]]) }));
    assert.deepEqual([facts.name, facts.description, facts.duration, facts.uploadDate], [question, scenes[0].say, 'PT1M', `${ANSWERS_SINCE}T09:00:00+00:00`]);
    assert.ok(!('duration' in told(lastingPage(name, BASE, { listed: true }))[0]), 'and no length where it is not known');
  });

  it('is the words that are heard: where there is a till its own copy of a reel is played, and its page says that one, under it too', () => {
    const door = { sitekey: 'k', ways: ['google'], signUp: true, free: { most: 3, period: 'month' }, till: { seller: { name: 'A Seller', email: 'help@example.org' }, from: ['£2'], least: '£2' } };
    const html = watchPage('pixel-reel', BASE, { listed: true, door }), [facts] = told(html), shown = unescaped(html);
    for (const { say } of reel('pixel-reel-till').scenes) assert.ok(facts.transcript.includes(say) && shown.includes(`<p class="on-screen">${say}</p>`), say);
    const before = reel('pixel-reel').scenes.map(({ say }) => say).filter((say) => !reel('pixel-reel-till').scenes.some((one) => one.say === say));
    assert.ok(before.length);
    for (const say of before) assert.ok(!facts.transcript.includes(say) && !shown.includes(say), say);
    assert.notEqual(facts.duration, told(watchPage('pixel-reel', BASE, { listed: true }))[0].duration);
  });

  it('is what the site is called, on the front page alone', () => {
    const [{ '@graph': [site, who] }] = told(sitePage('home', BASE, { listed: true }));
    assert.deepEqual([site['@type'], site.name, site.alternateName, site.url], ['WebSite', 'Pixel Reel', 'reels.example', `${BASE}/`]);
    assert.deepEqual([who['@type'], who.name, site.publisher['@id']], ['Organization', 'Pixel Reel', who['@id']]);
    for (const name of Object.values(SITE_PAGES).filter((one) => one !== 'home')) assert.deepEqual(told(sitePage(name, BASE, { listed: true })), [], name);
  });

  it('is nothing at all where the site is not listed', () => {
    assert.deepEqual([sitePage('home', BASE), watchPage('gas-meter', BASE), lastingPage('why-does-popcorn-pop', BASE)].map(told), [[], [], []]);
  });

  it('cannot end the tag it is in, whatever a line says', () => {
    const html = toldHtml(cartoonFacts(BASE, { name: 'a', title: '</script><b>', says: 'x', since: '2026-12-26', scenes: [{ say: '<!-- </script>' }], seconds: 5 }));
    assert.equal(html.match(/<\/script>/g).length, 1);
    assert.equal(told(html)[0].name, '</script><b>');
    assert.equal(told(html)[0].duration, 'PT5S');
    assert.equal(toldHtml(null), '');
  });
});
