// One press of Make it makes one reel and counts one, however bad the line (24 Dec 2026): with the signal gone just after it, the page
// said to try again, and the second press made a second reel. The first was counted, and nobody was ever shown it: of three free
// reels one was left after one was seen, and of ten paid for, eight. Here the real page asks a real service, down a line that can lose the answer.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { emailOf } from '../service/accounts.mjs';
import { MemoryDb } from '../service/db.mjs';
import { Door, doorSettings, MADE_COOKIE } from '../service/door.mjs';
import { RateLimit } from '../service/limits.mjs';
import { Reels } from '../service/reels.mjs';
import { createRobotCheck } from '../service/robot.mjs';
import { createService } from '../service/server.mjs';
import { sitePage } from '../service/site.mjs';
import { DiskStore } from '../service/store.mjs';
import { forgetPresses, lookIn, PRESS_KEEP_MS, PRESSES, pressOf, startLookingIn, throughDoor } from '../site/js/door.js';
import { openedMine, readAway, readMine, WRITING_TITLE } from '../site/js/mine.js';
import { FOUND_SAYS, startNotes } from '../site/js/notes.js';
import { keepTogether } from '../site/js/together.js';
import { claimWanted } from '../site/js/unsent.js';
import { onPage, settle } from './small-page.js';

const online = globalThis.fetch;   // a page's own fetch takes its place while it is open (onPage)
const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-one-press-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

const BASE = 'https://reels.example', MINE = 'My council tax letter says I owe 214 pounds by Friday and I do not know why';
const tea = { format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'Kettle', caption: 'Boil it.', say: 'Boil the kettle.', picture: { type: 'big', text: 'BOIL' } }] };

/** Stands in for npm run voices. */
async function fakeRecord(dir) {
  const reel = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
  mkdirSync(join(dir, 'audio'), { recursive: true });
  const clips = reel.scenes.map((s, i) => ({ text: s.say ?? s.caption, file: `clip${i}.mp3`, seconds: 6 }));
  clips.forEach((c) => writeFileSync(join(dir, 'audio', c.file), 'ID3'));
  writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
}

