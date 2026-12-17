import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { DiskStore } from '../service/store.mjs';
import { BANK_DIR } from '../service/bank.mjs';
import { ASKED, DRAWING, readAsked, readWanted, WANTED, wantedInWords, wantedList, wantedReport } from '../service/wanted.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-wanted-test-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let stores = 0;
const freshStore = () => new DiskStore(join(tmp, `store-${++stores}`));

describe('the pictures wanted', () => {
  it('counts each reel that lacked a name, with the days it was asked for and what stood in for it last', async () => {
    const store = freshStore(), clock = { now: Date.UTC(2026, 11, 17, 9) };
    const wanted = wantedList(store, { now: () => clock.now });
    await wanted.note({ cards: ['nectar-drop'], standIns: { wyvern: 'dragon' }, places: ['ice-rink'] });
    clock.now += 86_400_000;
    await wanted.note({ cards: ['wyvern'], standIns: {} });
    assert.deepEqual(await readWanted(store), {
      'nectar-drop': { asked: 1, first: '2026-12-17', last: '2026-12-17' },
      wyvern: { asked: 2, first: '2026-12-17', last: '2026-12-18' },
      'ice-rink': { asked: 1, first: '2026-12-17', last: '2026-12-17', place: true }
    });
  });

  it('loses no note to another made at the same time, and keeps only plain names', async () => {
    const store = freshStore(), wanted = wantedList(store);
    await Promise.all(Array.from({ length: 5 }, () => wanted.note({ cards: ['tern', 'Not a name!', ''] })));
    assert.deepEqual(Object.keys(await readWanted(store)), ['tern']);
    assert.equal((await readWanted(store)).tern.asked, 5);
  });

  it('writes nothing for a reel that lacked nothing, and never throws when the store fails', async () => {
    const store = freshStore(), lines = [];
    await wantedList(store).note({});
    assert.equal(await store.get(WANTED), null);
    store.put = async () => { throw new Error('the bucket is unreachable'); };
    await wantedList(store, { log: (line) => lines.push(line) }).note({ cards: ['tern'] });
    assert.deepEqual(lines, ['the pictures wanted could not be noted: the bucket is unreachable']);
  });

  it('reads as none when there is no list, or it is not one', async () => {
    const store = freshStore();
    assert.deepEqual(await readWanted(store), {});
    for (const bad of ['not json', '[1, 2]', 'null']) {
      await store.put(WANTED, bad);
      assert.deepEqual(await readWanted(store), {}, bad);
    }
  });
});

describe('the report for a maintainer', () => {
  const list = {
    tern: { asked: 2, first: '2026-12-16', last: '2026-12-17', as: 'seagull' },
    'nectar-drop': { asked: 5, first: '2026-12-10', last: '2026-12-16' },
    'ice-rink': { asked: 2, first: '2026-12-16', last: '2026-12-16', place: true },
    blanket: { asked: 8, first: '2026-12-11', last: '2026-12-15' },
    'Bad name': { asked: 9 }
  };

  it('puts the names most asked for first, and leaves out those drawn since', () => {
    const { names, drawn, estimate } = wantedReport(list, { has: (name) => name === 'blanket' });
    assert.deepEqual(names.map((one) => [one.name, one.asked]), [['nectar-drop', 5], ['tern', 2], ['ice-rink', 2]], 'by how often, then the latest asked');
    assert.deepEqual(names[1], { name: 'tern', asked: 2, first: '2026-12-16', last: '2026-12-17', as: 'seagull', place: false });
    assert.equal(drawn, 1);
    assert.equal(estimate.names, 3);
  });

  it('says what drawing them would take, from what the bank\'s lots took', () => {
    const many = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [`thing-${i}`, { asked: 1, last: '2026-12-17' }]));
    const { estimate } = wantedReport(many);
    assert.deepEqual(estimate, { names: 100, weekly: DRAWING.weekly.map((each) => Number((each * 100 * 100).toFixed(1))), minutes: [60, 90], known: 50 });
    assert.deepEqual(estimate.weekly, [3, 6]);
  });

  it('puts the pictures asked for by hand first, with why, and with what reels asked for them too', () => {
    const asked = [{ name: 'blue-light-ray', says: 'a ray of blue light from the Sun', why: 'a siren stood for the blue light of the sky', day: '2026-12-17' }, { name: 'tern', says: 'a tern', why: 'seagulls are not terns', day: '2026-12-17' }];
    const { names } = wantedReport(list, { asked, has: (name) => name === 'blanket' });
    assert.deepEqual(names.map((one) => [one.name, one.asked, one.why ?? null]), [['tern', 2, 'seagulls are not terns'], ['blue-light-ray', 0, 'a siren stood for the blue light of the sky'], ['nectar-drop', 5, null], ['ice-rink', 2, null]]);
    assert.equal(wantedInWords({ names, drawn: 0, estimate: wantedReport(list).estimate }).split('\n')[1], '   0  blue-light-ray (a ray of blue light from the Sun), asked for by hand on 2026-12-17: a siren stood for the blue light of the sky');
    assert.equal(wantedReport({}, { asked, has: () => true }).names.length, 0, 'drawn since, it is wanted no more');
  });

  it('reads the pictures asked for by hand from the bank, every line of them, and none that is not one', () => {
    const lines = readFileSync(new URL(`../bank/${ASKED}`, import.meta.url), 'utf8').split('\n').filter(Boolean);
    assert.equal(readAsked(BANK_DIR).length, lines.length);
    for (const name of ['blue-light-ray', 'red-light-ray', 'sunbeams']) assert.ok(readAsked(BANK_DIR).some((one) => one.name === name), name);
    const dir = mkdtempSync(join(tmp, 'asked-'));
    assert.deepEqual(readAsked(dir), []);
    writeFileSync(join(dir, ASKED), `${JSON.stringify({ name: 'tern', says: 'a tern', why: 'x', day: '2026-12-17' })}\nnot json\n${JSON.stringify({ name: 'Bad name', says: 'a', why: 'b', day: 'c' })}\n${JSON.stringify({ name: 'gull', says: 'a gull' })}\n`);
    assert.deepEqual(readAsked(dir).map((one) => one.name), ['tern']);
  });

  it('is put in words, one name a line, then the whole', () => {
    const words = wantedInWords(wantedReport(list, { has: (name) => name === 'blanket' }));
    assert.equal(words.split('\n')[0], '   5  nectar-drop, a plain card meanwhile, last asked 2026-12-16');
    assert.match(words, /^ {3}2 {2}tern, shown as seagull meanwhile, last asked 2026-12-17$/m);
    assert.match(words, /^ {3}2 {2}ice-rink \(a place\), a plain stage meanwhile/m);
    assert.match(words, /^3 pictures wanted, asked for 9 times in all\.$/m);
    assert.match(words, /^Drawing them all in Claude Code sessions: about 0\.1 to 0\.2% of a week's use, about 5 minutes, in lots of 50; about 2 of them would be known and go in at the first go\.$/m);
    assert.match(words, /^1 more was asked for and has been drawn since\.$/m);
    assert.equal(wantedInWords(wantedReport({})), 'Nothing is wanted: no reel has asked for a picture the bank lacks, or every one has been drawn since.');
  });
});
