// A line that dies half way, in a lift or a tunnel, never says so, and a browser goes on waiting for minutes. No key somebody has pressed may wait on it for good, greyed and with
// nothing said (ANSWER_MS, site/js/older.js): each here is asked of a service that takes the ask and never answers, as such a line does.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AGAIN, Listener, RATE } from '../site/js/hearing.js';
import { keepReel } from '../site/js/kept.js';
import { sendLine } from '../site/js/line.js';
import { deleteMine } from '../site/js/mine.js';
import { ANSWER_MS, reach } from '../site/js/older.js';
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
    const came = await after(t, ANSWER_MS.money, () => keepReel(id, { get, store: { open: async () => assert.fail('and nothing of it is put by') } }));
    assert.ok(came instanceof Error, String(came));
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
