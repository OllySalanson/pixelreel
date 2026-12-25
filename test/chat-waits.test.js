// How long the player inside a chat (service/app-bridge.js) waits for a line that is still to be read, on a clock of the test's own.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const BRIDGE = readFileSync(new URL('../service/app-bridge.js', import.meta.url), 'utf8');
/** Any element of the chat's page: all that is asked of one is there, and does nothing. */
const element = () => new Proxy(() => {}, { get: (of, name) => (name === Symbol.toPrimitive ? () => '' : (of[name] ??= name === 'dataset' ? { service: 'https://s.example' } : element())), set: (of, name, value) => { of[name] = value; return true; }, apply: () => element() });
const clip = (text) => ({ text, file: `${text}.mp3`, seconds: 6 });

/** What the player is given as a chat shows `shown`, whose service answers answer(ms) and whose player waits for a line where waits(ms) says: [ms, recordings, whether more come], as each changes. */
async function played(shown, answer, waits, until = 200_000) {
  let now = 0, last = 0, asked = 0;
  const due = new Map(), hands = [], heard = {};
  const window = { parent: { postMessage() {} }, addEventListener: (name, told) => { heard[name] = told; }, pixelreelAppWords: { english: {} }, get pixelreel() { return { source: waits(now) ? 'waiting' : 'clip' }; } };
  const document = { body: element(), documentElement: {}, getElementById: element, querySelector: element, createElement: element, addEventListener() {}, dispatchEvent: () => {
    const { clips, more } = window.pixelreelClips, before = hands.at(-1);
    if (before?.[1] !== clips.length || before?.[2] !== more) hands.push([now, clips.length, more]);
  } };
  vm.runInContext(BRIDGE, vm.createContext({ window, document, console, setTimeout: (run, ms) => { due.set(++last, [now + ms, run]); return last; }, clearTimeout: (id) => due.delete(id), CustomEvent: class {}, ResizeObserver: class { observe() {} }, startPixelreel() {}, fetch: async () => { asked = now; return { ok: true, status: 200, json: async () => answer(now) }; } }));
  heard.message({ source: window.parent, data: { jsonrpc: '2.0', method: 'ui/notifications/tool-result', params: { structuredContent: shown } } });
  const settle = () => new Promise((ok) => { setImmediate(() => setImmediate(ok)); });
  for (await settle(); due.size && now < until; await settle()) {
    const [id, [at, run]] = [...due].sort((a, b) => a[1][0] - b[1][0])[0];
    due.delete(id); now = at; run();
  }
  return { hands, asked };
}
const coming = (clips) => ({ state: 'recording', playable: true, title: 'x', watch: 'w', reel: {}, clips });
const PAGE = { example: 'why-does-popcorn-pop' }, one = [clip('one')], two = [clip('one'), clip('two')];

describe('a line still to be read, in a chat', () => {
  it('is waited for as long as on the page itself, and the reel goes on without it; one that comes late is played all the same', async () => {
    const { hands: [begun, on, ...rest], asked } = await played(PAGE, () => coming(one), (ms) => ms >= 5000);
    assert.deepEqual([begun, rest], [[0, 1, true], []]);
    assert.ok(on[0] >= 5000 + 10_000 && on[0] < 5000 + 14_000 && on[2] === false, `it goes on at ${on[0]} ms`);
    assert.ok(asked >= 90_000 && asked < 95_000, `and asks no more after ${asked} ms`);
    const late = (await played(PAGE, (ms) => (ms < 45_000 ? coming(one) : ms < 50_000 ? coming(two) : { state: 'ready', reel: {}, clips: two }), (ms) => ms < 17_000)).hands;
    assert.deepEqual(late.map(([, clips, more]) => [clips, more]), [[1, true], [1, false], [2, true], [2, false]]);
  });

  it('is waited for however long it takes where nothing stands still for it, and in a reel being made, which is only played once it stays ahead', async () => {
    const quick = await played(PAGE, (ms) => (ms < 30_000 ? coming(one) : { state: 'ready', reel: {}, clips: two }), () => false);
    assert.deepEqual(quick.hands.map(([, clips, more]) => [clips, more]), [[1, true], [2, false]]);
    const made = await played({ id: 'a1b2c3d4e5' }, () => coming(one), () => true, 150_000);
    assert.deepEqual(made.hands, [[0, 1, true]]);
  });
});
