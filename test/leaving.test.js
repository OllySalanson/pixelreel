// The page an account is deleted on (/account/delete: site/pages/delete.html, service/leave.mjs, site/js/delete.js), as the service sends it.
// Every name and price is made up.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { leaveSays, skipRows } from '../service/leave.mjs';
import { sitePage } from '../service/site.mjs';
import { many, startLeaving, staySays, sureSays, UNLISTED_SAYS } from '../site/js/delete.js';
import { notDoneSays, OUT_SAYS, UNSURE_SAYS } from '../site/js/door.js';
import { MINE_WITH } from '../site/js/mine.js';
import { daySays } from '../site/js/till.js';
import { onPage, settle } from './small-page.js';

const OFF = { sitekey: 'k', ways: ['google', 'facebook', 'microsoft'], signUp: true, free: { most: 3, period: 'month' } };
const ON = { ...OFF, till: { seller: { name: 'A Seller', email: 'help@example.org' }, from: ['£1'], plans: [{ id: 'small', name: 'Small', reels: 10, price: '£1', own: false }] } };
const page = (door = OFF) => sitePage('delete', 'https://reels.example', { door, values: { here: 'on' } });
const id = (i) => `${i}`.padStart(22, 'a');
/** `n` reels made here, and one only sent to them, which is not theirs to delete. */
const made = (n) => ({ 'pixelreel-mine': JSON.stringify([...Array.from({ length: n }, (nothing, i) => ({ id: id(i), title: `Reel ${i}`, key: `key-${i}`, made: 1000 - i, seen: 0 })), { id: id('sent'), title: 'Sent', key: '', made: 1, seen: 0 }]) });
const JO = { signedIn: true, email: 'jo@example.org' };
/** The front door with `now` signed in, which closes the account as `close` says. */
const doorWith = (now = JO, close = { out: true, closed: true, said: OUT_SAYS.close }) => {
  const asked = [];
  return { asked, now: async () => now, leave: async (how) => { asked.push(how); return close; } };
};
/** The page woken for `door`, on a clock that stands still. */
const woken = async (door, more = {}) => {
  await startLeaving(door, { clock: () => 0, forget: async () => {}, ...more });
  await settle();
};
const kept = () => JSON.parse(localStorage.getItem('pixelreel-mine')).map((reel) => reel.id);

