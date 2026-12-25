import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { CHECK_TITLE, daySummary, entryOf, isOurs, madeOf, whereFrom, handleDaybook, hadRight, NO_MAIL, plainName, sendSummary, summaryHtml, summaryOf, summaryText, topicOf, unnamed, wantedOver } from '../service/daybook.mjs';
import { EXAMPLE_REEL, EXAMPLE_STAGE_REEL } from '../service/mcp.mjs';
import { Reels } from '../service/reels.mjs';
import { DiskStore } from '../service/store.mjs';
import { readWanted } from '../service/wanted.mjs';
import { addToLibrary, drawingProblems, libraryHas, libraryName, LIBRARY_FILE, recognised } from '../scripts/drawer.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-daybook-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

/** A store with a day's book: one reel with the right drawings, one that wished for two. */
async function bookedStore() {
  const store = new DiskStore(join(tmp, `s${Math.random()}`));
  await store.put('daybook/2026-11-26/a.json', JSON.stringify({ id: 'a', at: '2026-11-26T09:00:00Z', ...entryOf(EXAMPLE_STAGE_REEL, { how: 'website', topic: 'bills' }), critic: { faults: 2, mended: true, wishes: [] } }));
  await store.put('daybook/2026-11-26/b.json', JSON.stringify({ id: 'b', at: '2026-11-26T10:00:00Z', ...entryOf(EXAMPLE_REEL, { wishes: ['Gas Meter', 'inhaler', '<b>'] }), critic: { faults: 1, mended: false, wishes: ['inhaler'] } }));
  await store.put('daybook/2026-11-24/c.json', JSON.stringify({ id: 'c', at: '2026-11-24T10:00:00Z', ...entryOf(EXAMPLE_REEL, { wishes: ['inhaler'] }) }));
  return store;
}

/** Calls the day book's handler as a request would. */
async function ask(store, path, { method = 'GET', key = 'secret', mail = null } = {}) {
  let status = 0, headers = {}, body = '';
  const req = { url: path, method, headers: key ? { authorization: `Bearer ${key}` } : {} };
  const res = { writeHead(s, h) { status = s; headers = h; return this; }, end(b) { body = String(b ?? ''); } };
  const handled = await handleDaybook(req, res, { store, reader: 'secret', mail, to: 'admin@example.com', now: () => Date.parse('2026-11-26T20:00:00Z') });
  return { handled, status, headers, body };
}