describe('one press of Make it', () => {
  const db = new MemoryDb(), store = new DiskStore(join(tmp, 'store'));
  const settings = doorSettings({
    PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: 'k', PIXELREEL_TURNSTILE_SECRET: 's', PIXELREEL_DOOR_SECRET: 'a door secret of more than thirty-two letters', PIXELREEL_DOOR_DB: 'memory',
    PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/month', PIXELREEL_REELS_PLAN_FREE: '3/month', PIXELREEL_REELS_PER_CONNECTION: '5'
  });
  let writer = async () => tea, checking = async () => {}, people = 0;
  /** A copy of the service, as a release starts one: the store and the database are all that two share. */
  const copyOf = async () => {
    const reels = new Reels({ store, record: fakeRecord, video: async () => {} });
    const robot = createRobotCheck({ secret: 's', hostname: 'reels.example', fetch: async (url, { body }) => { await checking(); return Response.json({ success: new URLSearchParams(body).get('response').startsWith('good:'), hostname: 'reels.example', action: 'make' }); } });
    const door = new Door({ settings, db, reels, baseUrl: BASE, mail: async () => ({ id: 'm' }), robot, log: () => {} });
    const server = createService({ reels, baseUrl: BASE, limits: { tries: new RateLimit({ perHour: 1000, perDay: 1000 }) }, writer: (...all) => writer(...all), trustProxy: true, door, log: () => {} });
    await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
    return { reels, door, server, local: `http://127.0.0.1:${server.address().port}` };
  };
  let live;
  const opened = [];
  const release = async () => { opened.push(live = await copyOf()); };
  before(release);
  after(() => { for (const { server } of opened) { server.close(); server.closeAllConnections(); } });
  const written = async () => { await live.server.written(); await live.reels.idle(); };

  /**
   * Somebody at their phone: what their browser keeps (`stored`) and its cookies, and the `line` it asks down: 'fine', 'lost' (it is asked, and
   * the answer never comes), 'cut' (its headers come, and the rest does not) or 'dead' (nothing gets out). `got` is each reel the
   * service gave them, whether it reached them or not.
   */
  async function person({ signedIn = true } = {}) {
    const from = `203.0.113.${++people}`, jar = new Map();
    if (signedIn) {
      const { id } = await live.door.accounts.signIn(emailOf(`jo${people}@example.org`), 'email');
      const [name, ...value] = live.door.sessions.cookie(id, 0).split(';')[0].split('=');
      jar.set(name, value.join('='));
    }
    const jo = { asking: 0, stored: { 'pixelreel-place': 'GB', [PRESSES]: '[]' /* else a page has the last one's, as these tests share its script */ }, session: {}, line: 'fine', got: [], sent: [], jar };
    jo.ask = async (...what) => { jo.asking++; try { return await asks(...what); } finally { jo.asking--; } };
    const asks = async (path, body, init = {}) => {
      if (jo.line === 'dead') throw new TypeError('Failed to fetch');
      const res = await online(`${live.local}${path}`, { ...init, headers: { ...init.headers, origin: BASE, 'x-forwarded-for': from, cookie: [...jar].map((one) => one.join('=')).join('; ') } });
      const trying = path === '/try' && init.method === 'POST', lost = trying && jo.line === 'lost';
      if (trying) { const answer = await res.clone().json(); jo.sent.push(init.headers['x-reel-press'] ?? null); if (answer.id) jo.got.push(answer.id); }
      if (lost) throw new TypeError('Failed to fetch');   // as a browser has it: no answer, and no cookie either
      for (const line of res.headers.getSetCookie()) { const [name, ...value] = line.split(';')[0].split('='); jar.set(name, value.join('=')); }
      return trying && jo.line === 'cut' ? new Response('{"id":"', { status: res.status }) : res;
    };
    jo.left = async () => (await (await jo.ask('/account', null)).json()).left;
    /** Opens the home page, as a tab of the same browser, and runs `work({ press(words), says(), went })`. */
    jo.open = (work) => onPage(sitePage('home', BASE, { door: { sitekey: 'k', ways: ['google'], signUp: true, free: { most: 3, period: 'month' } }, values: { here: 'on' } }), { address: '/', stored: jo.stored, session: jo.session, answer: jo.ask }, async ({ $, went, tell }) => {
      const were = ['MutationObserver', 'getComputedStyle', 'turnstile'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
      let tokens = 0, given = null;
      Object.defineProperty(globalThis, 'MutationObserver', { value: class { observe() {} disconnect() {} }, configurable: true, writable: true });
      Object.defineProperty(globalThis, 'getComputedStyle', { value: () => ({ visibility: 'visible', getPropertyValue: () => '' }), configurable: true, writable: true });
      Object.defineProperty(globalThis, 'turnstile', { value: { render: (container, how) => { given = how; return 1; }, reset() {}, execute() { given.callback(`good:${++tokens}:${people}:${Math.random()}`); } }, configurable: true, writable: true });
      try {
        startNotes('make', { first: true }).ready();
        const box = $('mynotes-box');
        await work({
          $, went, box, says: () => $('mynotes-says').textContent, left: () => globalThis.document.querySelector('[data-reels-left]').textContent,
          hears: async (here) => { const were = went.length; tell('pixelreel-account', { signedIn: true, here }); for (let i = 0; i < 40 && went.length === were; i++) await settle(5); },   // that they are in, as door.js says it
          press: async (words = null) => {
            if (words !== null) { box.value = words; await box.tell('input'); }
            const were = went.length;
            await $('mynotes-add').tell('submit');
            for (let i = 0; i < 400 && went.length === were && ['', 'One moment.'].includes($('mynotes-says').textContent); i++) await settle(5);   // till it goes to its reel, or says why not
          }
        });
        do await settle(10); while (jo.asking);   // what the page still asks is answered while it is open
      } finally {
        for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
      }
    });
    return jo;
  }
  const reelIn = (address) => address.replace('/r/', '');

  it('is one reel and counts one where the answer is lost and they try again as they are told, and they are given its key', async () => {
    for (const line of ['lost', 'cut']) {
      const jo = await person();
      await jo.open(async ({ press, says, went, box }) => {
        jo.line = line;
        await press(MINE);
        assert.match(says(), line === 'lost' ? /could not be reached\. Check your internet, then try again/ : /did not work\. Try again/);
        assert.equal(box.value, MINE, 'their words wait for the next press');
        jo.line = 'fine';
        assert.equal(await jo.left(), 2, 'it was made, and counted');
        await press();
        assert.deepEqual(went, [`/r/${jo.got[0]}`], 'the reel already begun is the one they are shown');
        assert.equal(await jo.left(), 2, `${line}: counted once`);
      });
      const [mine] = JSON.parse(jo.stored['pixelreel-mine']);
      assert.equal(mine.id, jo.got[0]);
      assert.ok(await live.reels.owns(mine.id, mine.key), 'and it is theirs to delete, as any they made');
      assert.equal(jo.stored[PRESSES], '[]', 'answered, the press is forgotten');
    }
  });

  it('is one however often the answer is lost, on a page loaded again, and across a release', async () => {
    const jo = await person();
    jo.line = 'lost';
    await jo.open(async ({ press }) => { await press(MINE); await press(); });
    await release();
    await jo.open(async ({ press, box, went }) => {
      assert.equal(box.value, MINE, 'as they left it');
      await press();
      jo.line = 'fine';
      await press();
      assert.deepEqual(went, [`/r/${jo.got[0]}`]);
    });
    assert.equal(new Set(jo.got).size, 1);
    assert.equal(jo.got.length, 4);
    assert.equal(await jo.left(), 2);
  });

  it('is one with two tabs open, and with two presses at the same moment', async () => {
    const jo = await person();
    jo.line = 'lost';
    await jo.open(({ press }) => press(MINE));
    jo.line = 'fine';
    await jo.open(async ({ press, went }) => { await press(MINE); assert.deepEqual(went, [`/r/${jo.got[0]}`], 'the other tab is given the same one'); });
    assert.equal(await jo.left(), 2);

    // both sent before either is answered, as a page loaded again while it asks sends them, with the robot check slow to say
    const sam = await person(), word = 'ab'.repeat(24);
    const checks = [];
    checking = () => new Promise((ok) => { checks.push(ok); });
    const send = () => sam.ask('/try', null, { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': `good:${Math.random()}`, 'x-reel-press': word }, body: JSON.stringify({ notes: [MINE] }) }).then((res) => res.json());
    const both = [send(), send()];
    for (let i = 0; i < 100 && !checks.length; i++) await settle(5);
    await settle(60);   // long enough for the second to come as far, were it not waiting for the first
    checking = async () => {};
    assert.equal(checks.length, 1, 'the second waits for the first');
    for (const say of checks) say();
    const [one, two] = await Promise.all(both);
    assert.ok(one.id);
    assert.deepEqual([two.id, two.key], [one.id, one.key]);
    assert.equal(await sam.left(), 2);
  });

  it('is another where anything in the question is changed, or nothing got out, or the last one was seen', async () => {
    const jo = await person();
    await jo.open(async ({ press, went }) => {
      jo.line = 'dead';
      await press(MINE);
      jo.line = 'fine';
      assert.equal(await jo.left(), 3, 'never asked, never counted');
      jo.line = 'lost';
      await press(MINE);
      jo.line = 'fine';
      await press(`${MINE}, and who do I ring`);
      assert.equal(new Set(jo.got).size, 2, 'a changed question is a new reel');
      assert.deepEqual(went, [`/r/${jo.got[1]}`]);
      assert.equal(await jo.left(), 1);
    });
    await written();
    await jo.open(async ({ press, went }) => {   // and the first question, asked again: that press is still waiting for its reel
      await press(MINE);
      assert.deepEqual(went, [`/r/${jo.got[0]}`]);
      assert.equal(await jo.left(), 1);
    });
    await jo.open(async ({ press }) => { await press(MINE); });
    assert.equal(new Set(jo.got).size, 3, 'given and seen, the same words asked again are another');
    assert.equal(await jo.left(), 0);
  });

  // real life F6, 24 Dec 2026: Sam has used the free one, asks another, and signs in with Google. With the front page open in another
  // tab, that one heard first, and took what Sam had asked for with nothing in its box: Sam came back to the question, and silence
  it('is made as they come back signed in, in the tab they pressed it in, whatever other tabs are open', async () => {
    const sam = await person({ signedIn: false });
    await sam.open(({ press }) => press('Why is the sky blue at noon'));
    assert.equal(sam.got.length, 1, 'the free one');
    await sam.open(async ({ press, says }) => { await press(MINE); assert.match(says(), /[Ss]ign in|account/); });
    const { id } = await live.door.accounts.signIn(emailOf('sam-two-tabs@example.org'), 'email'), [name, ...value] = live.door.sessions.cookie(id, 0).split(';')[0].split('=');
    sam.jar.set(name, value.join('='));
    const own = sam.session;
    for (const inItsBox of ['', MINE]) {   // opened before they asked, and after, when it has the same question in it
      sam.session = {};
      await sam.open(async ({ box, hears, went }) => { box.value = inItsBox; await hears(false); assert.deepEqual(went, [], `the other tab, with ${inItsBox ? 'the same words' : 'nothing'} in its box`); });
    }
    assert.equal(sam.got.length, 1);
    sam.session = own;
    await sam.open(async ({ hears, went }) => { claimWanted(); await hears(true); assert.deepEqual(went, [`/r/${sam.got[1]}`], 'and theirs goes to the reel, with nothing more to press'); });
    assert.equal(sam.got.length, 2, 'one reel');
  });

  it('makes another where the reel begun for it failed', async () => {
    const jo = await person();
    await jo.open(async ({ press, went }) => {
      writer = async () => { throw Object.assign(new Error('Claude could not be reached.'), { ours: true }); };
      jo.line = 'lost';
      await press(MINE);
      await written();
      assert.equal((await live.reels.status(jo.got[0])).state, 'failed');
      writer = async () => tea;
      jo.line = 'fine';
      await press();
      assert.equal(new Set(jo.got).size, 2);
      assert.deepEqual(went, [`/r/${jo.got[1]}`]);
    });
    await written();
    assert.equal((await live.reels.status(reelIn(`/r/${jo.got[1]}`))).state, 'ready');
  });

  it('is one for somebody not signed in too, and their device has it listed, so it is still their only one', async () => {
    const jo = await person({ signedIn: false });
    await jo.open(async ({ press, went }) => {
      jo.line = 'lost';
      await press(MINE);
      assert.ok(!jo.jar.has(MADE_COOKIE), 'the cookie went with the answer');
      jo.line = 'fine';
      await press();
      assert.equal(new Set(jo.got).size, 1);
      assert.deepEqual(went, [`/r/${jo.got[0]}`]);
      assert.match(jo.jar.get(MADE_COOKIE), new RegExp(`^\\d{4}-\\d{2}\\.${jo.got[0]}$`));
    });
    assert.ok(JSON.parse(jo.stored['pixelreel-last'] ?? jo.session['pixelreel-last'] ?? 'null') !== null, 'and the page is told it was their last, as it would have been');
    await jo.open(async ({ press, says }) => { await press('My cat will not eat her tea and I want to know why'); assert.match(says(), /Sign in to make more/); });
    assert.equal(live.door.connections.count(`203.0.113.${people}`), 1, 'and it is one of their connection\'s, not two');
  });

  it('counts nothing where the one they were given was ready, however its answer was lost', async () => {
    // a ready question tapped on a bad signal took a stranger's one free reel, and their first own question was asked to sign in (25 Dec 2026)
    const first = await live.reels.begin('Tea', { owned: true });
    await live.reels.write(first.id, tea);
    await written();
    const given = { owned: true, as: await live.reels.pressed('0123456789ab'.repeat(4)) };
    const ready = await live.reels.adopt('saved/ready/1', await live.reels.lend(first.id, 'saved/ready/1'), given);
    assert.deepEqual(await live.door.again({ headers: {} }, ready.id), { headers: {}, told: {} });
    assert.ok((await live.door.again({ headers: {} }, first.id)).headers['set-cookie'].startsWith(`${MADE_COOKIE}=`), 'as one written for them is');
  });

  /** Your reels on their device, newest first, as the pages read them. */
  const shelf = (jo) => readMine({ getItem: (key) => jo.stored[key] ?? null });

  it('is waiting in Your reels where they gave up and came back later, with nothing pressed again', async () => {
    for (const [signedIn, away] of [[true, 0], [false, 0], [true, 4 * 86400_000]]) {   // that night, without an account, and days after
      const jo = await person({ signedIn });
      jo.line = 'lost';
      await jo.open(async ({ press }) => { await press(MINE); });
      assert.deepEqual(shelf(jo), [], 'the page heard nothing of it');
      if (away) jo.stored[PRESSES] = JSON.stringify(JSON.parse(jo.stored[PRESSES]).map((one) => ({ ...one, at: one.at - away })));
      await written();
      jo.line = 'dead';
      await jo.open(async ({ says }) => { assert.equal(await lookIn(), null); assert.doesNotMatch(says(), /made after all/); });
      jo.line = 'fine';
      await jo.open(async ({ says, $, went }) => {
        const found = await lookIn();
        assert.equal(found.id, jo.got[0]);
        assert.equal(says(), `${FOUND_SAYS.made} ${FOUND_SAYS.watch}`, 'and it is said by the box');
        assert.equal($('mynotes-says').children[0].href, `/r/${jo.got[0]}`);
        assert.deepEqual(went, [], 'nothing opens by itself');
        assert.equal(await lookIn(), null, 'said once');
      });
      const [mine, ...more] = shelf(jo);
      assert.deepEqual([mine.id, more.length], [jo.got[0], 0]);
      assert.ok(await live.reels.owns(mine.id, mine.key), 'theirs to delete, as any they made');
      assert.equal(new Set(jo.got).size, 1);
      if (signedIn) assert.equal(await jo.left(), 2, 'and one is counted');
      else assert.match(jo.jar.get(MADE_COOKIE), new RegExp(`\\.${jo.got[0]}$`), 'their device has it listed, as it would have been');
    }
  });

  it('is on no list, and nothing says it was made, where its words were somebody’s own trouble', async () => {
    const jo = await person();
    jo.line = 'lost';
    await jo.open(async ({ press }) => {
      await press('my husband hits me');
      for (let i = 0; i < 1000 && !jo.got.length; i++) await settle(5);   // on a slow machine the press is still on its way
    });
    assert.equal(jo.got.length, 1, 'the reel was begun, and they never heard so');
    await written();
    assert.doesNotMatch(jo.stored[PRESSES], /husband|hits/, 'no word of it is kept');
    jo.line = 'fine';
    await jo.open(async ({ says }) => {   // whoever opens it there next
      assert.equal(await lookIn(), null);
      assert.doesNotMatch(says(), /made after all/);
    });
    assert.deepEqual(shelf(jo), []);
    const [away] = readAway({ getItem: (key) => jo.stored[key] ?? null });
    assert.equal(away?.id, jo.got[0], 'its key is kept where every such reel’s is, so its own page can still delete it');
  });

  it('is found by nobody once the page was left by Leave now', async () => {
    const jo = await person();
    jo.line = 'lost';
    await jo.open(async ({ press }) => { await press(MINE); for (let i = 0; i < 1000 && !jo.got.length; i++) await settle(5); forgetPresses(); });
    await written();
    assert.doesNotMatch(jo.stored[PRESSES] ?? '', /word/);
    jo.line = 'fine';
    await jo.open(async () => { assert.equal(await lookIn(), null); });
    assert.deepEqual(shelf(jo), []);
  });

  /** Presses Make it on `words` down a line that loses the answer, and shuts the page: on a slow machine the press is still on its way as it is shut. */
  const lose = async (who, words) => {
    who.line = 'lost';
    await who.open(async ({ press }) => { await press(words); for (let i = 0; i < 1000 && !who.got.length; i++) await settle(5); });
    assert.equal(who.got.length, 1, 'the reel was begun, and they never heard so');
    who.line = 'fine';
  };
  /** What the next page to open there finds of it: the reel, or null, where nothing is said of one either. */
  const next = async (who) => {
    let found;
    await who.open(async ({ says }) => { found = await lookIn(); if (!found) assert.doesNotMatch(says(), /made after all/); });
    return found;
  };
  const keptAway = (who) => readAway({ getItem: (key) => who.stored[key] ?? null }).map(({ id }) => id);

  it('is the same where only Claude hears it: till it has, nothing is said of anybody\u2019s, and it is asked again as the next page opens', async () => {
    let tell;
    const said = new Promise((ok) => { tell = ok; });
    live.reels.momentOf = async (words) => { await said; return /upstairs/.test(words) ? 'child' : 'ordinary'; };   // a line no rule hears
    try {
      const jo = await person(), sam = await person(), ali = await person();
      await lose(jo, 'The door at the top of the stairs upstairs is open again');
      assert.doesNotMatch(jo.stored[PRESSES], /away/, 'the page heard nothing in it');
      for (const who of [sam, ali]) await lose(who, MINE);
      for (const who of [jo, sam]) assert.deepEqual([await next(who), shelf(who), keptAway(who)], [null, [], []], 'nobody has said yet');
      ali.stored[PRESSES] = JSON.stringify(JSON.parse(ali.stored[PRESSES]).map((one) => ({ ...one, at: one.at - PRESS_KEEP_MS })));
      assert.equal(await next(ali), null);
      assert.deepEqual(shelf(ali).map(({ id, title }) => [id, title]), [[ali.got[0], WRITING_TITLE]], 'hours on it is in Your reels all the same, with no name');
      tell();
      await written();
      await Promise.all([jo, sam].map((who) => live.reels.judgedOnce(who.got[0])));
      assert.equal(await next(jo), null);
      assert.deepEqual([shelf(jo), keptAway(jo)], [[], jo.got]);
      assert.equal((await next(sam))?.id, sam.got[0], 'an everyday one is found, and said');
      assert.deepEqual(shelf(sam).map(({ id }) => id), sam.got);
    } finally { tell(); live.reels.momentOf = null; }
  });

  it('is found on a page left open as the internet comes back, which says one fewer is left', async () => {
    const jo = await person();
    await jo.open(async ({ press, says, left }) => {
      for (let i = 0; i < 100 && left() !== '3 reels left'; i++) await settle(5);
      assert.equal(left(), '3 reels left');
      jo.line = 'lost';
      await press(MINE);
      jo.line = 'fine';
      startLookingIn();
      for (let i = 0; i < 200 && left() !== '2 reels left'; i++) await settle(5);
      assert.equal(left(), '2 reels left');
      assert.equal(says(), `${FOUND_SAYS.made} ${FOUND_SAYS.watch}`);
    });
    assert.deepEqual(shelf(jo).map(({ id }) => id), [jo.got[0]]);
  });

  it('is the same press with a full stop put on it, or its spaces or capitals changed, till its reel has been opened', async () => {
    const jo = await person();
    jo.line = 'lost';
    await jo.open(async ({ press }) => { await press(MINE); });
    jo.line = 'fine';
    await jo.open(async ({ press, went }) => {
      await lookIn();
      await press(`  ${MINE.replace('council tax', 'Council  Tax')}. `);
      assert.deepEqual(went, [`/r/${jo.got[0]}`]);
    });
    assert.equal(new Set(jo.got).size, 1);
    assert.equal(await jo.left(), 2);
    await written();
    // found by the page, and watched from Your reels: asked again after that, it is another
    const sam = await person();
    sam.line = 'lost';
    await sam.open(async ({ press }) => { await press(MINE); });
    sam.line = 'fine';
    await sam.open(async ({ press, went }) => {
      await lookIn();
      openedMine(localStorage, { id: sam.got[0], title: 'Tea' });
      await press(MINE);
      assert.equal(new Set(sam.got).size, 2);
      assert.deepEqual(went, [`/r/${sam.got[1]}`]);
    });
  });

  it('has both reels in Your reels where the words were truly changed, as both were counted', async () => {
    const jo = await person();
    jo.line = 'lost';
    await jo.open(async ({ press }) => { await press(MINE); });
    jo.line = 'fine';
    await jo.open(async ({ press }) => { await press(`${MINE}, and who do I ring`); await lookIn(); });
    assert.equal(await jo.left(), 1);
    assert.deepEqual(shelf(jo).map(({ id }) => id).sort(), [...new Set(jo.got)].sort());
  });

  it('is on the list of the account it was counted against, for any device, though the page it was asked on never comes back', async () => {
    const jo = await person();
    jo.line = 'lost';
    await jo.open(async ({ press }) => { await press(MINE); });
    jo.line = 'fine';
    await written();
    const other = {}, storage = { getItem: (key) => other[key] ?? null, setItem: (key, value) => { other[key] = value; }, removeItem: (key) => { delete other[key]; } };
    await keepTogether(storage, { ask: (path, init) => jo.ask(path, null, init) });
    const [mine] = readMine(storage);
    assert.equal(mine.id, jo.got[0]);
    assert.ok(await live.reels.owns(mine.id, mine.key));
    // and on the device it was asked on it is one reel, not two
    await jo.open(async () => { await lookIn(); await keepTogether(localStorage); });
    assert.equal(shelf(jo).length, 1);
  });

  it('is told to nobody without its word, and a press that never got out, or whose reel failed or was deleted, has none', async () => {
    const jo = await person(), look = async (press) => (await jo.ask('/try?pressed', null, press ? { headers: { 'x-reel-press': press } } : {})).json();
    assert.deepEqual([await look(), await look('1'), await look('cd'.repeat(24))], [{}, {}, {}]);
    jo.line = 'dead';
    await jo.open(async ({ press }) => { await press(MINE); });
    jo.line = 'fine';
    await jo.open(async () => {
      assert.equal(await lookIn(), null);
      assert.equal(JSON.parse(localStorage.getItem(PRESSES)).length, 1, 'it may be made yet, by the same press again');
      localStorage.setItem(PRESSES, JSON.stringify(JSON.parse(localStorage.getItem(PRESSES)).map((one) => ({ ...one, at: one.at - PRESS_KEEP_MS }))));
      assert.equal(await lookIn(), null);
      assert.equal(localStorage.getItem(PRESSES), '[]', 'and is not asked about for ever');
    });
    jo.line = 'lost';
    await jo.open(async ({ press }) => { await press(MINE); });
    jo.line = 'fine';
    const [{ word }] = JSON.parse(jo.stored[PRESSES]), { id, key } = await look(word);
    assert.equal(id, jo.got[0]);
    await written();
    assert.equal((await jo.ask(`/r/${id}`, null, { method: 'DELETE', headers: { 'x-reel-key': key } })).status, 200);
    assert.deepEqual(await look(word), {});
  });

  it('needs a word nobody could guess, and a page that sends none is asked for as before', async () => {
    const jo = await person();
    const send = (press) => jo.ask('/try', null, { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': `good:${Math.random()}`, ...(press === null ? {} : { 'x-reel-press': press }) }, body: JSON.stringify({ notes: [MINE] }) }).then((res) => res.json());
    const ids = [await send(null), await send('1'), await send('1')].map(({ id }) => id);
    assert.equal(new Set(ids).size, 3);
    assert.equal(await jo.left(), 0);
  });
});

describe('the word a page makes up for a press', () => {
  const storage = (kept = {}) => ({ getItem: (key) => kept[key] ?? null, setItem: (key, value) => { kept[key] = value; }, kept });
  const withStorage = async (kept, work) => {
    const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { get: () => { if (!kept) throw new Error('blocked'); return kept; }, configurable: true });
    try { await work(); } finally { if (had) Object.defineProperty(globalThis, 'localStorage', had); else delete globalThis.localStorage; }
  };

  it('stays the same until it is answered, is kept without the words asked, and is let go of in six hours', async () => {
    const kept = storage();
    await withStorage(kept, async () => {
      const one = await pressOf('my letter'), other = await pressOf('my cat');
      assert.match(one.word, /^[0-9a-f]{48}$/);
      assert.equal((await pressOf('my letter')).word, one.word);
      assert.notEqual(other.word, one.word);
      assert.doesNotMatch(kept.kept[PRESSES], /letter|cat/);
      one.answered();
      assert.notEqual((await pressOf('my letter')).word, one.word);
      assert.equal((await pressOf('my cat')).word, other.word, 'the other still waits');
      kept.setItem(PRESSES, JSON.stringify(JSON.parse(kept.kept[PRESSES]).map((each) => ({ ...each, at: each.at - PRESS_KEEP_MS }))));
      assert.notEqual((await pressOf('my cat')).word, other.word);
      for (let i = 0; i < 60; i++) await pressOf(`question ${i}`);
      assert.ok(JSON.parse(kept.kept[PRESSES]).length <= 30);
      kept.setItem(PRESSES, '{"not":"a list"}');
      assert.ok((await pressOf('my cat')).word);
    });
  });

  it('is the same for the same question however its capitals, spaces and full stops are, but not for another link, file or voice', async () => {
    await withStorage(storage(), async () => {
      const words = async (asked) => { let word; await throughDoor(async (headers) => { word = headers['x-reel-press']; throw new TypeError('lost'); }, { asked }).catch(() => {}); return word; };
      const first = await words({ notes: ['Why is the sky blue'] });
      for (const same of ['why is the sky blue?', ' Why  is the sky\nblue. ', 'WHY IS THE SKY BLUE !']) assert.equal(await words({ notes: [same] }), first, same);
      for (const other of [{ notes: ['Why is the sky blue'], language: 'french' }, { notes: ['Why is the sky blue'], narrator: 'imogen' }, { notes: ['Why is the sky blue'], file: { data: 'QUJD' } }, { notes: ['Why is the sea blue'] }, { notes: ['Why is the sky blue'], next: 'a' }]) {
        assert.notEqual(await words(other), first, JSON.stringify(other));
      }
      assert.notEqual(await words({ notes: ['Why'], file: { data: 'QUJD' } }), await words({ notes: ['Why'], file: { data: 'qujd' } }));
      assert.notEqual(await words({ notes: ['https://example.org/AbC'] }), await words({ notes: ['https://example.org/abc'] }), 'a link\'s capitals may lead elsewhere');
      assert.notEqual(await words({ notes: ['It is 3.5 percent'] }), await words({ notes: ['It is 35 percent'] }));
    });
  });

  it('is remembered by the page alone in a browser that keeps nothing', async () => {
    await withStorage(null, async () => { assert.equal((await pressOf('blocked')).word, (await pressOf('blocked')).word); });
  });

  it('is sent with both asks of a press turned away for the robot check, and only where what is asked is given', async () => {
    await withStorage(storage(), async () => {
      const sent = [], answers = [[{ error: 'x', check: true }, { status: 403 }], [{ id: 'a', watch: '/r/a' }], [{ id: 'b', watch: '/r/b' }]];
      const send = async (headers) => { sent.push(headers['x-reel-press']); return Response.json(...answers.shift()); };
      const check = { token: async () => 't' };
      await throughDoor(send, { check, asked: '{}' });
      await throughDoor(send, { check });
      assert.equal(sent[0], sent[1]);
      assert.equal(sent[2], undefined);
    });
  });
});
