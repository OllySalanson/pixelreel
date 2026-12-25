// A line that dies half way, in a lift or a tunnel, never says so, and a browser goes on waiting for minutes. No key somebody has pressed may wait on it for good, greyed and with
// nothing said (ANSWER_MS, site/js/older.js): each here is asked of a service that takes the ask and never answers, as such a line does.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { AGAIN, Listener, RATE } from '../site/js/hearing.js';
import { keepReel } from '../site/js/kept.js';
import { sendLine } from '../site/js/line.js';
import { askPlay, deleteMine } from '../site/js/mine.js';
import { ANSWER_MS, reach, whileItComes } from '../site/js/older.js';
import { loadReel } from '../site/js/reels.js';
import { askForVideo } from '../site/js/video.js';

const id = 'abcdefghijklmnop123456', key = 'k'.repeat(32), reel = { id, key };
const aborted = () => Object.assign(new Error('This operation was aborted'), { name: 'AbortError' });
/** A fetch that is never answered, and is given up only by whoever asked. */
const dead = (url, { signal } = {}) => new Promise((_, no) => { signal?.addEventListener('abort', () => no(aborted())); });
/** And one that begins to answer and stops half way. */
const half = async (url, { signal } = {}) => new Response(new ReadableStream({ start(on) { on.enqueue(new TextEncoder().encode('{"state":"re')); signal?.addEventListener('abort', () => on.error(aborted())); } }), { status: 200 });
/** What `press` comes to once `ms` have gone by, or 'still waiting'. */
async function after(t, ms, press) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let came = 'still waiting';
  press().then((said) => { came = said; }, (err) => { came = err; });
  const settle = async () => { for (let i = 0; i < 20; i++) await new Promise((on) => { setImmediate(on); }); };
  await settle();
  assert.equal(came, 'still waiting');
  t.mock.timers.tick(ms);
  await settle();
  return came;
}

describe('a key pressed as the line dies', () => {
  const store = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  it('Delete it says the reel could not be reached, and can be pressed again', async (t) => {
    assert.equal(await after(t, ANSWER_MS.page, () => deleteMine(store, reel, { ask: dead })), 'unreached');
  });

  it('a line changed says so too, and that it may have gone through', async (t) => {
    const came = await after(t, ANSWER_MS.money, () => sendLine(reel, { scene: 0, say: 'It is due in May.', was: 'It is due in June.' }, { ask: dead, online: () => true }));
    assert.ok(came instanceof Error && came.lost, String(came));
  });

  for (const [how, get] of [['never answers', dead], ['stops half way', half]]) it(`a reel being saved for no internet is given up where the service ${how}`, async (t) => {
    const came = await after(t, ANSWER_MS.page, () => keepReel(id, { get, store: { open: async () => assert.fail('and nothing of it is put by') } }));
    assert.ok(came instanceof Error, String(came));
  });

  it('and a line only slow is waited for, as long as anything comes', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const settle = async () => { for (let i = 0; i < 20; i++) await new Promise((on) => { setImmediate(on); }); }, coming = {};
    const slow = async (path, { signal }) => new Response(new ReadableStream({ start(on) { coming[path] = on; signal.addEventListener('abort', () => on.error(aborted())); } }));
    const get = whileItComes(slow), came = [];
    for (const path of ['/film', '/voice']) get(path).then(async (res) => came.push(await res.text()), (err) => came.push(err.name));
    await settle();
    for (let i = 0; i < 6; i++) { t.mock.timers.tick(ANSWER_MS.page - 1000); coming['/film'].enqueue(new TextEncoder().encode('.')); await settle(); }
    assert.deepEqual(came, [], 'the voice waits its turn behind the film');
    coming['/film'].close();
    await settle();
    assert.deepEqual(came, ['......']);
    t.mock.timers.tick(ANSWER_MS.page);
    await settle();
    assert.deepEqual(came, ['......', 'AbortError'], 'and nothing more came');
  });

  it('one of the site\'s own reels is waited for on a slow line as long as anything comes of it, and where nothing does it is the internet\'s doing', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const was = globalThis.fetch, coming = {}, settle = async () => { for (let i = 0; i < 20; i++) await new Promise((on) => { setImmediate(on); }); };
    const files = { 'reel.json': readFileSync(new URL('../reels/pixel-reel/reel.json', import.meta.url)), 'manifest.json': Buffer.from('{"voice":"peter","clips":[]}') };
    globalThis.fetch = async (path, { signal }) => new Response(new ReadableStream({ start(on) { coming[path] = on; signal.addEventListener('abort', () => { try { on.error(aborted()); } catch { /* it had all come */ } }); } }));
    try {
      for (const [name, comes] of [['slow-line', true], ['dead-half-way', false]]) {
        let came = null;
        loadReel(name).then((show) => { came = show; }, (err) => { came = err; });
        await settle();
        const [reel, manifest] = [`/reels/${name}/reel.json`, `/reels/${name}/audio/manifest.json`].map((path) => coming[path]), whole = files['reel.json'], part = Math.ceil(whole.length / 6);
        manifest.enqueue(files['manifest.json']);
        manifest.close();
        for (let at = 0; at < (comes ? whole.length : part); at += part) { reel.enqueue(whole.subarray(at, at + part)); await settle(); t.mock.timers.tick(9_000); await settle(); }
        if (comes) reel.close(); else t.mock.timers.tick(15_000);
        await settle();
        if (comes) assert.equal(came?.name, name, 'it took 54 seconds, and it plays');
        else assert.ok(came instanceof TypeError, `the player says to check the internet for a TypeError alone, and never a browser's own words: ${came}`);
      }
    } finally { globalThis.fetch = was; }
  });

  it('a reel on the list that nobody answered for is asked after again when the list is drawn again', async (t) => {
    const was = globalThis.fetch, plays = new Map();
    globalThis.fetch = dead;
    try {
      assert.equal(await after(t, ANSWER_MS.page, () => askPlay(plays, id)), null);
      assert.equal(plays.size, 0);
    } finally { globalThis.fetch = was; }
  });

  it('a video asked for is too', async (t) => {
    assert.ok(await after(t, ANSWER_MS.page, () => askForVideo(id, { get: dead })) instanceof Error);
  });

  it('what somebody said is not sent twice more, once they have waited for it', async (t) => {
    let sent = 0;
    const listener = new Listener({ send: () => { sent++; return reach('/hear', { method: 'POST' }, ANSWER_MS.page, dead); } });
    assert.ok(AGAIN.length > 0);
    const came = await after(t, ANSWER_MS.page, () => listener.hear(new Int16Array(RATE)));
    assert.ok(came.late && sent === 1, `${came}, sent ${sent} times`);
  });
});
