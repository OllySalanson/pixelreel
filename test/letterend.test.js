import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { createFactCheck, endJudged } from '../service/facts.mjs';
import { Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { fitsNote, letterEnd, paintLetterEnd } from '../site/js/letterend.js';
import { createKit, W } from '../src/kit.js';
import { fakeContext } from './fake-canvas.js';
import { watching } from './watched.js';

const LINE = 'Pay £84.10 by 14 January.';
const drawn = (words, t = 9, still = false) => { const g = fakeContext(); paintLetterEnd(createKit(g), { t, words, still }); return g.texts; };

// a letter's reel ended on a black screen, with what it came to small under it (25 Dec 2026)
describe('the end of a letter\'s reel: the letter, and on it a note with the one thing it comes to (letterend.js)', () => {
  it('has the whole line on the note, or no note at all', () => {
    const px = createKit(fakeContext());
    assert.equal(drawn(LINE).map(({ str }) => str).join(' '), LINE);
    assert.ok(drawn(LINE).every(({ x }) => x > 0 && x < W));
    assert.ok(letterEnd(px, LINE));
    const long = 'Send the form, the photograph, the birth certificate, the bank statements and the letter from your doctor back to them by the end of the month.';
    assert.equal(fitsNote(px, long), false);
    assert.equal(letterEnd(px, long), null, 'a line cut short may say something else');
    assert.equal(letterEnd(px, ''), null);
  });

  it('comes down once, and is there at once for whoever has asked for less motion', () => {
    const top = (texts) => Math.min(...texts.map(({ y }) => y));
    assert.ok(top(drawn(LINE, 0)) < 0, 'above the picture as it ends');
    assert.deepEqual(drawn(LINE, 0, true), drawn(LINE, 9));
    assert.deepEqual(drawn(LINE, 1), drawn(LINE, 9), 'and nothing moves after');
  });
});

const letter = () => ({ format: 'pixelreel/1', title: 'Your council tax reminder', scenes: [['It is from the council.', 'A reminder.'], ['You owe eighty-four pounds ten, by the fourteenth of January.', 'Pay £84.10 by 14 January.'], ['Ring them if you cannot pay it.', 'Cannot pay? Ring them.']].map(([say, caption], i) => ({ title: `Part ${i + 1}`, caption, say, picture: { type: 'big', text: 'TAX' } })) });
const GIVEN = { sent: true, content: 'Your council tax is overdue. Please pay £84.10 by 14 January 2027. If you cannot pay, ring us.' };

// nobody had ever judged the line a reel ends on: it could say £48 where the reel said £84 (25 Dec 2026)
describe('the line on that note, judged by itself against the letter (endJudged, facts.mjs)', () => {
  it('stands only where the last look says it is so, and nobody hears another sum or day in the reel', () => {
    const judged = (end, taught = LINE) => endJudged(end, taught, letter());
    assert.deepEqual(judged({ so: true }), { taught: null, stands: true });
    assert.deepEqual(judged({ so: true }, 'Pay £48.10 by 14 January.'), { taught: null, stands: false }, 'whatever the last look says');
    assert.deepEqual(judged({ so: true }, 'Pay £84.10 by 24 January.'), { taught: null, stands: false });
    assert.deepEqual(judged({ so: false, line: ' Pay £84.10  by 14 January. ' }, 'Pay it now.'), { taught: LINE, stands: true }, 'and as it was put right');
    assert.deepEqual(judged({ so: false, line: '' }), { taught: '', stands: false }, 'none, where no line so short is true');
    for (const nothing of [undefined, null, 'yes', {}, { so: 'true' }, { so: false }, { so: false, line: 5 }]) assert.deepEqual(judged(nothing), { taught: null, stands: false });
  });

  const reply = (what) => ({ content: [{ type: 'text', text: JSON.stringify(what) }], usage: { input_tokens: 1000, output_tokens: 100 }, stop_reason: 'end_turn' });
  const asked = async (given, last, taught = LINE) => {
    const calls = [], answers = [reply({ lines: [] }), reply(last)], check = createFactCheck({ client: { messages: { create: async (params) => { calls.push(params); return answers.shift(); } } } });
    const found = await check(letter(), { id: 'r1', given, taught });
    return { found, words: calls[1].messages[0].content.map((part) => part.text).join(''), kept: calls[1].system };
  };

  it('is asked of every letter somebody was sent, mended or not, and of nothing else', async () => {
    const { found, words, kept } = await asked(GIVEN, { lines: [], end: { so: true } });
    assert.deepEqual([found.stands, found.taught, found.words], [true, null, []]);
    assert.match(words, /on a note stuck to a drawing of their letter: "Pay £84\.10 by 14 January\."/);
    assert.ok(!JSON.stringify(kept).includes('stuck to a drawing'), 'in the request, never in the words kept to hand');
    for (const given of [{ ...GIVEN, sent: undefined }, { ...GIVEN, sent: undefined, own: true }, null]) {
      const other = await asked(given, { lines: [], end: { so: true } });
      assert.ok(!('stands' in other.found) && !other.words.includes('stuck to a drawing'));
    }
    assert.ok(!('stands' in (await asked(GIVEN, { lines: [], end: { so: true } }, null)).found), 'nor where it ends on no line');
  });

  it('is held to the reel as it is mended', async () => {
    const mend = { scene: 2, wrong: true, say: 'You owe ninety-four pounds ten, by the fourteenth of January.', caption: 'Pay £94.10 by 14 January.' };
    assert.equal((await asked(GIVEN, { lines: [mend], end: { so: true } })).found.stands, false, 'a note left with the old sum');
    assert.deepEqual((({ stands, taught }) => [stands, taught])((await asked(GIVEN, { lines: [mend], end: { so: false, line: 'Pay £94.10 by 14 January.' } })).found), [true, 'Pay £94.10 by 14 January.']);
  });
});

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-letterend-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let stores = 0;
const record = async (dir, _log, onLine) => {
  const clips = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8')).scenes.map(({ say }, i) => ({ text: say, file: `${i}.mp3`, seconds: 3 }));
  mkdirSync(join(dir, 'audio'), { recursive: true });
  for (const clip of clips) { writeFileSync(join(dir, 'audio', clip.file), 'sound'); }
  writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ voice: 'peter_yearsley', clips }));
  for (const clip of clips) await onLine?.(clip);
};