describe('the day book', () => {
  it('keeps no words of a reel: its title cut short, its pictures, its drawings and its wishes', () => {
    const entry = entryOf(EXAMPLE_STAGE_REEL, { wishes: ['Gas meter', 'not a <name>', 'x'.repeat(50)] });
    assert.equal(entry.title, 'Your gas bill');
    assert.equal(entry.kinds.stage, 4);
    assert.ok(entry.things.includes('gas-meter') && !entry.things.includes('reelie'));
    assert.deepEqual(entry.wishes, ['gas meter']);
    for (const scene of EXAMPLE_STAGE_REEL.scenes) assert.ok(!JSON.stringify(entry).includes(scene.say));
    assert.equal(plainName('Smart  Meter'), 'smart meter');
    assert.equal(plainName('<script>'), null);
  });

  it('keeps where a reel was made from: one of a few ways, and a country or UK nation, never anything else', () => {
    assert.deepEqual(madeOf({ way: 'website', place: 'GB-SCT' }), { way: 'website', place: 'GB-SCT' });
    assert.deepEqual(madeOf({ way: 'browser button', place: 'US' }), { way: 'browser button', place: 'US' });
    assert.deepEqual(madeOf({ way: 'connector' }), { way: 'connector', place: 'unknown' });
    assert.deepEqual(madeOf({ way: 'by fax', place: '203.0.113.9' }), { way: 'unknown', place: 'unknown' }, 'never an address');
    assert.deepEqual(madeOf(null), { way: 'unknown', place: 'unknown' });
    const entry = entryOf(EXAMPLE_REEL, { how: 'website', made: { way: 'website', place: 'FR' } });
    assert.deepEqual([entry.way, entry.place], ['website', 'FR']);
    assert.equal('way' in entryOf(EXAMPLE_REEL), false, 'nothing said of a reel whose making nobody told');
    const counted = whereFrom([
      { way: 'website', place: 'GB' }, { way: 'website', place: 'GB-SCT' }, { way: 'browser button', place: 'GB' },
      { way: 'connector', place: 'unknown' }, { how: 'website' }
    ]);
    assert.deepEqual(counted, {
      reels: 5, before: 1,
      places: [{ name: 'GB', reels: 2 }, { name: 'GB-SCT', reels: 1 }, { name: 'unknown', reels: 1 }],
      ways: [{ name: 'website', reels: 2 }, { name: 'browser button', reels: 1 }, { name: 'connector', reels: 1 }]
    }, 'one made before it was kept is counted apart');
  });

  it('keeps what a reel is about as one of a few topics, and nothing else', () => {
    assert.equal(topicOf('Cooking'), 'cooking');
    assert.equal(topicOf('tech help'), 'tech help');
    assert.equal(topicOf('Weather'), 'weather', 'the weather is a topic of its own, not nature');
    assert.equal(topicOf('my nan\'s pension'), 'other', 'anything else is other, never the words');
    assert.equal(topicOf(null), null);
    assert.equal(entryOf(EXAMPLE_REEL).topic, 'unknown');
  });

  it('sums up a day: how many reels, what about, which had the right drawings, and what to draw', async () => {
    const s = await daySummary(await bookedStore(), '2026-11-26');
    assert.equal(s.reels, 2);
    assert.deepEqual(s.topics, [{ topic: 'bills', reels: 1 }, { topic: 'unknown', reels: 1 }]);
    assert.match(summaryText(s), /About: bills 1, unknown 1\./);
    assert.match(summaryText(s), /- Your gas bill \(bills, /);
    assert.match(summaryHtml(s), /<h2>What about<\/h2>\n<ul><li>bills <small>\(1 reel\)/);
    assert.equal(s.right, 1);
    assert.deepEqual(s.wanted, [{ name: 'gas meter', reels: 1 }, { name: 'inhaler', reels: 1 }]);
    assert.ok(hadRight({ wishes: [], own: [], critic: { faults: 3, mended: true } }), 'faults the critic mended still leave the right drawings');
    const text = summaryText(s);
    assert.match(text, /2 reels made/);
    assert.match(text, /1 of 2 had the right drawings/);
    assert.match(text, /- inhaler \(1 reel\)/);
    // one of a thing is never "1 scenes"
    const one = { ...s, reels: 1, scenes: 1, stages: 1, each: [{ ...s.each[0], scenes: 1, stages: 1 }] };
    assert.match(summaryText(one), /: 1 reel made, 1 scene, 1 of them a stage\./);
    assert.match(summaryText(one), /, 1 scene, 1 stage, by /);
    assert.match(summaryHtml(one), /<b>1<\/b>reel<\/div>.*<b>1<\/b>stage of 1 scene<\/div>/);
    assert.match(summaryHtml(one), /, 1 scene, 1 stage, by /);
    const week = await wantedOver(await bookedStore(), '2026-11-26', 7);
    assert.deepEqual(week.wanted[0], { name: 'inhaler', reels: 2 });
  });

  it('counts the web searches the writer made, which are paid for one by one, and what they cost', async () => {
    assert.equal(entryOf(EXAMPLE_REEL).searches, undefined, 'a reel that searched nothing says nothing of it');
    assert.equal(entryOf(EXAMPLE_REEL, { how: 'website', searches: 2 }).searches, 2);
    const store = await bookedStore();
    await store.put('daybook/2026-11-26/d.json', JSON.stringify({ id: 'd', at: '2026-11-26T11:00:00Z', ...entryOf(EXAMPLE_REEL, { how: 'website', topic: 'sport', searches: 2 }) }));
    await store.put('daybook/2026-11-26/e.json', JSON.stringify({ id: 'e', at: '2026-11-26T12:00:00Z', ...entryOf(EXAMPLE_REEL, { how: 'website', topic: 'news', searches: 1 }) }));
    const s = await daySummary(store, '2026-11-26');
    assert.equal(s.searches, 3);
    assert.deepEqual(s.each.map((e) => e.searches), [0, 0, 2, 1]);
    assert.match(summaryText(s), /\n3 web searches, about 3 cents\.\n/);
    assert.match(summaryText(s), /\(sport, \d+ scenes?, \d+ stages?, by website, 2 web searches\)/);
    assert.match(summaryText(s), /\(news, .*, by website, 1 web search\)/);
    assert.match(summaryHtml(s), /<div><b>3<\/b>web searches, about 3 cents<\/div>/);
    assert.match(summaryHtml(s), /by website, 2 web searches\)<\/small>/);
    const none = await daySummary(await bookedStore(), '2026-11-26');
    assert.doesNotMatch(summaryText(none), /search/);
    assert.doesNotMatch(summaryHtml(none), /search/);
  });

  it('counts the reels given from a kept copy, those for a question that meant the same, and what checking meaning cost', async () => {
    assert.equal(entryOf(EXAMPLE_REEL).kept, undefined, 'a reel made as ever says nothing of it');
    assert.deepEqual(entryOf(EXAMPLE_REEL, { how: 'a kept copy', kept: { match: 'same meaning', cents: 0.01449 } }).kept, { match: 'same meaning', cents: 0.0145 });
    assert.deepEqual(entryOf(EXAMPLE_REEL, { kept: { match: 'something else', cents: -1 } }).kept, undefined, 'only what it can be');
    const store = await bookedStore();
    const line = (id, kept) => store.put(`daybook/2026-11-26/${id}.json`, JSON.stringify({ id, at: `2026-11-26T1${id.length}:00:00Z`, ...entryOf(EXAMPLE_REEL, { how: kept.match ? 'a kept copy' : 'website', topic: 'science', kept }) }));
    await line('f', { match: 'same words' });
    await line('gg', { match: 'same meaning', cents: 0.02 });
    await line('hhh', { cents: 0.015 });
    const s = await daySummary(store, '2026-11-26');
    assert.deepEqual([s.kept, s.alike, s.checks, s.checkCents], [2, 1, 2, 0.035]);
    assert.match(summaryText(s), /\n2 reels given at once from a kept copy, 1 of them for a question that meant the same\. 2 checks of meaning, about 0\.04 cents\.\n/);
    assert.match(summaryText(s), /\(science, .*, by a kept copy, for the same meaning\)/);
    assert.match(summaryHtml(s), /<div><b>2<\/b>from a kept copy, 1 by meaning<\/div>/);
    assert.match(summaryHtml(s), /<p>2 checks of meaning, about 0\.04 cents\.<\/p>/);
    const none = await daySummary(await bookedStore(), '2026-11-26');
    assert.doesNotMatch(summaryText(none), /kept copy|meaning/);
    assert.doesNotMatch(summaryHtml(none), /kept copy|meaning/);
  });

  it('shows the summary only to whoever holds the admin key, and never takes the key from the address', async () => {
    const store = await bookedStore();
    assert.equal((await ask(store, '/day', { key: '' })).status, 401);
    assert.equal((await ask(store, '/day?key=secret', { key: '' })).status, 401);
    assert.equal((await ask(store, '/day', { key: 'wrong!' })).status, 401);
    const page = await ask(store, '/day');
    assert.equal(page.status, 200);
    assert.match(page.body, /<title>Pixel Reel, 2026-11-26<\/title>/);
    assert.equal(page.headers['cache-control'], 'no-store');
    assert.equal(JSON.parse((await ask(store, '/day.json')).body).reels, 2, 'today, as JSON');
    const json = JSON.parse((await ask(store, '/day/2026-11-24.json')).body);
    assert.equal(json.reels, 1);
    assert.equal(JSON.parse((await ask(store, '/day/wanted?days=3')).body).wanted[0].name, 'inhaler');
    assert.equal((await ask(store, '/reels')).handled, false);
    assert.equal((await ask(store, '/daylight')).handled, false);
  });

  it('emails the summary once a day where email is set up, and says what is needed where it is not', async () => {
    const store = await bookedStore();
    const refused = await ask(store, '/day/send?day=2026-11-26', { method: 'POST' });
    assert.equal(refused.status, 503);
    assert.equal(JSON.parse(refused.body).error, NO_MAIL);
    const sent = [];
    const mail = async (m) => { sent.push(m); return { id: 'x' }; };
    assert.deepEqual(await sendSummary(store, '2026-11-26', { mail, to: 'admin@example.com' }), { sent: true });
    assert.deepEqual(await sendSummary(store, '2026-11-26', { mail, to: 'admin@example.com' }), { sent: false, already: true });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].subject, 'Pixel Reel today: 2 reels, 1 with the right drawings');
    assert.match(sent[0].text, /Drawings to make/);
  });
});

