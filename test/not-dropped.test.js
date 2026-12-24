// Whatever Claude in a chat, or a page of the site, asks Pixel Reel for is done, or said not to have been: no setting is dropped, and no limit met, without a word.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createBank, keptBank } from '../service/bank.mjs';
import { reelMakers } from '../service/makers.mjs';
import { createMcpServer } from '../service/mcp.mjs';
import { promptMessages } from '../service/prompts.mjs';
import { Reels, SPEECHIFY_NARRATORS } from '../service/reels.mjs';
import { DiskStore } from '../service/store.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-not-dropped-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let stores = 0;
const freshStore = () => new DiskStore(join(tmp, `store-${++stores}`));

const tea = {
  title: 'Tea',
  scenes: [
    { title: 'Kettle', caption: 'Boil it.', say: 'Boil the kettle.', picture: { type: 'big', text: 'BOIL' } },
    { title: 'Cup', caption: 'Pour it.', say: 'Pour the water on the tea.', picture: { type: 'big', text: 'POUR' } }
  ]
};
/** The same reel with its second scene said another way. */
const changed = { ...tea, scenes: [tea.scenes[0], { ...tea.scenes[1], say: 'Now pour the water on.' }] };

/** Stands in for the recorder: a small file for each line the folder has none of yet. */
async function record(dir) {
  const reel = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8')), path = join(dir, 'audio', 'manifest.json');
  mkdirSync(join(dir, 'audio'), { recursive: true });
  const had = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')).clips.filter((c) => existsSync(join(dir, 'audio', c.file))) : [];
  const clips = reel.scenes.map(({ say, caption }) => {
    const text = say ?? caption, file = `${createHash('sha256').update(text).digest('hex').slice(0, 16)}.mp3`;
    if (!had.some((c) => c.text === text)) writeFileSync(join(dir, 'audio', file), `said: ${text}`);
    return { text, file, seconds: 6 };
  });
  writeFileSync(path, JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
}
const video = async (dir, out) => writeFileSync(out, 'a video');
/** Who reads at pixelreel.pro: Imogen unless another is asked for, in English only, and Peter in French. */
const LIVE = { narrators: SPEECHIFY_NARRATORS, usual: 'imogen', languages: ['french'] };

/** Runs `work` as a chat with Claude has it: call(tool, arguments) gives what Claude is told (`said`) and the same as data (`is`). */
async function inChat(options, work) {
  const reels = new Reels({ store: freshStore(), record, video, ...options }), server = createMcpServer({ reels, baseUrl: 'https://reels.example' });
  const [ours, theirs] = InMemoryTransport.createLinkedPair(), client = new Client({ name: 'test', version: '1' });
  await Promise.all([server.connect(theirs), client.connect(ours)]);
  /** What a tool answers once whatever it set going is done, so that the next call finds the reel made. */
  const call = async (name, given) => {
    const got = await client.callTool({ name, arguments: given });
    await reels.idle();
    return { said: got.content[0].text, is: got.structuredContent, failed: got.isError === true };
  };
  try { await work({ reels, call, client }); } finally { await reels.idle(); await client.close(); }
}

describe('what Claude in a chat asks for is done, or said not to have been', () => {
  it('changes a reel in the voice it was read in, keeping the recordings it was told it would, unless another is asked for', () => inChat(LIVE, async ({ call, client }) => {
    // read by Hugh as asked, "make the second scene clearer" had the whole of it read again by Imogen
    const first = await call('make_reel', { ...tea, narrator: 'hugh' });
    const second = await call('make_reel', { ...changed, improves: first.is.id });
    assert.deepEqual([second.is.narrator, second.is.kept], ['hugh', 1]);
    assert.match(second.said, /Hugh's voice is being added now/);
    assert.equal((await call('make_reel', { ...changed, improves: first.is.id, narrator: 'wren' })).is.narrator, 'wren', 'asked for, another reads it');
    const peters = await call('make_reel', { ...tea, narrator: 'peter' });
    const still = await call('make_reel', { ...changed, improves: peters.is.id });
    assert.deepEqual([still.is.narrator, still.is.kept], [undefined, 1], 'and Peter, chosen by name, still reads his');
    // in another language it is another reading: Hugh reads no French, and nobody asked for Peter in English
    const french = await call('make_reel', { ...tea, title: 'Le thé', language: 'french' });
    const english = await call('make_reel', { ...tea, improves: french.is.id });
    assert.equal(english.is.narrator, 'imogen');
    assert.match(english.said, /\nThe earlier reel is in French, and this one names no language, so it is read as English\./, 'where its words are French still, it is known now, and not once it is heard');
    assert.doesNotMatch((await call('make_reel', { ...tea, improves: french.is.id, language: 'french' })).said, /names no language/);
    assert.equal((await call('make_reel', { ...tea })).is.narrator, 'imogen', 'a new reel is read by the usual narrator');
    const { narrator } = (await client.listTools()).tools.find((tool) => tool.name === 'make_reel').inputSchema.properties;
    assert.match(narrator.description, /With "improves", left out, it is read by whoever read that reel\./);
  }));

  it('hands a reel to another chat with the language it is in and who read it, so that a change to it is still both', () => inChat({ narrators: ['anna', 'stuart'], languages: ['french'] }, async ({ call }) => {
    // its scenes alone came back: sent again as they were, a French reel was read out by an English voice
    const first = await call('make_reel', { ...tea, title: 'Le thé', language: 'french', narrator: 'anna' });
    const got = await call('get_reel', { id: first.is.id });
    assert.match(got.said, /^"Le thé" is ready: 2 scenes, 0:14, in French, read by Anna\. Watch it at /);
    assert.deepEqual([got.is.reel.language, got.is.reel.narrator], ['french', 'anna']);
    assert.ok(got.said.includes(JSON.stringify(got.is.reel)), 'and in the words, for a client that shows Claude only those');
    const again = await call('make_reel', { ...got.is.reel, improves: first.is.id });
    assert.deepEqual([again.failed, again.is.language, again.is.narrator, again.is.kept], [false, 'french', 'anna', 2]);
    const plain = await call('get_reel', { id: (await call('make_reel', tea)).is.id });
    assert.deepEqual(Object.keys(plain.is.reel).sort(), ['format', 'scenes', 'title'], 'one like any other names neither');
    assert.match(plain.said, /^"Tea" is ready: 2 scenes, 0:14\. Watch it at /);
  }));

  it('names Peter as who reads where he reads a reel another would by itself', () => inChat(LIVE, async ({ call }) => {
    const peters = await call('get_reel', { id: (await call('make_reel', { ...tea, narrator: 'peter' })).is.id });
    assert.equal(peters.is.reel.narrator, 'peter', 'sent to make a new one, it is his voice again');
    const french = await call('get_reel', { id: (await call('make_reel', { ...tea, language: 'french' })).is.id });
    assert.deepEqual([french.is.reel.language, french.is.reel.narrator], ['french', undefined], 'nobody else reads French, so there is no choice to name');
  }));

  it('says so where the narrator asked for does not read the language asked for', () => inChat(LIVE, async ({ call }) => {
    const made = await call('make_reel', { ...tea, language: 'french', narrator: 'hugh' });
    assert.equal(made.is.narrator, undefined);
    assert.match(made.said, /\nHugh reads English only, so Peter reads this one\. Tell the person so\./);
    assert.equal(made.is.message, made.said);
    for (const how of [{ language: 'french' }, { language: 'french', narrator: 'peter' }, { narrator: 'hugh' }]) assert.doesNotMatch((await call('make_reel', { ...tea, ...how })).said, /reads English only/, JSON.stringify(how));
  }));

  it('says that Peter read it where the narrator asked for could not, and has them try again when it is changed', () => {
    let out = true;   // whether Speechify is down
    const away = async (dir, _log, _onLine, options) => { await record(dir); return options.voice?.engine === 'speechify' && out ? { peter: true } : undefined; };
    return inChat({ ...LIVE, record: away }, async ({ call }) => {
      const first = await call('make_reel', { ...tea, narrator: 'hugh' }), got = await call('get_reel', { id: first.is.id });
      assert.match(got.said, /\nHugh's voice could not be had when it was recorded, so Peter read it\./);
      assert.equal(got.is.reel.narrator, 'hugh', 'and he is who a change to it asks for');
      out = false;
      const second = await call('make_reel', { ...changed, improves: first.is.id });
      assert.equal(second.is.narrator, 'hugh');
      assert.doesNotMatch((await call('get_reel', { id: second.is.id })).said, /could not be had/);
    });
  });

  const bee = { name: 'bee', says: 'a bee', words: ['honeybee'], rows: ['..WW....', '.WWWkk..', 'kykykyk.', 'kykykykk', '.kkkkk..', '..k.k...'], colours: { W: '#dff3ff' } };
  const onStage = (things, place = 'park') => ({ title: 'Bees', scenes: [{ title: 'A bee', caption: 'A bee at work.', say: 'The bee is busy today.', picture: { type: 'stage', place, things, moves: [{ do: 'pulse', on: things[0].id, cue: 'bee' }] } }] });

  it('says which things it had no picture of, and what stands for each, as it draws none while anybody waits', () => {
    const store = freshStore(), picker = async () => ({ picks: new Map([['wyvern', [{ name: 'bee', says: 'a bee' }]]]), cents: 0 }), matcher = async () => ({ pairs: new Map(), standIns: new Map([['wyvern', 'bee']]), cents: 0 });
    return inChat({ store, bank: keptBank(store, createBank([bee])), matcher, picker }, async ({ call }) => {
      const made = await call('make_reel', onStage([{ id: 'b', is: 'bee', spot: 'left' }, { id: 'n', is: 'nectar drop', spot: 'middle' }, { id: 'w', is: 'wyvern', spot: 'right' }]));
      assert.match(made.said, /\nThere is no picture of nectar drop yet, so a plain card with its name stands there\. In place of wyvern is the nearest there is, bee\./);
      assert.doesNotMatch((await call('make_reel', onStage([{ id: 'b', is: 'bee', spot: 'left' }]))).said, /no picture|nearest/);
      const guide = (await call('reel_format', {})).said;
      assert.doesNotMatch(guide, /draws any it lacks/);
      assert.match(guide, /has thousands more pictures by name, and what it lacks is a plain card with its name\./);
    });
  });

  it('tells the website\'s own writers the same, and promises nothing is drawn that is not', async () => {
    const client = () => ({ messages: {}, beta: { messages: {} } }), ember = { PIXELREEL_WRITER: 'openrouter:meta/muse-ember-1.1', PIXELREEL_OPENROUTER_KEY: 'made-up' };
    for (const [env, says, never] of [[{}, /and what it lacks is a plain card with its name\./, /draws any it lacks/], [{ PIXELREEL_DRAW: '1' }, /and draws any it lacks\./, /plain card with its name/]]) {
      for (const more of [{}, ember]) {
        const { writer } = await reelMakers({ PIXELREEL_TRY: '1', ...env, ...more }, { store: freshStore(), client }), writers = writer.writers?.({ kind: 'notes', notes: ['Why is the sky blue?'] }) ?? [writer];
        assert.equal(writers.length, more.PIXELREEL_WRITER ? 2 : 1);
        for (const one of writers) {
          assert.match(one.made.told, says);
          assert.doesNotMatch(one.made.told, never);
        }
      }
    }
  });

  it('promises to draw what it lacks only where it does', () => {
    const store = freshStore();
    return inChat({ store, bank: keptBank(store, createBank([bee])), drawer: async () => null }, async ({ call }) => {
      assert.match((await call('reel_format', {})).said, /has thousands more pictures by name, and draws any it lacks\./);
      assert.doesNotMatch((await call('make_reel', onStage([{ id: 'n', is: 'nectar drop', spot: 'middle' }]))).said, /There is no picture/, 'it is being drawn');
    });
  });

  it('says so where the reel it is to change is not there', () => inChat({}, async ({ call }) => {
    const made = await call('make_reel', { ...tea, improves: 'https://reels.example/r/AbCdEfGhIjKlMnOpQrStUv' });
    assert.equal(made.failed, false);
    assert.match(made.said, /\nThe reel it was to change, AbCdEfGhIjKlMnOpQrStUv, is not there, so this is a new one\./);
    assert.doesNotMatch((await call('make_reel', { ...changed, improves: made.is.id })).said, /not there/);
  }));

  it('says that a video could not be made, instead of "ask again" for ever', () => inChat({ video: async () => { throw new Error('no room'); } }, async ({ call }) => {
    const { id } = (await call('make_reel', tea)).is;
    await call('get_reel_video', { id });
    assert.match((await call('get_reel_video', { id })).said, /^The video of "Tea" could not be made last time, so it is being tried again\. It takes about a minute; ask once more for the link, and if it still is not there, tell the person\. The reel itself plays at https:\/\/reels\.example\/r\//);
  }));

  it('offers only what is done with it: no small print that no page shows, and typed captions for where they are typed', () => inChat({}, async ({ client }) => {
    const { properties, $defs } = (await client.listTools()).tools.find((tool) => tool.name === 'make_reel').inputSchema;
    assert.equal(properties.note, undefined);
    for (const { description } of [properties.captions, $defs.scene.properties.captions]) assert.match(description, /in the chat and in the video/);
  }));

  it('passes on the whole of what is typed or pasted into a ready-made prompt', () => {
    // cut at 600 letters, a long link led nowhere and a letter lost its end, and Claude was not told
    const about = `${'what this letter wants of me, '.repeat(60)}and by when`, link = `https://example.com/story?${'from=newsletter&'.repeat(60)}end`;
    assert.equal(promptMessages('reel_about', { about }).messages[0].content.text, `Make me a pixel reel about this: ${about}`);
    assert.ok(promptMessages('reel_of_a_document', { link }).messages[0].content.text.startsWith(`Make me a pixel reel of the web page at ${link}. `));
  });
});

describe('a question tapped beside a reel, with its own reel kept ready', () => {
  it('is read by whoever was chosen on this device, as the voice panel says every reel they make is', async () => {
    const { readyRequest } = await import('../site/js/notes.js'), { keepNarrator } = await import('../site/js/voice.js');
    const kept = new Map(), storage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) };
    assert.deepEqual(readyRequest('Why is the sky blue?', storage), { notes: ['Why is the sky blue?'] }, 'nobody chosen: whoever reads near their home');
    keepNarrator(storage, 'hugh');
    assert.deepEqual(readyRequest('Why is the sky blue?', storage), { notes: ['Why is the sky blue?'], narrator: 'hugh' });
    assert.deepEqual(readyRequest('Why is the sky blue?', null), { notes: ['Why is the sky blue?'] }, 'a browser that keeps nothing');
    const watch = readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8');
    assert.match(watch, /async function givenReady\(question, still = null\) \{[^}]*?asked = JSON\.stringify\(readyRequest\(question, deviceStorage\(\)\)\);/);
  });
});
