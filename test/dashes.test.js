import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { plainDashes, Reels, taughtOf } from '../service/reels.mjs';
import { DiskStore } from '../service/store.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-dashes-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

const LONG = /[\u2014]|\s\u2013\s/;
/** The bike shop's reel, as its writer wrote it. */
const shop = () => ({
  format: 'pixelreel/1', title: 'Hollis Cycles \u2014 spring service', scenes: [
    { title: 'Ring us', caption: '12 Mill Lane \u2014 ring 01632 960123 to book.', say: 'Ring to book\u2014we open at nine \u2013 every day.', picture: { type: 'stage', place: 'plain', things: [{ id: 'b', is: 'house', spot: 'middle', label: 'Full\u2014basic' }], moves: [{ do: 'pulse', on: 'b', cue: 'book\u2014we open' }] } },
    { title: 'Hours', caption: 'Open 9\u20135.', say: 'Nine to five.', picture: { type: 'big', text: '9\u20135 \u2014 daily' } }
  ]
});
const record = async (reel, dir) => { throw Object.assign(new Error('no voice here'), { reel, dir }); };
const reels = (recorder = record) => new Reels({ store: new DiskStore(mkdtempSync(join(tmp, 'reels-'))), record: recorder, video: async () => {}, log: () => {} });

describe('a long dash in a reel', () => {
  it('is a plain one in every word that is seen or said, however the reel comes', async () => {
    // strangers F4, 23 Dec 2026: "12 Mill Lane (a long dash) ring 01632 960123 to book." at the end of a shop's own video
    const byChat = reels(), { id } = await byChat.create(shop());
    await byChat.idle();
    let taught;   // read as it is recorded: a reel that could not be made keeps none of it
    const bySite = reels(async (...of) => { ({ taught } = await bySite.status(begun.id)); return record(...of); }), begun = await bySite.begin('Hollis Cycles');
    await bySite.write(begun.id, { ...shop(), taught: 'Book early \u2014 spring is busy.' });
    await bySite.idle();
    for (const raw of [await byChat.reel(id), await bySite.reel(begun.id)]) {
      assert.doesNotMatch(JSON.stringify(raw), LONG);
      assert.equal(raw.title, 'Hollis Cycles - spring service');
      assert.equal(raw.scenes[0].caption, '12 Mill Lane - ring 01632 960123 to book.');
      assert.equal(raw.scenes[0].say, 'Ring to book - we open at nine - every day.');
      assert.ok(raw.scenes[0].say.includes(raw.scenes[0].picture.moves[0].cue), 'a move still finds the words it goes with');
      assert.equal(raw.scenes[0].picture.things[0].label, 'Full-basic', 'a label is no more words than it was');
      assert.equal(raw.scenes[1].caption, 'Open 9\u20135.', 'a range is as it was');
      assert.equal(raw.scenes[1].picture.text, '9\u20135 - daily');
    }
    assert.equal(taught, 'Book early - spring is busy.');
  });

  it('stays in code, and a reel with none is given back itself', () => {
    const code = { type: 'code', lines: ['say("a \u2014 b")'] }, raw = { title: 'Code', scenes: [{ title: 'One', caption: 'A \u2014 b', picture: code }] };
    assert.deepEqual(plainDashes(raw).scenes[0], { title: 'One', caption: 'A - b', picture: code });
    const none = { title: 'A well-made plain-dash reel - yes', scenes: [{ title: 'One', caption: 'Pages 9\u201312.' }] };
    assert.equal(JSON.stringify(plainDashes(none)), JSON.stringify(none));
    for (const odd of [null, 'reel', [], {}, { scenes: 7 }, { scenes: [null, 'x', []] }]) assert.deepEqual(plainDashes(odd), odd);
    assert.equal(taughtOf('One\u2014two.'), 'One - two.');
  });
});