describe('what its page is told of that line (play.json)', () => {
  const told = async (found, then = async () => {}) => {
    const reels = new Reels({ store: new DiskStore(join(tmp, `store-${++stores}`)), record, video: async (dir, out) => writeFileSync(out, 'an mp4'), facts: async () => found, videoAfterVoice: false });
    const { id } = await reels.begin('a letter', { from: { what: 'writing' } });
    await reels.write(id, { ...letter(), taught: LINE }, { asked: 'a letter', given: GIVEN });
    await reels.idle();
    await then(reels, id);
    const server = createService({ reels, baseUrl: 'http://127.0.0.1' });
    await new Promise((up) => { server.listen(0, '127.0.0.1', up); });
    try {
      const { state, taught, stands } = await (await fetch(`http://127.0.0.1:${server.address().port}/r/${id}/play.json`)).json();
      return { state, taught, stands };
    } finally { server.close(); }
  };
  const found = (more) => ({ words: [], refused: 0, taught: null, questioned: 0, cents: 1, ...more });

  it('says that it stands only once it was judged, and the reel with it', async () => {
    assert.deepEqual(await told(found({ stands: true })), { state: 'ready', taught: LINE, stands: true });
    assert.deepEqual(await told(found({ stands: true, taught: 'Pay £84.10 soon.' })), { state: 'ready', taught: 'Pay £84.10 soon.', stands: true });
    assert.deepEqual(await told(found({ stands: false })), { state: 'ready', taught: LINE, stands: undefined });
    assert.deepEqual(await told(found({ stands: false, taught: '' })), { state: 'ready', taught: undefined, stands: undefined }, 'one that is not so is said nowhere');
    assert.deepEqual(await told(found({ stands: true, refused: 1 })), { state: 'ready', taught: LINE, stands: undefined }, 'nor where a mend would not do');
    assert.deepEqual(await told(null), { state: 'ready', taught: LINE, stands: undefined }, 'nor where nobody could check it');
    assert.deepEqual(await told(found({})), { state: 'ready', taught: LINE, stands: undefined }, 'as every reel from before it');
  });

  it('nor once whoever made it has changed a line', async () => {
    assert.equal((await told(found({ stands: true }), (reels, id) => reels.update(id, { changed: 1 }))).stands, undefined);
  });
});

