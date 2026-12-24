import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { createKit } from '../src/kit.js';
import { BACKCHAT, backchatFor, GRUMBLES, LINE_MOST, REELIE_SAYS, thingsOf } from '../service/backchat.mjs';
import { sitePage, TRY_KEPT, TRY_MORE, TRY_ONE } from '../service/site.mjs';
import { BOW_LASTS, castOf, paintBow, placesOn, saidFor, STAGE } from '../site/js/bow.js';
import { askName, babble, lineSaid, pitchOf } from '../site/js/cast.js';
import { skyWords } from '../site/js/making.js';
import { fakeContext } from './fake-canvas.js';

const root = (path) => new URL(`../${path}`, import.meta.url);
const offered = [...TRY_ONE, ...TRY_MORE], lines = Object.entries(BACKCHAT).flatMap(([question, all]) => Object.entries(all).map(([who, line]) => ({ question, who, line })));
const stage = (...things) => ({ title: 'One', caption: 'A caption.', say: `Somebody says it of ${things.join(' and ')}.`, picture: { type: 'stage', place: 'plain', things: things.map((is) => ({ is, id: is })) } });
const tea = { title: 'How tea is made', scenes: [stage('kettle', 'mug'), stage('kettle', 'woman'), stage('kettle', 'tick', 'reelie')] };