describe('the page an account is deleted on', () => {
  it('has the key on it, for somebody signed in, and says to anybody at all what goes, what stays and who else keeps something', () => {
    const html = page(ON), words = html.split('<main')[1].split('</main>')[0].replace(/<wbr>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.doesNotMatch(html, /\{\{|undefined/);
    assert.match(html, /<button class="btn btn-gold btn-big" type="button" id="leave-go">Delete my account<\/button>/);
    assert.match(html, /<div class="for-out">\s*<button[^>]*data-open="account"[^>]*>Sign in to delete it<\/button>/);
    assert.match(html, /id="leave-in" hidden data-styled/, 'and nothing of being signed in to a page with no styles');
    for (const said of ['Your email address', 'The list of your reels', 'What stays Your reels at their own links A short note about each reel A few numbers such as how many reels you made this month', 'That copy stays', 'Google , Facebook or Microsoft', 'Stripe , if you paid', 'who saved your reel as a video still has it', 'hello@pixelreel.pro']) assert.ok(words.replace(/ ,/g, ',').includes(said.replace(/ ,/g, ',')), said);
    assert.doesNotMatch(words, /\bclose\b/i, 'one word for it, on the whole page');
    assert.doesNotMatch(page(), /Stripe/, 'and no word of paying where nothing is sold');
    assert.match(leaveSays({ door: { ways: ['google'] }, spriteSvg: () => '' }).leaveways, /<strong>Google<\/strong>, if you signed in with it, keeps/);
    assert.equal(leaveSays({ door: { ways: [] }, spriteSvg: () => '' }).leaveways, '');
  });

  it('draws its skip whole: every row as wide as the last, narrower to its foot', () => {
    const rows = skipRows(), wide = rows.map((row) => row.replace(/\./g, '').length);
    assert.equal(new Set(rows.map((row) => row.length)).size, 1);
    assert.ok(wide.every((n, i) => !i || n <= wide[i - 1]) && wide.at(-1) < wide[0]);
  });

  it('says how many reels are theirs, that they stay up, and puts them in the skip with a tick', async () => {
    await onPage(page(), { address: '/account/delete', stored: made(4), answer: () => Response.json({}) }, async ({ $ }) => {
      await woken(doorWith());
      assert.equal($('leave-named').textContent, 'Your 4 reels', 'not the one they were sent');
      assert.equal($('leave-which').textContent, 'Delete my 4 reels too');
      assert.equal($('leave-too').checked, false, 'never ticked for them');
      assert.match($('leave-stay').textContent, /they stay up/);
      assert.equal($('leave-reel').parentElement.id, 'leave-stays');
      await $('leave-too').press();
      assert.equal($('leave-reel').parentElement.id, 'leave-goes');
      assert.match($('leave-stay').textContent, /Their links stop working at once/);
      await $('leave-too').press();
      assert.equal($('leave-reel').parentElement.id, 'leave-stays', 'and back again');
    });
    await onPage(page(), { address: '/account/delete', stored: made(0), answer: () => Response.json({}) }, async ({ $ }) => {
      await woken(doorWith());
      assert.deepEqual([$('leave-reels').hidden, $('leave-which').textContent, $('leave-named').textContent, $('leave-sure').textContent], [false, 'Delete any reels made here too', 'Any reels you made', 'Delete your account?'], 'with none listed it is asked all the same, as one that showed who to ring is on no list');
      await $('leave-too').press();
      assert.deepEqual([$('leave-sure').textContent, $('leave-reel').parentElement.id], ['Delete your account and any reels made here?', 'leave-goes']);
    });
    assert.deepEqual([many(1), staySays(1, false), sureSays(1, true)], ['reel', 'Not ticked, it stays up: anybody with its link can still watch.', 'Delete your account and your reel?']);
  });

  it('asks first, with the keyboard on the question, takes no answer from the second tap of a double one, and any other at once', async () => {
    await onPage(page(), { address: '/account/delete', stored: made(2), answer: () => Response.json({}) }, async ({ $ }) => {
      const door = doorWith(), tap = (key, clientX, clientY) => key.dispatchEvent({ type: 'click', target: key, detail: 1, clientX, clientY, preventDefault() {} });
      await woken(door);
      tap($('leave-go'), 200, 400);
      assert.equal($('leave-sure').textContent, 'Delete your account, and leave your 2 reels up?');
      assert.equal(globalThis.document.activeElement.id, 'leave-sure');
      for (const [x, y] of [[206, 396], [230, 408], [150, 460]]) tap($('leave-yes'), x, y);
      assert.deepEqual(door.asked, [], 'the second tap of a double one, in the same place, or by a hand that shakes: 30 px off, it deleted the account of whoever had the biggest letters on a laptop (24 Dec 2026)');
      await $('leave-no').press();
      assert.deepEqual([$('leave-ask').hidden, $('leave-first').hidden, globalThis.document.activeElement.id], [true, false, 'leave-go']);
      tap($('leave-go'), 200, 400);
      tap($('leave-yes'), 120, 520);   // at once, by whoever knows what they want
      await settle();
      assert.deepEqual(door.asked, [{ closing: true }]);
      assert.equal($('leave-title').textContent, 'It is gone.');
      assert.equal($('leave-lead').textContent, 'Your email address and the list of your reels are deleted. Your 2 reels are still up. Want them gone too? Go to Your reels.');
      assert.equal(kept().length, 3, 'no reel was touched');
      assert.equal(globalThis.document.activeElement.id, 'leave-title');
    });
  });

  it('deletes every reel they made, each with its key, and then the account', async () => {
    await onPage(page(), { address: '/account/delete', stored: made(6), answer: () => Response.json({}) }, async ({ $ }) => {
      const door = doorWith(), deleted = [];
      await woken(door, { ask: async (path, { method, headers }) => { assert.deepEqual(door.asked, [], 'the reels first'); deleted.push([method, path, headers['x-reel-key']]); return Response.json({ deleted: true }); } });
      await $('leave-too').press();
      await $('leave-go').press();
      assert.equal($('leave-yes').textContent, 'Yes, delete it all');
      await $('leave-yes').press();
      await settle();
      assert.deepEqual(deleted.sort(), Array.from({ length: 6 }, (nothing, i) => ['DELETE', `/r/${id(i)}`, `key-${i}`]).sort());
      assert.deepEqual(kept(), [id('sent')], 'and the one they were sent is let be');
      assert.equal($('leave-lead').textContent, 'Your email address and the list of your reels are deleted. Your 6 reels are deleted too. Their links no longer work. Our spare copy goes in 7 days.');
    });
  });

  it('deletes with them any on no list, as it showed who to ring, and says the same whether there is one or not', async () => {
    const secret = { id: id('away'), key: 'its-key', made: 5 }, seen = [];
    for (const [listed, off, went] of [[2, [secret], 3], [2, [], 2], [0, [secret], 1], [0, [], 0]]) {
      const asked = [], said = [];
      await onPage(page(), { address: '/account/delete', stored: { ...made(listed), 'pixelreel-mine-away': JSON.stringify(off) }, answer: () => Response.json({}) }, async ({ $ }) => {
        await woken(doorWith(), { ask: async (path, { headers }) => { asked.push([path, headers['x-reel-key']]); return Response.json({ deleted: true }); } });
        said.push($('leave-which').textContent, $('leave-stay').textContent);
        await $('leave-too').press();
        said.push($('leave-stay').textContent, $('leave-sure').textContent);
        await $('leave-go').press(); await $('leave-yes').press(); await settle();
        said.push($('leave-title').textContent, $('leave-lead').textContent);
        assert.deepEqual([asked.length, JSON.parse(localStorage.getItem('pixelreel-mine-away'))], [went, []]);
        assert.equal(asked.some(([path, key]) => path.includes(secret.id) && key === secret.key), off.length > 0, 'it stayed up, and nothing said so (25 Dec 2026)');
      });
      seen.push(said);
    }
    assert.deepEqual([seen[0], seen[2]], [seen[1], seen[3]], 'or whoever deletes it on the family tablet would be told that somebody made one');
    assert.match(seen[0][2], /any made here that are not in Your reels/);
    assert.match(seen[2][5], /Any reels made here are deleted too/);
  });

  it('never gives one on no list away by how it fails, and leaves the reels in the skip once they have gone', async () => {
    const secret = { id: id('away'), key: 'its-key', made: 5 }, JO_OF = { signedIn: true, email: 'jo@example.org', of: 'jos-mark' };
    // no signal: what is said is what deleting the account alone says then
    for (const [listed, answer, said] of [[0, () => { throw new TypeError('no network'); }, UNSURE_SAYS], [0, () => new Response('', { status: 500 }), notDoneSays('failed', { closing: true })], [2, (path) => (path.includes(secret.id) ? new Response('', { status: 500 }) : Response.json({ deleted: true })), `2 reels are gone. ${notDoneSays('failed', { closing: true })}`]]) {
      await onPage(page(), { address: '/account/delete', stored: { ...made(listed), 'pixelreel-mine-away': JSON.stringify([secret]) }, answer: () => Response.json({}) }, async ({ $ }) => {
        const door = doorWith();
        await woken(door, { ask: async (path) => answer(path) });
        await $('leave-too').press(); await $('leave-go').press(); await $('leave-yes').press(); await settle();
        assert.deepEqual([$('leave-says').textContent, door.asked], [said, []]);
      });
    }
    // and once it is all gone, whose list this was goes from the device: the reels were drawn back among what stays, under "Your 2 reels are deleted too" (25 Dec 2026)
    for (const listed of [2, 0]) await onPage(page(), { address: '/account/delete', stored: { ...made(listed), [MINE_WITH]: JSON.stringify({ of: 'jos-mark' }) }, answer: () => Response.json({}) }, async ({ $ }) => {
      const door = doorWith(JO_OF), leave = door.leave;
      door.leave = async (how) => { localStorage.removeItem(MINE_WITH); return leave(how); };
      await woken(door, { ask: async () => Response.json({ deleted: true }) });
      await $('leave-too').press(); await $('leave-go').press(); await $('leave-yes').press(); await settle();
      assert.deepEqual([$('leave-title').textContent, $('leave-reel').parentElement.id], ['It is gone.', 'leave-goes'], `${listed} listed`);
    });
  });

  it('keeps the account where a reel would not go, says so, and has the rest gone at the next press', async () => {
    await onPage(page(), { address: '/account/delete', stored: made(3), answer: () => Response.json({}) }, async ({ $ }) => {
      let bad = true;
      const door = doorWith();
      await woken(door, { ask: async (path) => (bad && path.endsWith(id(1)) ? new Response('', { status: 500 }) : Response.json({ deleted: true })) });
      const press = async () => { await $('leave-go').press(); await $('leave-yes').press(); await settle(); };
      await $('leave-too').press();
      await press();
      assert.deepEqual(door.asked, [], 'the account is not closed over a reel that is still up');
      assert.equal($('leave-says').textContent, '2 reels are gone. One reel would not go, so your account is still here. Try again in a minute.');
      assert.equal($('leave-title').textContent, 'Delete your account');
      assert.equal($('leave-which').textContent, 'Delete my reel too');
      bad = false;
      await press();
      assert.deepEqual(door.asked, [{ closing: true }]);
      assert.equal($('leave-title').textContent, 'It is gone.');
    });
  });

  it('never says it is gone where it is not: the service not reached, or signed out on another device meanwhile', async () => {
    for (const close of [{ out: false, said: 'You are not online. Your account is not deleted yet. Try again in a minute.' }, { out: true, closed: false, said: 'You are signed out.' }]) await onPage(page(), { address: '/account/delete', stored: made(1), answer: () => Response.json({}) }, async ({ $ }) => {
      await woken(doorWith(JO, close));
      await $('leave-go').press();
      await $('leave-yes').press();
      await settle();
      assert.equal($('leave-title').textContent, 'Delete your account');
      assert.equal($('leave-says').textContent, close.said);
      assert.equal($('leave-ask').hidden, true);
    });
  });

  // the phone went under a bridge as Yes was pressed: the account went, and the page opened again said "Sign in to delete it" (25 Dec 2026)
  it('says it is gone as it opens where Yes was pressed here and the answer was lost, and to nobody who never pressed it', async () => {
    const gone = { signedIn: false, closed: 'jo' }, marked = { ...made(2), 'pixelreel-to-close': JSON.stringify({ of: 'jo', at: Date.now() }) };
    for (const [html, lead] of [[page(), 'Your email address and the list of your reels are deleted.'], [page(ON), 'If you paid, nothing more will be taken. Your email address and the list of your reels are deleted.']]) {
      const stored = { ...marked };
      await onPage(html, { address: '/account/delete', stored, answer: () => Response.json({}, { status: 401 }) }, async ({ $ }) => {
        const door = doorWith(gone);
        await woken(door);
        assert.deepEqual([$('leave-title').textContent, $('leave-lead').textContent, door.asked], ['It is gone.', `${lead} Your 2 reels are still up. Want them gone too? Go to Your reels.`, []]);
        assert.equal(stored['pixelreel-to-close'], undefined, 'said once');
      });
    }
    // found out on the home page first: this one asks for itself
    await onPage(page(), { address: '/account/delete', stored: { ...marked }, answer: () => Response.json({}) }, async ({ $ }) => {
      await startLeaving({ now: async ({ fresh } = {}) => (fresh ? gone : { signedIn: false }) }, { clock: () => 0 });
      await settle();
      assert.equal($('leave-title').textContent, 'It is gone.');
    });
    for (const [now, stored] of [[gone, made(2)], [{ ...gone, closed: 'sam' }, { ...marked }], [{ signedIn: false }, { ...marked }]]) await onPage(page(), { address: '/account/delete', stored, answer: () => Response.json({}) }, async ({ $ }) => {
      await woken(doorWith(now));
      assert.equal($('leave-title').textContent, 'Delete your account');
    });
  });

  it('says so before anybody presses Yes where the list of their reels did not come, as those would stay up with nobody to delete them', async () => {
    const jo = { ...JO, of: 'jos-mark' }, list = { of: 'jos-mark', reels: JSON.parse(made(3)['pixelreel-mine']).slice(0, 3), gone: [] };
    let answer = () => Response.json({}, { status: 503 });
    await onPage(page(), { address: '/account/delete', stored: {}, answer: () => answer() }, async ({ $, tell }) => {
      const door = doorWith(jo);
      await woken(door);
      await $('leave-go').press();
      assert.equal($('leave-pay').textContent, UNLISTED_SAYS);
      await $('leave-no').press();
      answer = () => Response.json(list);
      tell('online');
      await settle();
      assert.deepEqual([$('leave-which').textContent, kept().length], ['Delete my 3 reels too', 3], 'come after all, as the signal did');
      await $('leave-go').press();
      assert.equal($('leave-pay').textContent, '');
      await $('leave-yes').press();
      await settle();
      assert.equal($('leave-title').textContent, 'It is gone.');
    });
    answer = () => Response.json({ of: 'jos-mark', reels: [], gone: [] });
    await onPage(page(), { address: '/account/delete', stored: {}, answer: () => answer() }, async ({ $ }) => {
      await woken(doorWith(jo));
      await $('leave-go').press();
      assert.equal($('leave-pay').textContent, '', 'nor a word of it to somebody with none');
    });
  });

  it('tells whoever pays what becomes of that, before and after, and until when they may have it back', async () => {
    const now = Date.now(), DAY = 86_400_000, pay = { name: 'Small', price: '£1', reels: 10, state: 'on', until: now + 9 * DAY, zone: 'Europe/London' }, ended = 'Nothing more will be taken. Your email address and the list of your reels are deleted.';
    const mind = { ...pay, refund: now + 3 * DAY, seller: 'help@example.org' }, back = `Want your money back? Email help@example.org by ${daySays(mind.refund, mind.zone)}.`;
    for (const [paid, said, until] of [[pay, 'Nothing more will be taken. The month you paid for ends.', ''], [mind, 'Nothing more will be taken. The month you paid for ends.', back], [{ ...pay, state: 'late' }, 'Nothing more will be taken.', ''], [{ ...pay, state: 'ends' }, 'The month you paid for ends.', ''], [undefined, 'If you pay, nothing more will be taken, and the month you paid for ends.', ''], [null, '', '']]) {
      const answer = () => { if (paid === undefined) throw new TypeError('no signal'); return Response.json({ signedIn: true, plans: [], pay: paid }); };
      await onPage(page(ON), { address: '/account/delete', stored: made(1), answer }, async ({ $ }) => {
        await woken(doorWith(JO, { out: true, closed: true, said: ended, ...(until ? { back: until } : {}) }), { ask: async () => Response.json({ deleted: true }) });
        assert.equal($('leave-in').querySelector('.tip-back a').href, '/you', 'and a way back');
        await $('leave-too').press();
        await $('leave-go').press();
        assert.deepEqual([$('leave-pay').textContent, $('leave-back').textContent], [said, until]);
        await $('leave-yes').press();
        await settle();
        assert.equal($('leave-lead').textContent, `${ended} Your reel is deleted too. Its link no longer works. Our spare copy goes in 7 days.${until && ` ${until}`}`);
      });
    }
  });

  it('says their reel is deleted too in words that stand after any line: "So is your reel" came after where to have their money back (24 Dec 2026)', async () => {
    const paid = 'Account closed. Nothing more will be taken, and your email address is deleted. Want your money back? Email help@reels.example by 7 January.';
    await onPage(page(ON), { address: '/account/delete', stored: made(1), answer: () => Response.json({ signedIn: true, plans: [], pay: null }) }, async ({ $ }) => {
      await woken(doorWith(JO, { out: true, closed: true, said: paid }), { ask: async () => Response.json({ deleted: true }) });
      await $('leave-too').press();
      await $('leave-go').press();
      await $('leave-yes').press();
      await settle();
      assert.equal($('leave-lead').textContent, `${paid} Your reel is deleted too. Its link no longer works. Our spare copy goes in 7 days.`);
    });
  });
});
