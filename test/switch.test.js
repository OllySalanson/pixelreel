// The pictures switch (PIXELREEL_PICTURES): the stage, or the cards alone exactly as before the
// stage. Both positions, through the connector itself.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { bankOnceAsked, fill } from '../service/bank.mjs';
import { TOPICS } from '../service/daybook.mjs';
import { EXAMPLE_ANSWER, EXAMPLE_REEL, EXAMPLE_SCENES, EXAMPLE_SEEN, EXAMPLE_STAGE_REEL, formatGuide, toolList } from '../service/mcp.mjs';
import { Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { instructions } from '../service/writer.mjs';
import { reelFromData } from '../src/format.js';
import { THINGS } from '../src/library.js';
import { GAS_BILL } from './gas-bill.js';
import { told } from './told.js';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-switch-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let stores = 0;

async function fakeRecord(dir) {
  const reel = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
  mkdirSync(join(dir, 'audio'), { recursive: true });
  const clips = reel.scenes.map((s, i) => ({ text: s.say ?? s.caption, file: `clip${i}.mp3`, seconds: 6 }));
  clips.forEach((c) => writeFileSync(join(dir, 'audio', c.file), 'ID3'));
  writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
}

/** A service with the pictures switched to `pictures`, and a connector client for it. */
async function serviceWith(pictures) {
  const store = new DiskStore(join(tmp, `store-${++stores}`));
  const reels = new Reels({ store, pictures, record: fakeRecord, video: async () => {}, picture: async () => Buffer.from('') });
  const server = createService({ reels, baseUrl: 'https://reels.example' });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const client = new Client({ name: 'test', version: '1' });
  await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${server.address().port}/mcp`)));
  const stop = async () => { await client.close().catch(() => {}); server.close(); server.closeAllConnections(); };
  return { reels, store, client, stop };
}
const words = (result) => result.content.map((c) => c.text).join('\n');

describe('the pictures switch', () => {
  it('with the cards, tells Claude exactly what it was told before the stage', () => {
    assert.deepEqual(told({ pictures: 'cards' }), JSON.parse(readFileSync(new URL('./fixtures/cards-told.json', import.meta.url), 'utf8')));
  });

  it('with the stage, tells Claude to show what is happening, and offers the library', () => {
    const guide = formatGuide([], [], { pictures: 'stage' }), website = instructions(null, null, { pictures: 'stage' });
    for (const text of [guide, website]) {
      assert.match(text, /in every scene something happens that somebody with the sound off would see and understand/);
      assert.match(text, /what is different at the end of this scene from how it began/);
      assert.match(text, /A stage is \{ "type": "stage"/);
      for (const name of Object.keys(THINGS)) assert.ok(text.includes(name), `offers ${name}`);
      assert.ok(text.includes(JSON.stringify(EXAMPLE_STAGE_REEL.scenes[1].picture.things[0])), 'shows the stage example');
    }
    // a thing the library lacks is named, never drawn by whoever writes: the service hands the reel its picture (bank.mjs)
    for (const text of [guide, website]) {
      assert.match(text, /name the thing itself: Pixel Reel has thousands more pictures by name, and what it lacks is a plain card with its name\./);
      assert.match(text, /- Anything else, by its plain name: "is": "bee"/);
      assert.ok(!text.includes('wishes'), 'nobody is asked what was missing: the service knows');
      assert.ok(!/instead of "is", "rows"/.test(text), 'nor told to draw a thing by hand');
    }
    assert.match(website, /Add "topic" to the reel: .*"bills", "money", "health"/);
    assert.ok(!instructions(null, null, { pictures: 'cards' }).includes('wishes'));
    assert.ok(!instructions(null, null, { pictures: 'cards' }).includes('"topic"'));
    const make = toolList([], [], { pictures: 'stage' }).find((t) => t.name === 'make_reel').inputSchema;
    const stage = make.$defs.picture.oneOf.find((p) => p.title === 'stage');
    assert.ok(stage, 'make_reel takes a stage');
    assert.equal(stage.properties.moves.items.properties.at, undefined, 'the service times the moves itself');
    assert.equal(make.properties.wishes, undefined);
    assert.equal(make.properties.drawings, undefined, 'the reel\'s drawings are the service\'s to fill in');
    const thing = stage.properties.things.items.properties;
    assert.deepEqual([thing.is.type, thing.is.maxLength, thing.is.enum], ['string', 40, undefined], 'a thing is anything that can be named');
    assert.match(thing.is.description, /any other everyday thing by its plain name/);
    assert.deepEqual([thing.rows, thing.colours], [undefined, undefined]);
    assert.equal(stage.properties.moves.items.properties.what.type, 'string');
    assert.deepEqual(make.properties.topic.enum, TOPICS);
    // every picture Claude is shown is one that plays, with what the bank hands it, and lacks nothing
    const shown = [EXAMPLE_STAGE_REEL, { format: 'pixelreel/1', title: 'Scenes', scenes: [...EXAMPLE_SCENES, ...EXAMPLE_SEEN.map(([line, picture]) => [EXAMPLE_ANSWER[line - 1], picture])].map(([say, picture]) => ({ title: 'One', caption: 'One', say, picture })) }];
    for (const one of shown) {
      const { raw, missing, unplaced } = fill(one, bankOnceAsked());
      assert.deepEqual([missing, unplaced], [[], []], one.title);
      assert.equal(reelFromData(raw).scenes.length, one.scenes.length, 'an example is a reel');
      for (const { say, picture } of one.scenes) for (const { cue } of picture.moves ?? []) assert.ok(say.includes(cue), `Peter says "${cue}"`);
    }
    assert.notEqual(EXAMPLE_STAGE_REEL.scenes[0].picture.type, 'title', 'and it opens on something happening, as the guide asks');
    assert.ok(reelFromData(EXAMPLE_REEL));
  });

  it('with the stage, makes a stage reel, keeps its wishes apart from it, and times its moves to the voice', async () => {
    const { reels, store, client, stop } = await serviceWith('stage');
    after(stop);
    const { format, ...reel } = GAS_BILL;
    const made = await client.callTool({ name: 'make_reel', arguments: { ...reel, wishes: ['Gas Meter', 'smart meter', '<script>'], topic: 'bills' } });
    assert.ok(!made.isError, words(made));
    const id = made.structuredContent.id;
    await reels.idle();
    const kept = await reels.reel(id);
    assert.equal(kept.wishes, undefined, 'the wishes are not part of the reel');
    assert.equal(kept.topic, undefined, 'nor is its topic');
    const status = await reels.status(id);
    assert.equal(status.topic, 'bills');
    assert.deepEqual(status.missing, ['gas meter', 'smart meter'], 'what it was missing, for counting');
    assert.ok(kept.scenes[1].picture.moves.every((m) => typeof m.at === 'number'), 'each move is timed');
    const noted = (await store.list('daybook')).filter((key) => key.endsWith(`${id}.json`));
    assert.equal(noted.length, 1);
    const entry = JSON.parse(await store.get(noted[0]));
    assert.deepEqual(entry.wishes, ['gas meter', 'smart meter']);
    assert.equal(entry.topic, 'bills');
    assert.equal(entry.how, 'connector');
    assert.deepEqual([entry.way, entry.place], ['connector', 'unknown'], 'made through Claude, which is told no place');
    assert.equal(made.structuredContent.made, undefined, 'and Claude is not handed where it was made from');
    assert.ok(!JSON.stringify(entry).includes(reel.scenes[1].say), 'the day book keeps none of its words');
    const again = await client.callTool({ name: 'get_reel', arguments: { id } });
    assert.ok(again.structuredContent.reel.scenes[1].picture.moves.every((m) => m.at === undefined), 'get_reel gives the moves as written');
    assert.equal(format, 'pixelreel/1');
  });

  it('with the cards, turns a stage away as it did before the stage, and takes no wishes, while old stage reels still play', async () => {
    const { reels, client, stop } = await serviceWith('cards');
    after(stop);
    const { format, ...reel } = GAS_BILL;
    const refused = await client.callTool({ name: 'make_reel', arguments: reel });
    assert.equal(refused.isError, true);
    assert.match(words(refused), /scene 2: picture\.type must be one of: title, list, terminal, code, chat, big, image, icons, flow, compare, table, sprite\n/);
    const wished = await client.callTool({ name: 'make_reel', arguments: { ...EXAMPLE_REEL, wishes: ['gas meter'] } });
    assert.match(words(wished), /wishes: a reel has format/);
    const made = await client.callTool({ name: 'make_reel', arguments: EXAMPLE_REEL });
    assert.ok(!made.isError, words(made));
    assert.ok(reelFromData({ format, ...reel }), 'a reel made with a stage still plays');
    await reels.idle();
  });
});
