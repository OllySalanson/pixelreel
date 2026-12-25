// One ask that reaches nobody, in the middle of a wait: a phone that slept, a lift, a train. Nothing of what the page knows by then may change
// for it but that it is trying again (two readers of the code, 25 December 2026).
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { AWAY } from '../site/js/mine.js';
import { Moment } from '../site/js/quiet.js';
import { watching } from './watched.js';

const id = 'oneaskthatreachednobod', key = 'k'.repeat(32), asked = `pixelreel-asked:${id}`;
const part = (name) => globalThis.document.getElementById(name);
/** What this device and this tab keep, as a browser does: written to, and read again. */
const keeps = (all) => ({ all, getItem: (name) => all[name] ?? null, setItem(name, value) { all[name] = String(value); }, removeItem(name) { delete all[name]; }, key: (at) => Object.keys(all)[at] ?? null, get length() { return Object.keys(all).length; } });
const mine = () => keeps({ 'pixelreel-mine': JSON.stringify([{ id, title: 'Your reel', key, at: 1_000_000 }]) });
const LOST = Symbol('nobody answers');

/** The page of a reel somebody made, `now()` what the service answers of it, or LOST. */
const waits = ({ now, state = 'writing', tab = {}, device = mine(), browser = {}, rid = [] }, work) => {
  const own = keeps(tab);
  return watching({ id, state, titled: 'Your reel', browser: { localStorage: device, sessionStorage: own, ...browser }, answer: (path) => {
    if (path === `/r/${id}`) rid.push(path);   // only to be rid of it is it asked for by that
    if (!path.includes('/play.json')) return {};
    const said = now();
    if (said === LOST) throw new TypeError('Failed to fetch');
    return said;
  } }, (watch) => work({ ...watch, device, own }));
};

it('leaves a letter\'s reel as it was: who to ring under it, on their list, and what they asked still in the tab', () => {
  let now = { state: 'writing', title: 'Your reel', given: 'picture', moment: 'street' };
  const words = JSON.stringify({ words: ['What does this mean for us?'], at: 1_000_000 });
  return waits({ now: () => now, tab: { [asked]: words } }, async ({ pass, device, own }) => {
    const looks = () => [part('watch-urgent').hidden, part('watch-away').hidden, JSON.parse(device.all['pixelreel-mine'] ?? '[]').length, Boolean(own.all[asked])];
    await pass(6000);
    assert.deepEqual(looks(), [true, true, 1, true]);
    now = LOST;
    await pass(12_000);
    assert.deepEqual(looks(), [true, true, 1, true]);
  });
});

it('offers nothing to send of a reel that is not made', () => {
  let now = { state: 'writing', title: 'Your reel' };
  const shown = () => globalThis.document.querySelectorAll('.watch-foot [data-send-it], .watch-foot [data-website]').filter((send) => !send.hidden).length;
  return waits({ now: () => now }, async ({ pass }) => {
    await pass(3000);
    assert.equal(shown(), 0);
    now = LOST;
    await pass(12_000);
    assert.equal(shown(), 0);
  });
});

it('and the way to somebody to ring is there when the page is opened again, or a simpler one is made of it, with no words to go by', () => {
  for (const kind of ['worry', 'unsure']) {
    const first = new Moment({ said: 'can i sleep there' }), again = new Moment({});
    for (const moment of [first, again]) moment.hear({ moment: kind, state: 'recording' });
    assert.deepEqual([again.unsure, again.lined, again.away], [first.unsure, first.lined, first.away], kind);
    assert.equal(again.unsure, true);
  }
  // but not of a photo, of which it is said that it is a worry only of what it is about; nor of an ordinary question; nor before anybody has said
  for (const [play, waited] of [[{ moment: 'worry', given: 'picture' }], [{ moment: 'everyday' }], [{ state: 'writing' }, true]]) {
    const moment = new Moment({});
    moment.hear(play);
    if (waited) moment.late();
    assert.equal(moment.unsure, false, JSON.stringify(play));
  }
});

