// The first part of something too long to be read whole (service/first-part.mjs): where it ends, and that whoever reads it is told it goes on.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { firstPart } from '../service/first-part.mjs';
import { createLookup, EXCERPT_MOST, foundNotes, READ_LETTERS } from '../service/lookup.mjs';
import { readRepo, README_MOST, repoText } from '../service/github.mjs';

const fare = (i) => `Day ${i}: a train from Brighton costs £1,${String(i).padStart(3, '0')}.50 with no refunds.`;
/** Days of fares, more than `most` letters of them, and those of its lines that are whole. */
const fares = (most) => { const lines = []; for (let i = 1; lines.join('\n').length <= most; i++) lines.push(fare(i)); return lines; };
const lastOf = (text) => text.split('\n').at(-1);

describe('the first part of something long', () => {
  it('ends where a line does, or a sentence, or a word, and is whole where it fits', () => {
    assert.equal(firstPart('You owe £1,250.', 15), 'You owe £1,250.');
    assert.equal(firstPart('You owe £1,250 now', 11), 'You owe');
    assert.equal(firstPart('You owe £1,250 now', 14), 'You owe £1,250', 'a word that ends just there is whole');
    const long = 'a'.repeat(900);
    assert.equal(firstPart(`${long}. You must not pay £1,250 before May`, 922), `${long}.`, 'never half of what it says');
    assert.equal(firstPart(`${long}\n1 May. £1,250\n2 May`, 910), long);
    assert.equal(firstPart(`One. ${'a '.repeat(500)}`, 101), `One.${' a'.repeat(48)}`, 'a sentence that ended long before is not gone back to');
    assert.equal(firstPart('x'.repeat(30), 20), 'x'.repeat(20), 'nothing to end at');
    assert.equal(firstPart(`${'x'.repeat(19)}\u{1f600}`, 20), 'x'.repeat(19), 'half an emoji is no text, and no reply can be asked for with it');
    const from = process.cpuUsage();
    for (const bit of [' ', '\n', '!', ')', '. ', 'a']) firstPart(bit.repeat(300_000), 60_000);
    assert.ok(process.cpuUsage(from).user < 1_000_000, 'and it is quick, whatever it is given');
  });

  it('is what a writer is given of a page looked up for a question about now, and is told so', async () => {
    const lines = fares(READ_LETTERS * 2), all = lines.join('\n'), cite = (url) => ({ url_citation: { url, title: 'Fares', content: all.slice(0, EXCERPT_MOST) } });
    const fetch = async () => Response.json({ choices: [{ message: { annotations: [cite('https://open.example/'), cite('https://closed.example/')] } }], usage: {} });
    const readHere = async (url) => { if (url.includes('closed')) throw new Error('closed'); return { title: 'Fares', text: all, more: false }; };
    const pages = await createLookup({ key: 'k', model: 'meta/muse-ember-1.1', fetch, readPage: readHere })(['train fares']);
    assert.deepEqual(pages.map(({ read, more }) => [read, more]), [[true, true], [false, true]]);
    for (const { text } of pages) assert.ok(lines.includes(lastOf(text)), `a line of it is whole: "${lastOf(text)}"`);
    assert.equal(foundNotes(pages).split('(The page goes on. This is its first part.)').length, 3, 'of both');
    const short = await createLookup({ key: 'k', model: 'meta/muse-ember-1.1', fetch, readPage: async () => ({ title: 'Fares', text: fare(1), more: false }) })(['train fares']);
    assert.ok(!foundNotes(short).includes('goes on'), 'a page read whole is all there is');
  });

  it('is what is given of a long README', async () => {
    const lines = fares(README_MOST);
    const get = async (url) => (String(url).endsWith('/readme') ? new Response(lines.join('\n')) : Response.json({ name: 'fares', owner: { login: 'octo-example' } }));
    const read = await readRepo({ owner: 'octo-example', name: 'fares', link: 'https://github.com/octo-example/fares' }, { get });
    assert.ok(read.readme.length <= README_MOST && lines.includes(lastOf(read.readme)), lastOf(read.readme));
    assert.match(repoText(read), /The README goes on/);
  });
});
