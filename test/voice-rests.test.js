import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { clipFile, keptForVisitors, narrator } from '../scripts/voices.mjs';
import { ASKS_AGAIN_MS, EMPTY_AWAY_MS, Reels } from '../service/reels.mjs';
import { houseSays, sitePage } from '../service/site.mjs';
import { DiskStore } from '../service/store.mjs';
import { awaySaid } from '../site/js/voice.js';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-voice-rests-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
const tea = { format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'Leaves', caption: 'Tea is a leaf.', say: 'Tea is a leaf.', picture: { type: 'big', text: 'TEA' } }] };

// On 30 Dec 2026 the month's letters were used up. Each reel still asked Speechify first, and the pages went on saying that Imogen reads
describe('once Speechify says the month\'s letters are used up', () => {
  /** A service over `store`, its Speechify saying `status` to whoever asks, its clock `at`: { reels, asked }, `asked` who was asked to read, in turn. */
  const service = (store, clock, { status = 402 } = {}) => {
    const asked = [], says = { status };
    const record = async (dir, _log, onLine, { voice = null, onAway = () => {} } = {}) => {
      asked.push(voice?.voice ?? 'peter');
      const fails = voice?.engine === 'speechify' && says.status !== 200;
      if (fails) onAway({ account: [401, 402, 403].includes(says.status), ...(says.status === 402 ? { empty: true } : {}) });
      const raw = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8')), as = narrator(voice && !fails ? { engine: voice.engine, voice: voice.voice } : { engine: 'pocket' });
      const clips = raw.scenes.map(({ say }) => ({ text: say, file: clipFile(say, as), seconds: 2 }));
      mkdirSync(join(dir, 'audio'), { recursive: true });
      for (const { file } of clips) writeFileSync(join(dir, 'audio', file), 'ID3');
      writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ ...as, clips }));
      clips.forEach((clip, i) => onLine(i + 1, clips.length, clip, voice?.engine === 'speechify' && !fails ? clip.text.length : 0));
      return fails ? { peter: true } : {};
    };
    return { asked, says, reels: new Reels({ store, record, video: async () => {}, videoAfterVoice: false, narrators: ['imogen'], usual: 'imogen', now: () => clock.at }) };
  };
  const made = async (reels) => { const { id } = await reels.create(tea); await reels.idle(); return reels.status(id); };

  it('is not asked again for an hour, Peter reading from the first line, and is asked once more after it', async () => {
    const clock = { at: Date.UTC(2026, 11, 30, 19, 30) }, { reels, asked, says } = service(new DiskStore(join(tmp, 'hour')), clock);
    const first = await made(reels);
    assert.deepEqual([first.state, first.narrator, first.stoodFor], ['ready', undefined, 'imogen']);
    const next = await made(reels);
    assert.deepEqual([next.state, next.narrator, next.stoodFor], ['ready', undefined, 'imogen'], 'whoever chose her is told as before');
    assert.deepEqual(asked, ['imogen_32', 'peter']);
    assert.equal(await reels.voiceRest('peter'), false, 'and Peter never rests');
    clock.at += EMPTY_AWAY_MS;
    says.status = 200;
    assert.equal((await made(reels)).narrator, 'imogen');
    assert.deepEqual(asked, ['imogen_32', 'peter', 'imogen_32']);
    assert.equal(reels.voiceRests, false);
  });

  it('is said of the pages until a line has been read again, however long that is and whatever starts meanwhile', async () => {
    const clock = { at: Date.UTC(2026, 11, 30, 19, 30) }, store = new DiskStore(join(tmp, 'long')), one = service(store, clock);
    await made(one.reels);
    await one.reels.stop();
    clock.at += 3 * EMPTY_AWAY_MS;
    const { reels, asked, says } = service(store, clock);
    assert.equal(await reels.voiceRest(), false, 'the next reel asks once');
    assert.equal(reels.voiceEmpty, true, 'and the front page says Peter still');
    await made(reels);
    assert.deepEqual([asked, reels.voiceRests, reels.voiceEmpty], [['imogen_32'], true, true], 'a 402 begins another hour');
    clock.at += EMPTY_AWAY_MS;
    says.status = 200;
    assert.equal((await made(reels)).narrator, 'imogen');
    assert.equal(reels.voiceEmpty, false);
    await reels.stop();
    const last = service(store, clock);
    await last.reels.voiceRest();
    assert.equal(last.reels.voiceEmpty, false, 'and the next start knows that too');
  });

  it('is asked of once a day by the service itself, as it wakes, with one line nobody hears', async () => {
    const clock = { at: Date.UTC(2026, 11, 30, 19, 30) }, store = new DiskStore(join(tmp, 'daily')), said = [];
    const wakes = async (answer) => {
      const { reels } = service(store, clock);
      reels.oneLine = async (text, { voice }) => { said.push([text, voice]); return answer(); };
      await reels.askAgain();
      await reels.stop();
      return reels.voiceEmpty;
    };
    const no = () => { throw Object.assign(new Error('Speechify said 402'), { status: 402 }); }, down = () => { throw new Error('no answer'); };
    assert.equal(await wakes(no), false, 'never where nothing was ever wrong');
    service(store, clock).reels.cannotAway({ account: true, empty: true });
    await new Promise((ok) => { setTimeout(ok, 50); });
    clock.at += ASKS_AGAIN_MS - 1;
    assert.equal(await wakes(() => 6), true, 'nor before a day is over');
    assert.deepEqual(said, []);
    clock.at += 1;
    assert.equal(await wakes(down), true, 'no answer says nothing');
    assert.equal(await wakes(no), true);
    assert.equal(await wakes(() => 6), true, 'told no, it is another day');
    assert.deepEqual(said, [['Hello.', 'imogen_32'], ['Hello.', 'imogen_32']]);
    clock.at += ASKS_AGAIN_MS;
    assert.equal(await wakes(() => 6), false);
    assert.equal(await wakes(no), false, 'and it is known from then on');
  });

  it('is not undone by a line asked for before the account said no', async () => {
    const clock = { at: Date.UTC(2026, 11, 30, 19, 30) }, { reels } = service(new DiskStore(join(tmp, 'late')), clock);
    reels.cannotAway({ account: true, empty: true });
    reels.readAway();
    assert.deepEqual([reels.voiceRests, reels.voiceEmpty], [true, true]);
  });

  it('takes no voice from a reel with every line read already', async () => {
    const clock = { at: Date.UTC(2026, 11, 30, 19, 30) }, { reels, asked } = service(new DiskStore(join(tmp, 'whole')), clock, { status: 200 });
    const first = await made(reels);
    reels.cannotAway({ account: true, empty: true });
    const picture = { ...tea, scenes: [{ ...tea.scenes[0], picture: { type: 'big', text: 'LEAF' } }] };
    const { id } = await reels.create(picture, { improves: first.id });
    await reels.idle();
    const next = await reels.status(id);
    assert.deepEqual([next.state, next.narrator, next.stoodFor], ['ready', 'imogen', undefined]);
    assert.deepEqual(asked, ['imogen_32', 'imogen_32'], 'and nobody is asked for a line, as none is unread');
    // but Peter's reading of the same words is not hers, and she is not asked for one now
    const his = await reels.create(tea, { narrator: 'peter' });
    await reels.idle();
    const changed = await reels.create(picture, { improves: his.id, narrator: 'imogen' });
    await reels.idle();
    const { state, narrator: by, stoodFor } = await reels.status(changed.id);
    assert.deepEqual([state, by, stoodFor, asked.at(-1)], ['ready', undefined, 'imogen', 'peter']);
  });

  it('lets no line of a made reel be changed by whoever cannot read it, and says so before anybody is asked of its words', async () => {
    const clock = { at: Date.UTC(2026, 11, 30, 19, 30) }, { reels, asked } = service(new DiskStore(join(tmp, 'line')), clock, { status: 200 });
    const read = [];
    reels.lines = async (_raw, { was }) => { read.push(was); return { ok: true, mend: {} }; };
    const { id } = await made(reels);
    reels.cannotAway({ account: true, empty: true });
    await assert.rejects(reels.change(id, { scene: 1, say: 'Tea is a drink.' }), { name: 'LineError', message: 'Imogen cannot read new lines just now, so this one stays as it is.', status: 503 });
    assert.deepEqual([read, asked], [[], ['imogen_32']]);
  });

  it('is remembered by the next start of the service, which sleeps when nobody is on it', async () => {
    const clock = { at: Date.UTC(2026, 11, 30, 19, 30) }, store = new DiskStore(join(tmp, 'asleep')), before = service(store, clock);
    await made(before.reels);
    await before.reels.stop();
    clock.at += 10 * 60_000;
    const woken = service(store, clock);
    await made(woken.reels);
    assert.deepEqual(woken.asked, ['peter']);
    assert.ok(woken.reels.voiceRests);
    clock.at += EMPTY_AWAY_MS;
    const later = service(store, clock, { status: 200 });
    assert.equal((await made(later.reels)).narrator, 'imogen');
  });

  it('is asked as ever where what was kept makes no sense, or it failed for another reason', async () => {
    const clock = { at: Date.UTC(2026, 11, 30, 19, 30) };
    for (const kept of ['not json', '{"until": "soon"}', JSON.stringify({ until: clock.at + 30 * 24 * 60 * 60_000 }), 'null', '{}']) {
      const store = new DiskStore(mkdtempSync(join(tmp, 'odd-')));
      await store.put('voice/rests.json', kept);
      const { reels, asked } = service(store, clock, { status: 200 });
      await made(reels);
      assert.deepEqual(asked, ['imogen_32'], kept);
    }
    const { reels, asked } = service(new DiskStore(join(tmp, 'down')), clock, { status: 503 });
    await made(reels);
    await made(reels);
    assert.deepEqual(asked, ['imogen_32', 'imogen_32'], 'a stumble is no empty account');
  });
});