describe('what the cast say for themselves (service/backchat.mjs)', () => {
  it('has a line for every question on the home page but the one about debt, each short enough to be read in the sky, and in plain words', () => {
    const listed = new Set([...offered, ...TRY_KEPT]);
    assert.deepEqual(offered.filter((question) => !Object.hasOwn(BACKCHAT, question)), ['How does a small debt grow so big?'], 'no joke is made of debt');
    for (const { question, who, line } of lines) {
      assert.ok(listed.has(question), `${question} is on no list, so no reel of it is kept ready`);
      assert.ok(line.length <= LINE_MOST, `${line.length} letters: ${line}`);
      assert.doesNotMatch(line, /\u2014|!/, line);
      assert.match(who, /^[a-z-]+( [a-z-]+)*$/, who);
    }
    assert.equal(new Set(lines.map(({ line }) => line)).size, lines.length, 'no two are the same');
    assert.ok(lines.filter(({ line }) => /Ask me why\.$/.test(line)).length < lines.length / 2, 'nor always the same way out: line after line of it sounds like a machine');
    for (const line of Object.values(GRUMBLES).flat()) assert.ok(line.length <= LINE_MOST, line);
  });

  it('gives a thing with a question of its own that question, where its reel is ready, and anything else a grumble about the show', () => {
    const all = backchatFor(tea, { id: 'abc', ready: offered, seconds: [8, 8, 8] });
    assert.deepEqual(Object.keys(all).sort(), ['kettle', 'mug', 'reelie'], 'never a person, nor a sign');
    assert.deepEqual(all.kettle, { says: 'I go quiet, then I boil. So does Nan. Ask me why.', asks: 'Why do kettles go quiet before they boil?' });
    assert.equal(all.mug.asks, 'How do they get the caffeine out of coffee?');
    assert.ok(REELIE_SAYS.includes(all.reelie.says) && offered.includes(all.reelie.asks));
    assert.equal(all.reelie.then.length, 2, 'pressed again, he knows another');
    assert.equal(new Set([...Object.values(all), ...all.reelie.then].map(({ asks }) => asks)).size, 5, 'no two ask the same');
    assert.deepEqual(Object.keys(backchatFor({ scenes: [] }, { id: 'abc', ready: offered })), ['reelie'], 'with nobody else in it, he has');
    const none = backchatFor(tea, { id: 'abc', ready: [], seconds: [8, 8, 8] });
    assert.deepEqual(Object.keys(none).sort(), ['kettle', 'mug']);
    for (const { says, asks } of Object.values(none)) { assert.equal(asks, undefined); assert.doesNotMatch(says, /\{|Ask me/); }
  });

  it('never asks what has just been answered, nor a question whose reel is not offered', () => {
    const popped = { title: 'Why does popcorn pop?', scenes: [stage('popcorn', 'cloud'), stage('popcorn')] };
    const all = backchatFor(popped, { id: 'x', about: { asked: 'Why does popcorn pop?', title: 'Why does popcorn pop?' }, ready: [...offered, ...TRY_KEPT], seconds: [5, 5] });
    assert.equal(all.popcorn.asks, undefined);
    assert.equal(all.cloud.asks, undefined, 'its pictures are not good enough to offer yet');
  });

  it('says nothing at all after a reel about loss, illness, trouble or the law, but does after one of the site\'s own', () => {
    for (const about of [{ topic: 'health' }, { topic: 'law' }, { careful: true }, { asked: 'What happens at a funeral?' }, { title: 'Redundancy, step by step' }]) assert.deepEqual(backchatFor(tea, { id: 'abc', about, ready: offered }), {}, JSON.stringify(about));
    assert.notDeepEqual(backchatFor(tea, { id: 'abc', about: { asked: 'Why do paper cuts hurt so much?', topic: 'health' }, ready: offered }), {});
  });

  it('goes by what a thing is drawn as, never by its label, and tells of the show as it was', () => {
    const odd = { title: 'Odd', scenes: [stage('coffin', 'sofa'), stage('sofa')] };
    odd.scenes[0].picture.things[0].label = 'Bed';
    assert.equal(backchatFor(odd, { id: 'abc', ready: offered, seconds: [6.4, 5] }).coffin.asks, undefined);
    assert.deepEqual(thingsOf(odd, [6.4, 5]), [{ is: 'coffin', scenes: 1, seconds: 6.4 }, { is: 'sofa', scenes: 2, seconds: 11.4 }]);
    const said = new Set(Array.from({ length: 40 }, (_, i) => backchatFor(odd, { id: String.fromCharCode(65 + i), seconds: [6.4, 5] }).coffin.says));
    assert.ok(said.has('I was on for 6 seconds. Did you blink?'), [...said].join(' / '));
    assert.ok(said.size > 6, 'and not always the same');
  });
});

describe('the cast answer back at the end of a reel (site/js/cast.js)', () => {
  const cast = castOf({ scenes: [stage('kettle', 'mug')] }), kinds = { reelie: 'asks', kettle: 'asks', mug: 'says' }, line = 'I had a line. They cut it.';
  const drawn = (how) => { const g = fakeContext(); paintBow(createKit(g), { cast, words: 'Boiling water does it.', ...how }); return JSON.stringify([g.rects, g.texts]); };

  it('draws the end as it was where nobody has anything to say, and changes nothing after the bow until somebody is pressed', () => {
    assert.equal(drawn({ t: 9 }), drawn({ t: 9, talk: null }));
    const talk = { kinds, heard: new Set(), now: null };
    assert.notEqual(drawn({ t: BOW_LASTS, talk }), drawn({ t: BOW_LASTS }), 'a mark over each');
    assert.equal(drawn({ t: BOW_LASTS, talk, still: true }), drawn({ t: BOW_LASTS + 60, talk, still: true }));
  });

  it('says a line a letter at a time, whole at once held still', () => {
    const at = (since, still = false) => drawn({ t: 9, still, talk: { kinds, heard: new Set(['mug']), now: { is: 'mug', line, since } } });
    assert.notEqual(at(0.3), at(saidFor(line) + 1));
    assert.equal(at(saidFor(line) + 1), at(saidFor(line) + 5));
    assert.equal(at(0, true), at(9, true));
  });

  it('puts a key over each of them, where they stand, wide enough for a finger, none over another', () => {
    const places = placesOn(cast);
    assert.deepEqual(places.map(({ is }) => is), ['reelie', 'kettle', 'mug']);
    places.forEach((place, i) => { if (i) assert.equal(place.x, places[i - 1].x + places[i - 1].w + 6); assert.ok(place.w + 6 >= 18 && place.h <= STAGE, place.is); });
    assert.deepEqual([askName('reelie'), askName('frying-pan')], ['Ask Reelie', 'Ask the frying pan']);
  });

  it('writes every line there is across the sky in letters no smaller than a reel\'s own', () => {
    const px = createKit(fakeContext());
    for (const one of [...lines.map((each) => each.line), ...Object.values(GRUMBLES).flat(), ...REELIE_SAYS.flatMap((says) => offered.map((asks) => lineSaid({ says, asks }, 'reelie')))]) {
      const { size, lines: rows } = skyWords(px, one);
      assert.ok(size >= 16 && !rows.join('').includes('\u2026'), `${size}: ${one}`);
    }
  });

  it('babbles higher the smaller it is, one noise a syllable, all while the line is said', () => {
    assert.ok(pitchOf(24) > pitchOf(80));
    const noises = babble(line, 40);
    assert.ok(noises.length >= 6 && noises.length <= 9, `${noises.length} for seven syllables`);
    assert.ok(noises.every(({ at, hz }) => at >= 0 && at < saidFor(line) && hz > 90 && hz < 800));
  });

  it('is never there but on one of the site\'s own questions, unchanged, whatever it is called', () => {
    const watch = readFileSync(root('site/js/watch.js'), 'utf8'), server = readFileSync(root('service/server.mjs'), 'utf8');
    assert.match(watch, /const theirs = !moment\.bows \|\| play\.changed \|\| [^\n]*\n[^\n]*\n {4}talks = !theirs && moment\.plays && maker && /, 'nobody to press, nor on a typed one that only has its bow');
    assert.match(server, /if \(rest === 'cast\.json'\) \{[^}]*?\|\| !await isPlayful\(reels, id, status\) \? null/, 'and nothing for them to say, should a page of an older kind ask (test/saved.test.js asks it)');
  });

  it('is on a reel\'s page for whoever made it, unseen until there is something to say, and never where the page is sad or says who to ring', () => {
    const page = sitePage('reel', 'https://reels.example', { values: { reelid: 'a'.repeat(22), reeltitle: 'Tea' } }), watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(page, /<div class="cast" id="cast" role="group" aria-label="The cast" hidden><\/div>/);
    assert.match(page, /data-cast-watch hidden><span class="on">Watch it now<\/span><span>Starting<\/span>/);
    assert.match(page, /<p class="sr-only" id="cast-says" role="status"><\/p>/);
    assert.match(watch, /\n {4}talks = !theirs && moment\.plays && maker && taught && holdsCast && !urgent && !helped && helpBox\?\.hidden !== false && !sad\(/);
    assert.match(watch, /helped = now;\n {4}talks\?\.hush\(\);/, 'nor once it does, on a page that is told so later');
    assert.match(readFileSync(root('site/js/cast.js'), 'utf8'), /dataset\.sound === 'off'/, 'sound off, they say it without a sound');
  });
});
