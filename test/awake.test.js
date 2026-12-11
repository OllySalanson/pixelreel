// A phone's screen kept on while a reel plays (site/js/awake.js): overnight round 9, anyone watching on a phone.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { screenKeeper } from '../site/js/awake.js';

/** A phone that gives the screen when asked (or refuses), and a page that can be left and come back to. */
function phone({ refuses = false } = {}) {
  const asked = [], given = [], listeners = {};
  const nav = {
    wakeLock: {
      async request(what) {
        asked.push(what);
        if (refuses) throw new Error('NotAllowedError');
        const lock = { released: false, on: {}, addEventListener(name, fn) { this.on[name] = fn; }, async release() { this.released = true; this.on.release?.(); } };
        given.push(lock);
        return lock;
      }
    }
  };
  const doc = { visibilityState: 'visible', addEventListener(name, fn) { listeners[name] = fn; } };
  const leave = () => { doc.visibilityState = 'hidden'; for (const lock of given) if (!lock.released) { lock.released = true; lock.on.release?.(); } listeners.visibilitychange(); };
  const back = () => { doc.visibilityState = 'visible'; listeners.visibilitychange(); };
  return { nav, doc, asked, given, leave, back };
}
const settled = () => new Promise((done) => setImmediate(done));

describe('a phone\'s screen, kept on while a reel plays', () => {
  it('asks for the screen when a reel plays, once, and lets it go when it stops', async () => {
    const p = phone(), keeper = screenKeeper(p);
    assert.equal(keeper.held, false);
    await keeper.keep(true);
    assert.deepEqual(p.asked, ['screen']);
    assert.equal(keeper.held, true);
    await keeper.keep(true);   // every tick of a playing reel says so again
    assert.equal(p.asked.length, 1, 'not asked for twice');
    await keeper.keep(false);
    assert.equal(p.given[0].released, true, 'paused or ended: the phone may sleep');
    assert.equal(keeper.held, false);
    await keeper.keep(true);
    assert.equal(p.asked.length, 2, 'played again, asked again');
  });

  it('asks again when the page is come back to with the reel still playing, and not with it stopped', async () => {
    const p = phone(), keeper = screenKeeper(p);
    await keeper.keep(true);
    p.leave();
    assert.equal(keeper.held, false, 'the browser takes it back when the page is left');
    await keeper.keep(true);
    assert.equal(p.asked.length, 1, 'never asked for behind another app');
    p.back();
    await settled();
    assert.equal(p.asked.length, 2);
    assert.equal(keeper.held, true);
    await keeper.keep(false);
    p.leave();
    p.back();
    await settled();
    assert.equal(p.asked.length, 2, 'nothing playing: nothing asked');
  });

  it('gives back a screen that came after the reel had stopped', async () => {
    const p = phone(), keeper = screenKeeper(p);
    const asking = keeper.keep(true);
    keeper.keep(false);   // paused before the phone answered
    await asking;
    await settled();
    assert.equal(p.given[0].released, true);
    assert.equal(keeper.held, false);
  });

  it('does nothing, and says nothing, where the phone refuses or the browser has no such thing', async () => {
    const no = phone({ refuses: true }), keeper = screenKeeper(no);
    await keeper.keep(true);
    assert.equal(keeper.held, false);
    await keeper.keep(false);
    const none = screenKeeper({ nav: {}, doc: { visibilityState: 'visible', addEventListener() {} } });
    await none.keep(true);
    assert.equal(none.held, false);
    await screenKeeper({ nav: undefined, doc: undefined }).keep(true);
  });

  it('is kept by the player that is playing, and let go only by that one', () => {
    const player = readFileSync(new URL('../site/js/player.js', import.meta.url), 'utf8');
    assert.match(player, /import \{ screenKeeper \} from '\.\/awake\.js';/);
    assert.match(player, /this\.tellPhone\(state\);\n {4}this\.keepAwake\(state\);/, 'told at every change, as the lock screen is');
    assert.match(player, /if \(state\.playing && !state\.ended\) \{\n {6}awakeFor = this;\n {6}\(awake \?\?= screenKeeper\(\)\)\.keep\(true\);\n {4}\} else if \(awakeFor === this\) \{\n {6}awakeFor = null;\n {6}awake\?\.keep\(false\);/, 'a reel paused further down the page does not let go of the one playing');
  });
});