describe('the pages, while only Peter can read', () => {
  const home = (rests) => sitePage('home', 'https://reels.example', { narrators: ['imogen', 'hugh'], usual: 'imogen', rests, values: { here: 'on' } });
  const how = (rests) => Object.values(houseSays({ here: true, narrators: ['imogen', 'hugh'], usual: 'imogen', rests })).filter((one) => typeof one === 'string').join('\n');

  it('say so, and no other name as who reads', () => {
    assert.match(home(true), /Read by <\/span><span data-reader>Peter</);
    assert.match(home(true), /Only Peter can read new reels just now\./);
    assert.match(home(true), /id="voices" data-usual="imogen" data-rests/);
    assert.match(how(true), /Only Peter can read new reels just now\./);
    assert.match(how(true), /Peter will read the reels you make\./);
    assert.match(how(true), /Hear <span data-reader>Peter</);
  });

  it('tell whoever chose a voice that cannot be had so in the box, before they press', () => {
    assert.match(home(true), /<p class="mynotes-away" id="mynotes-away" hidden><\/p>\s*<button class="btn btn-gold mynotes-make"/);
    assert.match(home(true), /aria-describedby="mynotes-hint mynotes-away"/, 'and a screen reader says it as the box is reached');
    assert.equal(awaySaid('benjamin'), "Benjamin can't read just now, so Peter will.");
    for (const nobody of [null, 'peter']) assert.equal(awaySaid(nobody), '');
  });

  it('are as they were, once the others can', () => {
    assert.match(home(false), /Read by <\/span><span data-reader>Imogen</);
    for (const page of [home(false), how(false)]) assert.doesNotMatch(page, /Only Peter|data-rests|mynotes-away/);
  });
});

describe('the live site\'s letters', () => {
  it('are spent by the service alone, or where the account\'s page was looked at and half a month is left after', () => {
    const left = (said) => ({ PIXELREEL_SPEECHIFY_LEFT: said });
    assert.equal(keptForVisitors(500, { K_SERVICE: 'pixelreel' }), null);
    for (const env of [{}, left('plenty'), left(''), left('90,000'), left('/'), left('5/0'), left('2000/1000')]) assert.match(keptForVisitors(1, env), /shares Speechify's letters/);
    assert.equal(keptForVisitors(1000, left('90,000 / 100,000')), null);
    assert.equal(keptForVisitors(1000, left('51000/100000')), null);
    assert.match(keptForVisitors(1001, left('51000/100000')), /half are kept/);
    assert.match(keptForVisitors(1, left('0/100000')), /leave 0 of/);
    assert.match(keptForVisitors(800, left('53000/100000'), 3000), /half are kept/, 'what this run has used already counts too');
  });
});