describe('the weekly drawer', () => {
  it('names a wish as the library would, and knows what the library has', () => {
    assert.equal(libraryName('Gas Meter'), 'gas-meter');
    assert.equal(libraryName('<x>'), null);
    assert.ok(libraryHas('gas-meter') && libraryHas('guitars') && libraryHas('letter') && libraryHas('reelie'));
    assert.ok(!libraryHas('inhaler'));
  });

  it('checks a drawing before it goes on the sheet', () => {
    assert.deepEqual(drawingProblems({ rows: ['.kkkk.', 'kwwwwk', 'kwwwwk', 'kwwwwk', 'kwwwwk', '.kkkk.'], says: 'a box' }), []);
    const wrong = drawingProblems({ rows: ['.kkkk.', 'kwwwwkk', 'kwQwwk', 'kwwwwk', 'kwwwwk', '.kkkk.'], says: '' });
    for (const bit of ['same length', 'not palette letters', '"says"']) assert.ok(wrong.some((p) => p.includes(bit)), bit);
  });

  it('takes a blind look\'s answer as knowing the thing only when it names it', () => {
    assert.ok(recognised('smart-meter', 'a smart energy meter', 'An energy meter'));
    assert.ok(recognised('inhaler', 'an asthma inhaler', 'Asthma inhaler (puffer)'));
    assert.ok(!recognised('violin', 'a violin', 'Acoustic guitar, pixel art'));
  });

  it('writes the drawings said yes to into the library', async () => {
    const copy = join(tmp, 'library.js');
    copyFileSync(LIBRARY_FILE, copy);
    const added = addToLibrary({ inhaler: { group: 'Health', says: "a doctor's inhaler", rows: ['.kkkk.', 'kbbbbk', 'kbbbbk', 'kwwwwk', 'kwwwwk', '.kkkk.'] }, letter: { group: 'x', says: 'x', rows: ['k'] } }, { file: copy, day: '2026-11-30' });
    assert.deepEqual(added, ['inhaler']);
    const text = readFileSync(copy, 'utf8');
    assert.match(text, /said yes to on the weekly sheet, 2026-11-30\n {2}inhaler: \{\n {4}group: 'Health', says: 'a doctor\\'s inhaler',/);
    const library = await import(`${copy}?v=1`).catch((err) => err);
    assert.ok(library.THINGS?.inhaler ?? /Cannot find module/.test(String(library)), 'the library still reads');
  });
});

describe('a reel nobody has said yet what kind of moment it is', () => {
  /** A reel of a letter, that wishes for a picture the bank lacks and uses one it has. */
  const film = (title, say) => ({ format: 'pixelreel/1', title, scenes: [
    { title: 'One', caption: 'The letter.', say, picture: { type: 'stage', place: 'plain', things: [{ id: 'k', is: 'kettle', spot: 'middle' }], moves: [{ do: 'pulse', on: 'k', cue: 'The ward' }] } },
    { title: 'Two', caption: 'What to do.', say: 'You can ring the ward.', picture: { type: 'big', text: 'RING' } }
  ] });
  /** Reels whose film `says()` what Claude says of it, with the line of reel `id`, the pictures wanted, and what the owner was told. */
  const booking = (says, more = {}) => {
    const store = new DiskStore(join(tmp, `s${Math.random()}`)), told = [], doing = [];
    const reels = new Reels({ store, momentOf: says && (async () => says()), booked: (entry) => told.push([entry.title, entry.topic]), during: (_what, job) => { doing.push(job); return job; },
      bank: { fill: async (raw) => ({ raw, missing: ['hospital-cot'], unplaced: ['ward'], narrowed: [] }) }, ...more });
    reels.enqueue = () => {};   // none is recorded here
    const line = async (id) => { const { title, topic, things, wishes, critic, ...rest } = JSON.parse(await store.get(`daybook/${(await reels.status(id)).created.slice(0, 10)}/${id}.json`)); return { line: [title, topic, things, wishes], critic, scenes: rest.scenes }; };
    return { reels, told, line, wanted: async () => Object.keys(await readWanted(store)), said: () => Promise.all(doing) };
  };
  const given = async (reels, raw) => { const { id } = await reels.begin('Your reel', { from: { what: 'picture' } }); await reels.write(id, { ...raw, topic: 'health' }); return id; };
  const inClaude = async (reels, raw) => (await reels.create(raw, { topic: 'health' })).id;

  it('is a line that one was made, and is named there, in the list of pictures wanted and to its owner only once it is known to be nobody\'s trouble', async () => {
    // a photographed letter after an overdose stood in the owner's day book by its name, and was on their phone, before anybody had read its film (25 Dec 2026)
    const NAMED = ['After your scan', 'health', ['kettle'], ['hospital cot', 'ward']], UNNAMED = ['', 'other', [], []];
    for (const makes of [given, inClaude]) for (const [kind, after] of [['baby', UNNAMED], ['ordinary', NAMED], ['worry', NAMED], [null, UNNAMED]]) {
      let say;
      const answer = new Promise((done) => { say = done; }), { reels, told, line, wanted, said } = booking(() => answer), id = await makes(reels, film('After your scan', 'The ward has written to you.'));
      assert.deepEqual([await line(id), await wanted(), told], [{ line: UNNAMED, critic: undefined, scenes: 2 }, [], []], `${makes.name}, before it is known: a reel was made, and no more is said`);
      say(kind);
      await said();
      assert.deepEqual([(await line(id)).line, await wanted(), told], [after, after === NAMED ? ['hospital-cot', 'ward'] : [], [[after[0], after[1]]]], `${makes.name}: ${kind}`);
    }
  });

  it('has what the critic wished for on its line, and among what it was missing, only where it is known to be nobody\'s trouble', async () => {
    for (const [kind, wishes, missing] of [['baby', [], ['hospital cot', 'ward']], [null, [], ['hospital cot', 'ward']], ['ordinary', ['tiny coffin'], ['hospital cot', 'ward', 'tiny coffin']]]) {
      const { reels, line, said } = booking(async () => kind), id = await given(reels, film('After your scan', 'The ward has written to you.'));
      await said();
      await reels.bookLook(id, { faults: ['scene 1: a kettle'], mended: false, wishes: ['tiny coffin'] });
      assert.deepEqual([(await line(id)).critic, (await reels.status(id)).missing], [{ faults: 1, mended: false, wishes }, missing], String(kind));
    }
  });

  it('is named, where it was given the scenes of one somebody else asked for in the same moment, only once that one\'s film is known to be nobody\'s trouble', async () => {
    // the second to ask was in the day book by its title, and on the owner's phone, while the first was still being read (25 Dec 2026)
    for (const [kind, title] of [['child', ''], [null, ''], ['ordinary', 'Secrets']]) {
      let say;
      const answer = new Promise((done) => { say = done; }), { reels, told, line, said } = booking(() => answer), first = await given(reels, film('Secrets', 'Some secrets are too heavy to keep.')), { id } = await reels.begin('Your reel');
      assert.equal((await reels.took(id, first)).state, 'queued');
      assert.deepEqual([(await line(id)).line[0], reels.judging.has(`${id} made`), told], ['', true, []], 'not yet');
      say(kind);
      await said();
      assert.deepEqual([(await line(id)).line[0], told.map(([name]) => name), reels.private.has(id)], [title, [title, title], kind === 'child'], String(kind));
    }
  });

  it('says that one writer gave it up, and not why, which says what it was about; and the summary has no empty brackets', () => {
    const writer = { model: 'claude-sonnet-5-5', cents: 1, from: { model: 'meta/muse-ember-1.1', why: 'a reel about law' } }, line = { id: 'a1b2c3d4e5', at: '2026-12-25T08:00:00.000Z', ...entryOf(film('Your court order', 'It keeps him away.'), { writer }) };
    assert.deepEqual(unnamed(line).writer, { ...writer, from: { model: writer.from.model, why: '' } });
    assert.equal(line.writer.from.why, 'a reel about law', 'and the line it was made from is as it was');
    const said = (entry) => summaryText(summaryOf([entry], '2026-12-25'));
    assert.match(said(line), /gave up \(a reel about law\)/);
    assert.match(said(unnamed(line)), /gave up, /);
    assert.doesNotMatch(said(unnamed(line)), /law|court|\(\)/i);
  });

  it('has why again once it may be named', async () => {
    let say;
    const answer = new Promise((done) => { say = done; }), store = new DiskStore(join(tmp, 'why')), { reels, said } = booking(() => answer, { store }), from = { model: 'meta/muse-ember-1.1', why: 'a question about now' };
    const { id } = await reels.begin('Your reel', { from: { what: 'picture' } }), why = async () => JSON.parse(await store.get((await store.list('daybook')).find((key) => key.includes(id)))).writer.from.why;
    await reels.write(id, film('Secrets', 'Some secrets are too heavy to keep.'), { writer: { model: 'claude-sonnet-5-5', cents: 1, from } });
    assert.equal(await why(), '');
    say('ordinary');
    await said();
    assert.equal(await why(), from.why);
  });

  it('is still known as a release\'s own check, which its owner is not told of', () => {
    const check = entryOf({ title: CHECK_TITLE, scenes: [] });
    assert.deepEqual([isOurs(check), isOurs(unnamed(check)), isOurs(unnamed({ ...check, title: 'After your scan' }))], [true, true, false]);
  });

  it('is named at once where there is no Claude to ask', async () => {
    const { reels, told, line, wanted } = booking(null), id = await inClaude(reels, film('After your scan', 'The ward has written to you.'));
    assert.deepEqual([(await line(id)).line[0], await wanted(), told], ['After your scan', ['hospital-cot', 'ward'], [['After your scan', 'health']]]);
  });
});