it('a reel that could not be made is not offered to be kept, and one deleted as a friend watched says so', async () => {
  const rid = [];
  await waits({ state: 'failed', rid, now: () => ({ state: 'failed', title: 'Your reel', error: 'It did not work.', moment: 'child' }) }, async ({ pass }) => {
    await pass(3000);
    const [keep, remove] = part('watch-away').querySelectorAll('button');
    assert.deepEqual([part('watch-away').hidden, keep.hidden, remove.hidden], [false, true, false]);
    // a reader of that, the same night: the key that was put away is the one that says "Yes, delete it", so a frightened person had only No
    remove.click();
    assert.deepEqual([keep.textContent, keep.hidden, remove.textContent], ['Yes, delete it', false, 'No']);
    remove.click();
    assert.deepEqual([keep.hidden, remove.textContent], [true, 'Delete it']);
    remove.click();
    keep.click();
    await pass(200);
    assert.deepEqual(rid, [`/r/${id}`], 'and Yes deletes it');
  });
  const scene = (say) => ({ title: say, caption: say, say, picture: { type: 'big', text: 'TEA' } }), scenes = ['One.', 'Two.', 'Three.'].map(scene);
  let now = { state: 'ready', title: 'Tea', reel: { format: 'pixelreel/1', title: 'Tea', scenes }, clips: ['One.', 'Two.', 'Three.'].map((text, i) => ({ text, file: `https://reels.example/r/${id}/audio/${i}.mp3`, seconds: 4 })) };
  await watching({ id, state: 'ready', answer: () => now, seconds: (file) => (file.endsWith('/1.mp3') ? null : 4) }, async ({ page, pass }) => {
    await pass(200);
    page.start();
    now = { state: 'gone' };
    await pass(9000);
    assert.match(page.lines.map((line) => line.textContent).join(' '), /This reel has gone: whoever made it has deleted it\./);
    assert.equal(page.player, null, 'and nothing plays it');
    assert.ok(globalThis.document.querySelectorAll('.watch-foot [data-send-it]').every((send) => send.hidden));
  });
});

it('whoever made it is told who can watch it, and that it stays', () => waits({ state: 'ready', now: () => ({ state: 'ready', title: 'Tea' }) }, async ({ pass }) => {
  await pass(200);
  assert.equal(part('watch-kept').textContent, 'Only people you send its link to can watch. It stays until you delete it.');
}));

it('a simpler one of a reel that is on no list is on none either, and of an ordinary one is on the list as ever', async () => {
  for (const [moment, listed] of [['child', false], ['everyday', true]]) {
    const next = { id: 'thesimpleronethatisnew', title: 'Your reel', key: 'n'.repeat(32), watch: '/r/thesimpleronethatisnew', state: 'writing' }, device = mine();
    let answered = 0;
    await waits({ state: 'ready', device, now: () => ({ state: 'ready', title: 'Tea', moment }), browser: { AbortController, fetch: async (path) => {
      if (path === '/try') answered++;
      return { ok: true, status: 200, json: async () => (path === '/try' ? next : { state: 'ready', title: 'Tea', moment }) };
    } } }, async ({ pass }) => {
      await pass(1500);
      globalThis.document.querySelector('[data-remake="simpler"]').click();
      for (let i = 0; i < 200 && !device.all[moment === 'child' ? AWAY : 'pixelreel-mine']?.includes(next.id); i++) { await new Promise((done) => { setImmediate(done); }); await pass(50); }   // the press is given its word by the browser, in its own time
      assert.equal(answered, 1, moment);
      const list = JSON.parse(device.all['pixelreel-mine'] ?? '[]').map((one) => one.id);
      assert.equal(list.includes(next.id), listed, moment);
      assert.ok(Object.values(device.all).some((kept) => kept.includes(next.key)), 'and its key is on the device either way, to delete it by');
    });
  }
});
