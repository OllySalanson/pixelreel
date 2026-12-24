// The credits page (site/pages/credits.html, service/crowd.mjs, site/js/crowd.js): a crowd of narrators who do not exist, whose voices each one's is,
// and every word of the whole of it (site/pages/credits.md) under them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { crowdHtml, DRESSED } from '../service/crowd.mjs';
import { markdownHtml, NARRATORS, pageFacts, sitePage } from '../service/site.mjs';
import { bubbleSays, personAfter } from '../site/js/crowd.js';
import { WEARS } from '../src/library.js';

const AT = 'https://reels.example';
const words = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#\d+;/g, ' ').replace(/\s+/g, ' ');
const people = (html) => [...html.matchAll(/<button class="nobody" type="button" ([^>]*)>/g)].map(([, given]) => Object.fromEntries([...given.matchAll(/([a-z-]+)="([^"]*)"/g)].map(([, name, value]) => [name, value])));

describe('the credits page', () => {
  it('has every narrator in the crowd, once, dressed as something there is', () => {
    assert.deepEqual(Object.keys(DRESSED).toSorted(), Object.keys(NARRATORS).toSorted());
    for (const [name, [wears, skin, hair]] of Object.entries(DRESSED)) {
      assert.ok(Object.hasOwn(WEARS, wears) && WEARS[wears], `${name} wears ${wears}`);
      assert.ok(['light', 'medium', 'deep'].includes(skin) && ['black', 'brown', 'blonde', 'ginger', 'grey'].includes(hair), `${name} has a skin and hair there are`);
    }
    assert.equal(new Set(Object.values(DRESSED).map(([wears]) => wears)).size, Object.keys(DRESSED).length, 'no two dressed the same');
    const all = people(sitePage('credits', AT));
    assert.deepEqual(all.map((one) => one['data-hello']).toSorted(), Object.values(NARRATORS).map(({ hello }) => hello).toSorted());
  });

  it('says of each whose voice it is, and never that a voice with somebody real behind it has nobody', () => {
    const by = Object.fromEntries(people(sitePage('credits', AT)).map((one) => [one['data-who'].toLowerCase(), one]));
    for (const [name, { from }] of Object.entries(NARRATORS)) {
      const { 'data-whose': whose, 'aria-label': label } = by[name];
      assert.match(whose, /^A computer voice/, name);
      assert.match(whose, { speechify: /made by Speechify\.$/, vctk: /somebody real, in Edinburgh\. We are not told who\.$/, 'voice-zero': /learnt to talk from (Peter Yearsley|Stuart Bell), who is real\.$/ }[from], name);
      assert.ok(label.endsWith(whose), 'and a screen reader is told it too');
    }
    assert.match(by.peter['data-whose'], /Peter Yearsley/);
    assert.match(by.stuart['data-whose'], /Stuart Bell/);
    assert.deepEqual(bubbleSays({ who: 'Peter', kind: 'British, warm', whose: 'A computer voice.' }), ["Hello. I'm Peter.", 'British, warm. A computer voice.']);
    assert.deepEqual(bubbleSays({ who: 'You' }), ['That is you.', 'The only one here who exists.']);
  });

  it('offers to have somebody read yours only where they can, and a reel is made', () => {
    const able = (given) => people(sitePage('credits', AT, given)).filter((one) => one['data-reads']).map((one) => one['data-reads']).toSorted();
    assert.deepEqual(able({ values: { here: 'on' }, narrators: ['imogen', 'hugh'], usual: 'imogen' }).filter((name) => name !== 'peter'), ['hugh', 'imogen']);
    assert.deepEqual(able({ narrators: ['imogen', 'hugh'], usual: 'imogen' }), []);
    assert.match(sitePage('credits', AT), /<a class="btn btn-gold" href="\/#make" data-crowd-reads hidden>/);
  });

  it('is one stop for Tab, and the arrows go round it without falling off', () => {
    const html = crowdHtml(NARRATORS, [], () => '');
    assert.equal(html.match(/<button/g).length - html.match(/tabindex="-1"/g).length, 1);
    assert.deepEqual([['ArrowRight', 0], ['ArrowLeft', 0], ['ArrowDown', 2], ['ArrowUp', 2], ['ArrowDown', 57], ['Home', 40], ['End', 4], ['ArrowRight', 59]].map(([key, at]) => personAfter(key, at, 60, 15)), [1, 0, 17, 2, 57, 0, 59, 59]);
    assert.equal(personAfter('Enter', 3, 60, 15), null, 'a press stays a press');
  });

  it('keeps every word of the whole of it under the crowd, and names the real people first', () => {
    const page = sitePage('credits', AT), full = words(page.slice(page.indexOf('id="all"')));
    for (const line of words(markdownHtml(pageFacts(readFileSync(new URL('../site/pages/credits.md', import.meta.url), 'utf8')).body.replace(/^# .+$/m, ''))).split(/(?<=\.) /)) assert.ok(full.includes(line.trim()), line);
    const real = words(page.slice(page.indexOf('id="real-title"'), page.indexOf('id="all"')));
    for (const name of ['Bonnie Shaver-Troup', 'Thomas Jockin', 'Peter Yearsley', 'Stuart Bell', 'Junichi Yamagishi', 'Christophe Veaux', 'Kirsten MacDonald', 'Abbie Gonzalez', 'Ray Larabie', 'Panayiotis Lipiridis']) assert.ok(real.includes(name), name);
    assert.equal(page.match(/<h1/g).length, 1);
    assert.doesNotMatch(page, /\{\{/);
    assert.match(page, /<script type="module" src="[^"]*\/crowd\.js"><\/script>/, 'module: only fetches it early');
    assert.match(page, /data-read-page/);
  });
});