describe('the page of a letter\'s reel, as it ends', () => {
  const id = 'theendofaletterspagexx', key = 'k'.repeat(32), scene = (say) => ({ title: say, caption: say, say, picture: { type: 'big', text: 'TAX' } });
  const reelOf = (more = {}) => ({ state: 'ready', title: 'Your council tax reminder', taught: LINE, stands: true, from: { what: 'picture' }, reel: { format: 'pixelreel/1', title: 'Your council tax reminder', scenes: ['One.', 'Two.', 'Three.'].map(scene) },
    clips: ['One.', 'Two.', 'Three.'].map((text, i) => ({ text, file: `https://reels.example/r/${id}/audio/${i}.mp3`, seconds: 4 })), ...more });
  /** What stands at its end: the words of the note, or null for the plain one. */
  const noteOn = (player) => { const g = fakeContext(); player.show.after?.draw(9, createKit(g), true); return g.texts.map(({ str }) => str).join(' ') || null; };
  const ends = async (more, maker) => {
    let has = null;
    const mine = maker ? { tab: { [`pixelreel-asked:${id}`]: JSON.stringify({ words: [], given: 'picture', at: 1_000_000 }) }, kept: { 'pixelreel-mine': JSON.stringify([{ id, title: 'x', key, at: 1_000_000 }]) } } : {};
    await watching({ id, state: 'ready', titled: 'Your council tax reminder', ...mine, answer: (path) => (path.includes('/play.json') ? reelOf(more) : { next: [] }) }, async ({ page: player, pass }) => { await pass(300); has = { note: noteOn(player), said: player.show.end?.over ?? null }; });
    return has;
  };
  const plain = {
    'judged by nobody': { stands: undefined }, 'a line of it changed': { changed: 1 }, 'who to ring about it': { help: { ring: [], page: { url: 'https://www.gov.uk/x', name: 'x' } } }, 'somebody\'s trouble': { moment: 'child' },
    'somebody died': { title: 'After your dad died', reel: { ...reelOf().reel, title: 'After your dad died' } }, 'a line with no room': { taught: 'Send the form, the photograph, the birth certificate, the bank statements and the letter from your doctor back to them soon.' }
  };

  it('has the note for whoever made it, where Claude read the letter and found it ordinary, and nowhere else', async () => {
    assert.equal((await ends({ fine: true, given: 'picture' }, true)).note, LINE);
    assert.equal((await ends({ given: 'picture' }, true)).note, null, 'not known to be ordinary');
    for (const [why, more] of Object.entries(plain)) assert.equal((await ends({ fine: true, given: 'picture', ...more }, true)).note, null, why);
  });

  it('and for whoever was sent it, where its link may show its name', async () => {
    assert.deepEqual(await ends({ named: true }), { note: LINE, said: 'The end.' });
    assert.equal((await ends({})).note, null, 'not known to be ordinary');
    for (const [why, more] of Object.entries(plain)) assert.equal((await ends({ named: true, ...more })).note, null, why);
  });
});
