// The pages of somebody with an account (service/member.mjs): their own (/you, site/js/you.js) and the plans (/plans, startPlans
// in site/js/till.js), each on the page as the service sends it. Every price and name is made up.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { runInNewContext } from 'node:vm';
import { WHY } from '../service/numbers.mjs';
import { pagesAt, sitemapXml, sitePage } from '../service/site.mjs';
import { onCounted } from '../site/js/count.js';
import { ACCOUNT_SEEN, afreshForOthers, DOOR_LOST_SAYS, ELSEWHERE_SAYS, SIGNED_SAYS, startDoor } from '../site/js/door.js';
import { startSending } from '../site/js/send.js';
import { ASKS_SAYS, LATE_SAYS, LOOK_MS, PAID_SAYS, restless, startPlan, startPlans, startThanks, sureSays, thanksSays, TILL_SAYS, UNSHOWN_SAYS } from '../site/js/till.js';
import { ANSWER_MS } from '../site/js/older.js';
import { hears } from '../site/js/onepress.js';
import { OWN_END_SAYS } from '../site/js/ownend.js';   // the page fetches it as it needs it: read already here, or a busy machine takes longer over it than a test waits
import { startYou, TO_STOP_SAYS, waySays } from '../site/js/you.js';
import { onPage, pageOf, settle } from './small-page.js';

const SELLER = { name: 'A Seller', email: 'help@example.org' };
const OFF = { sitekey: 'k', ways: ['google'], signUp: true, free: { most: 3, period: 'month' } };
const ON = { ...OFF, till: { seller: SELLER, from: ['£1'], own: true, plans: [{ id: 'small', name: 'Small', reels: 10, price: '£1', own: false }, { id: 'big', name: 'Big', reels: 20, price: '£4', own: true }] } };
const page = (name, door = ON) => sitePage(name, 'https://reels.example', { door, values: { here: 'on' } });
const NEXT = Date.parse('2027-01-23T12:00:00Z');
const small = { id: 'small', name: 'Small', reels: 10, amount: 100, currency: 'gbp', price: '£1' }, big = { id: 'big', name: 'Big', reels: 20, amount: 400, currency: 'gbp', price: '£4', own: true };
const paying = (state, more = {}) => ({ signedIn: true, plans: [], seller: SELLER, pay: { name: 'Small', price: '£1', reels: 10, state, until: NEXT, left: 9, ...more } });
const JO = { signedIn: true, email: 'jo@example.org', via: 'google', plan: 'free', called: 'Free', emails: { used: true, news: false }, left: 2, most: 3, period: 'month' };

/** The front door as the pages are handed it, with somebody signed in (`now`), and what they asked of it. */
const doorWith = (now, more = {}) => {
  const asked = [];
  return { asked, now: async (how) => { asked.push(['now', how]); return now; }, prove: async () => { asked.push(['prove']); return ''; }, signUp: (why, { said }) => { asked.push(['signUp', said]); }, leave: async (how) => { asked.push(['leave', how]); return { out: true, said: 'Signed out.' }; }, ...more };
};

describe('an account\'s own page', () => {
  const reels = (many) => JSON.stringify(Array.from({ length: many }, (nothing, i) => ({ id: `${i}`.padStart(22, 'a'), title: `Reel ${i}`, name: i === 1 ? 'My own name' : '', key: 'k', made: 1000 - i, seen: 0 })));

  it('says who is signed in and how, which emails they have, and their three newest reels, by the names they gave', async () => {
    await onPage(page('you', OFF), { address: '/you', stored: { 'pixelreel-mine': reels(5) }, answer: () => Response.json({}) }, async ({ $ }) => {
      startYou(doorWith(JO));
      await settle();
      assert.equal($('you-email').textContent, 'jo@example.org');
      assert.equal($('you-way').textContent, 'with Google');
      assert.deepEqual([$('mail-used').checked, $('mail-news').checked, $('you-unchecked').hidden], [true, false, true]);
      assert.deepEqual($('you-reels').querySelectorAll('a').map((link) => [link.href, link.textContent]), [['/r/' + '0'.padStart(22, 'a'), 'Reel 0'], ['/r/' + '1'.padStart(22, 'a'), 'My own name'], ['/r/' + '2'.padStart(22, 'a'), 'Reel 2']]);
      assert.equal($('you-all').textContent, 'See all 5');
      assert.deepEqual([$('you-none').hidden, $('you-all').hidden, $('till')], [true, false, null], 'and no word of plans without the till');
    });
    for (const email of ['firstname.lastname@a-long-shop-name.example.org', 'a..b@example.org']) await onPage(page('you', OFF), { address: '/you', answer: () => Response.json({}) }, async ({ $ }) => {
      startYou(doorWith({ ...JO, email }));
      await settle();
      assert.equal($('you-email').textContent, email, 'a long address is all there');
      assert.equal($('you-email').querySelector('.whole').textContent, email.split('@')[1], 'and breaks after its @ first');
    });
    assert.deepEqual(['facebook', 'email', undefined, 'constructor'].map(waySays), ['with Facebook', 'by email', 'by email', 'by email']);
  });

  it('says so with no reels, and where it cannot reach the service shows nothing it does not know', async () => {
    await onPage(page('you', OFF), { address: '/you', answer: () => Response.json({}), online: false }, async ({ $, tell }) => {
      let now = null;
      const door = doorWith(null, { now: async () => now });
      startYou(door);
      await settle();
      assert.deepEqual([$('you-cards').hidden, $('you-lost').textContent], [true, 'You are not online. Check your internet, then try again.']);
      now = JO;
      tell('online');
      await settle();
      assert.deepEqual([$('you-cards').hidden, $('you-lost').textContent, $('you-none').hidden, $('you-all').hidden], [false, '', false, true]);
    });
  });

  it('keeps each tick as it is pressed, and puts it back, saying so, where it could not', async () => {
    let answer = () => Response.json({ saved: true });
    await onPage(page('you', OFF), { address: '/you', answer: () => answer() }, async ({ $, asked }) => {
      startYou(doorWith(JO));
      await settle();
      await $('mail-news').press();
      assert.deepEqual([asked.at(-1), $('mail-news').checked, $('mail-says').textContent], [['/account/emails', { news: true }], true, 'Saved.']);
      answer = () => { throw new TypeError('Failed to fetch'); };
      await $('mail-used').press();
      assert.deepEqual([asked.at(-1)[1], $('mail-used').checked, $('mail-used').disabled], [{ used: false }, true, false]);
      assert.match($('mail-says').textContent, /^Pixel Reel could not be reached/);
    });
  });

  it('is the way in again, and says why, once its owner has signed out on another device', async () => {
    // each tick said "Sorry, that did not work. Try again in a minute." for ever (24 Dec 2026)
    for (const [now, said] of [[{ signedIn: false, elsewhere: true }, 'You signed out on another device.'], [{ signedIn: false }, 'You are signed out.']]) {
      await onPage(page('you', OFF), { address: '/you', answer: () => Response.json({ signedIn: false }, { status: 401 }) }, async ({ $, document }) => {
        let is = JO;
        const door = doorWith(JO, { now: async () => is });
        $('you-title').scrollIntoView = () => {};
        startYou(door);
        await settle();
        is = now;
        await $('mail-news').press();
        await settle();
        assert.deepEqual([$('you-out-says').textContent, $('mail-says').textContent, $('mail-news').checked], [said, '', false]);
        assert.equal(document.activeElement.id, 'you-out-says', 'and the keyboard is on what it says');
      });
    }
    // where who is signed in cannot be asked either, or it was something else, it is as it was
    for (const now of [null, JO]) await onPage(page('you', OFF), { address: '/you', answer: () => Response.json({}, { status: now ? 422 : 401 }) }, async ({ $ }) => {
      let is = JO;
      startYou(doorWith(JO, { now: async () => is }));
      await settle();
      is = now;
      await $('mail-news').press();
      await settle();
      assert.deepEqual([$('you-out-says').textContent, $('mail-says').textContent], ['', DOOR_LOST_SAYS]);
    });
  });

  it('has a way to check an address nobody has checked, in the place of the emails', async () => {
    const { emails, ...rest } = JO, door = doorWith({ ...rest, unchecked: true });
    assert.ok(emails);
    await onPage(page('you', OFF), { address: '/you', answer: () => Response.json({}) }, async ({ $ }) => {
      startYou(door);
      await settle();
      assert.deepEqual([$('you-emails').hidden, $('you-unchecked').hidden], [true, false]);
      await $('you-check').press();
      assert.deepEqual(door.asked.at(-1), ['prove']);
    });
  });

  it('signs out at one press, says so, and leads to the one page an account is deleted on, away from that key', async () => {
    await onPage(page('you', OFF), { address: '/you', answer: () => Response.json({}) }, async ({ $, document }) => {
      const door = doorWith(JO), shownFrom = [];
      $('you-title').scrollIntoView = () => { shownFrom.push('you-title'); };
      startYou(door);
      await settle();
      assert.deepEqual([$('you-delete').tag, $('you-delete').href, $('you-delete').textContent], ['a', '/account/delete', 'Delete account'], 'one page says what goes and what stays: this one never said that the reels stay up (24 Dec 2026)');
      await $('you-out').press();
      assert.deepEqual(door.asked.at(-1)[0], 'leave');
      assert.equal($('you-out-says').textContent, 'Signed out.');
      assert.deepEqual([document.activeElement.id, document.activeElement.tabIndex], ['you-out-says', -1], 'the keyboard on the words, and not on the way in, which another Enter opened over them');
      assert.deepEqual(shownFrom, ['you-title'], 'and the page from its title, so that all of what was done is in sight on a small phone');
    });
  });

  it('says they are signed in still where that could not be done', async () => {
    await onPage(page('you', OFF), { address: '/you', answer: () => Response.json({}) }, async ({ $ }) => {
      startYou(doorWith(JO, { leave: async () => ({ out: false, said: 'You are not online. You are still signed in.' }) }));
      await settle();
      await $('you-out').press();
      assert.deepEqual([$('you-says').textContent, $('you-out').disabled, $('you-out-says').textContent], ['You are not online. You are still signed in.', false, '']);
    });
  });

  it('says what a plan costs and when it is next paid, with one press to stop and one to start again', async () => {
    let now = paying('on', { own: true });
    await onPage(page('you'), { address: '/you#paid=yes', answer: (path) => { if (path.endsWith('/stop')) now = paying('ends'); if (path.endsWith('/keep')) now = paying('on'); return Response.json(now); } }, async ({ $, document, asked }) => {
      document.documentElement.dataset.paying = 'yes';   // as boot.js has it, back from paying
      let told = 0;
      const plan = startPlan({ changed: () => { told += 1; } });
      assert.equal($('till-says').textContent, PAID_SAYS.yes);
      assert.equal(globalThis.location.hash, '', 'said once, never again on a reload');
      await plan.show();
      await settle();
      assert.equal(document.documentElement.dataset.paying, undefined, 'their plan is shown now that it is known');
      assert.deepEqual([$('you-when').hidden, $('you-offer').hidden], [true, false], 'when more come is said with what they cost');
      const shown = () => ['till-plans', 'own-end-key', 'till-card', 'till-stop', 'till-keep'].filter((id) => !$(id).hidden);
      assert.equal($('you-plan').textContent, 'Small, £1 a month. 10 more on 23 January.');
      assert.deepEqual(shown(), ['own-end-key', 'till-card', 'till-stop'], 'nothing dearer to buy, so no way to the plans');
      await $('till-stop').press();
      assert.deepEqual([asked.at(-1)[0], shown(), document.activeElement.id], ['/account/plan/stop', ['till-card', 'till-keep'], 'you-band-title'], 'never on the key that starts it again: another Enter, 0.8 seconds later, did (24 Dec 2026)');
      assert.deepEqual([$('you-stands').hidden, $('you-stands').textContent, $('you-stands').nextElementSibling.hidden], [false, 'You have stopped.', false], 'the big words, first, over how many reels are left, as big');
      assert.deepEqual([$('you-plan').querySelectorAll('strong').map((one) => one.textContent), $('you-plan').hidden, $('till-says').closest('li').className], [['Nothing more will be taken.'], false, 'you-top'], 'said over the key they pressed');
      // somebody who could not see it heard "One moment." and "Start paying again", and never that they had stopped (24 Dec 2026)
      const heard = () => [...document.activeElement.children.filter((one) => !one.hidden), $(document.activeElement.getAttribute('aria-describedby'))].map((one) => one.textContent).join('. ');
      assert.match(heard(), /^You have stopped\..*Nothing more will be taken\./, 'and read out, as it has the keyboard');
      assert.equal($('till-keep').getAttribute('aria-describedby'), 'you-plan', 'and again with the way back');
      await $('till-keep').press();
      assert.deepEqual([shown(), document.activeElement.id, told], [['till-card', 'till-stop'], 'you-band-title', 2], 'and the page asks again how many are left, which said a month more would come until it was reloaded');
      assert.match(heard(), /(?:^|\. )Small, £1 a month\. /, 'and so is what they pay again');
      assert.equal($('you-stands').hidden, true, 'under how many are left');
      await $('till-stop').press();
    });
  });

  it('keeps the way to the receipts of whoever paid, once their plan has ended, and has none for whoever never did', async () => {
    for (const receipts of [true, false]) await onPage(page('you'), { address: '/you', answer: (path) => Response.json(path.endsWith('/card') ? { go: 'https://stripe.example/receipts' } : { signedIn: true, plans: [small, big], seller: SELLER, ...(receipts ? { receipts } : {}) }) }, async ({ $, asked, went }) => {
      await startPlan().show();
      await settle();
      const line = $('till-card-line');
      assert.deepEqual([line.hidden, $('till-card').hidden, line.classList.contains('you-pays')], [!receipts, !receipts, !receipts], 'site.css hides a line of .you-pays from whoever pays for nothing');
      assert.deepEqual([$('you-plan').hidden, $('till-stop').hidden, $('you-stands').hidden], [true, true, true], 'and nothing else says that they pay');
      if (!receipts) return;
      await $('till-card').press();
      assert.deepEqual([asked.at(-1)[0], went], ['/account/plan/card', ['https://stripe.example/receipts']]);
    });
  });

  describe('signed out on another device, as it stood open', () => {
    // "Sign in first." beside Stop paying, on a page with nothing to sign in by: they went on paying (24 Dec 2026)
    const sam = { ...JO, of: 'sams-mark' };
    /** The page, whose service has `is.now` signed in (null for nobody) and `is.pay` paying, and a door to go with it. */
    const standing = async (is, work, more = {}) => {
      const door = doorWith(null, { now: async (how) => { door.asked.push(['now', how]); return is.now ?? { signedIn: false, elsewhere: true }; } });
      await onPage(page('you'), { address: '/you', stored: {}, ...more, answer: (path) => {
        if (!is.now) return Response.json({ error: TILL_SAYS.out }, { status: 401 });
        if (path === '/account/plan/stop') is.pay = paying('ends');
        return Response.json(is.pay);
      } }, async (at) => {
        startYou(door);
        await settle();
        await work({ ...at, door, stops: () => at.asked.filter(([path]) => path === '/account/plan/stop').length });
      });
    };

    it('has them sign in as they press Stop paying, and stops it as they come in, with no more to press', async () => {
      const is = { now: sam, pay: paying('on') }, stored = {};
      await standing(is, async ({ $, door, stops, tell }) => {
        is.now = null;
        await $('till-stop').press();
        await settle();
        assert.deepEqual([door.asked.at(-1), $('you-out-says').textContent, $('till-says').textContent, stops()], [['signUp', TO_STOP_SAYS.first], TO_STOP_SAYS.first, '', 1], 'over the way in, and on the page under it');
        assert.match(TO_STOP_SAYS.first, /You have not stopped paying yet\. Sign in/);
        is.now = sam;
        tell('pixelreel-account', { signedIn: true, here: true });
        await settle();
        assert.deepEqual([stops(), $('you-stands').textContent, $('you-stands').hidden, $('you-out-says').textContent, stored], [2, 'You have stopped.', false, '', {}], 'stopped, said, and nothing of it kept');
        tell('pixelreel-account', { signedIn: true, here: true });
        await settle();
        assert.equal(stops(), 2, 'and never again');
      }, { stored });
    });

    it('stops it on the page they come back to from a company, for them alone, and only within the day', async () => {
      const kept = (of, ago) => ({ 'pixelreel-to-stop': JSON.stringify({ of, at: Date.now() - ago }) }), HOUR = 3_600_000;
      for (const [of, ago, state, asked, said] of [['sams-mark', 60_000, 'on', 1, ''], ['sams-mark', 25 * HOUR, 'on', 0, ''], ['sams-mark', 60_000, 'ends', 0, ''], ['anothers', 60_000, 'on', 0, TO_STOP_SAYS.other], ['anothers', HOUR, 'on', 0, '']]) {
        await standing({ now: sam, pay: paying(state) }, async ({ $, stops }) => {
          assert.deepEqual([stops(), $('you-lost').textContent], [asked, said], `${of}, ${ago / 60_000} minutes, ${state}`);
        }, { stored: kept(of, ago) });
      }
      await standing({ now: null }, async ({ $, stops }) => {
        assert.deepEqual([stops(), $('you-out-says').textContent], [0, TO_STOP_SAYS.first], 'and until they are in, the page says so however often it is loaded');
      }, { stored: kept('sams-mark', 60_000) });
    });

    it('has them sign in for its other keys too, and says what was wrong where they are signed in after all', async () => {
      const is = { now: sam, pay: paying('ends') }, stored = {};
      await standing(is, async ({ $, door, asked, tell }) => {
        is.now = null;
        await $('till-keep').press();
        await settle();
        assert.deepEqual([door.asked.at(-1), $('you-out-says').textContent, stored], [['signUp', 'You are signed out. Sign in first.'], ELSEWHERE_SAYS.out, {}]);
        is.now = sam;
        tell('pixelreel-account', { signedIn: true, here: true });
        await settle();
        assert.equal(asked.filter(([path]) => path === '/account/plan/keep').length, 1, 'a press that would take money is theirs to make again');
      }, { stored });
      const door = doorWith(sam);
      await onPage(page('you'), { address: '/you', answer: (path) => (path === '/account/plan/stop' ? Response.json({ error: TILL_SAYS.out }, { status: 401 }) : Response.json(paying('on'))) }, async ({ $ }) => {
        startYou(door);
        await settle();
        await $('till-stop').press();
        await settle();
        assert.deepEqual([$('till-says').textContent, door.asked.some(([what]) => what === 'signUp')], [TILL_SAYS.out, false]);
      });
    });
  });

  // Signed out on another device, then in again on this page: what they pay had been asked for while nobody was in, and there was no plan on it, no price and no Stop paying (25 Dec 2026)
  describe('where what they pay did not come at first', () => {
    const sam = { ...JO, of: 'sams-mark' }, was = (document) => document.documentElement.dataset;
    /** The page as its own device remembers it, signed in and paying, with `is.now` signed in and `is.plans()` answering for the plan. */
    const opened = (is, work, stored = {}, address = '/you') => onPage(page('you'), { address, stored, answer: (path) => {
      if (path === '/account/plan/stop') { is.stops = (is.stops ?? 0) + 1; is.plans = () => Response.json(paying('ends')); }
      if (path === '/account/plan/keep') is.plans = () => Response.json(paying('on'));
      return is.plans();
    } }, async (at) => {
      Object.assign(was(at.document), { account: 'in', paid: '1' });
      startYou(doorWith(null, { now: async () => is.now }));
      await settle();
      await work(at);
    });
    const down = () => Response.json({}, { status: 503 }), nobody = () => Response.json({ signedIn: false, plans: [small, big], seller: SELLER });

    it('has their plan and Stop paying on it as they sign in again, with no need to load it again', async () => {
      const is = { now: { signedIn: false, elsewhere: true }, plans: nobody };
      await opened(is, async ({ $, tell }) => {
        Object.assign(is, { now: sam, plans: () => Response.json(paying('on')) });
        tell('pixelreel-account', { signedIn: true, here: true });
        await settle();
        assert.equal($('till-stop').hidden, false);
        assert.match($('you-plan').textContent, /£1 a month/);
      });
    });

    it('says that it did not load, to whoever pays and to nobody else, and shows it as the signal comes back', async () => {
      const is = { now: sam, plans: down };
      await opened(is, async ({ $, tell }) => {
        assert.deepEqual([$('till-says').textContent, $('till-stop').hidden], [UNSHOWN_SAYS, true]);
        is.plans = () => Response.json(paying('on'));
        tell('online');
        await settle();
        assert.deepEqual([$('till-says').textContent, $('till-stop').hidden], ['', false]);
      });
      await onPage(page('you'), { address: '/you', answer: down }, async ({ $ }) => { startYou(doorWith(sam)); await settle(); assert.equal($('till-says').textContent, ''); });
    });

    it('keeps their wish to stop until it is done, says so, and never stops what they have started again', async () => {
      const stored = { 'pixelreel-to-stop': JSON.stringify({ of: 'sams-mark', at: Date.now() }) }, is = { now: sam, plans: down };
      await opened(is, async ({ $ }) => { assert.deepEqual([is.stops, $('you-lost').textContent], [undefined, TO_STOP_SAYS.still]); }, stored);
      assert.ok(stored['pixelreel-to-stop'], 'kept for the next page');
      is.plans = () => Response.json(paying('on'));
      await opened(is, async ({ $ }) => { assert.deepEqual([is.stops, $('you-stands').textContent], [1, 'You have stopped.']); }, stored);
      assert.equal(stored['pixelreel-to-stop'], undefined);
      Object.assign(is, { stops: 0, plans: down });
      Object.assign(stored, { 'pixelreel-to-stop': JSON.stringify({ of: 'sams-mark', at: Date.now() }) });
      await opened(is, async ({ $, tell }) => {
        is.plans = () => Response.json(paying('ends'));
        tell('online');
        await settle();
        await $('till-keep').press();
        await settle();
      }, stored);
      is.plans = () => Response.json(paying('on'));
      await opened(is, async () => { assert.equal(is.stops, 0, 'stopped by hand, and started again'); }, stored);
    });

    // back from Google the page is drawn as it opens, and again as it hears that they are in, while the stop is on its way
    it('stops once, and says nothing else, where the page is drawn twice meanwhile', async () => {
      const stored = { 'pixelreel-to-stop': JSON.stringify({ of: 'sams-mark', at: Date.now() }) }, is = { now: sam, plans: () => Response.json(paying('on')) };
      const held = Promise.withResolvers();
      let stops = 0;
      await onPage(page('you'), { address: '/you#in=google', stored, answer: async (path) => {
        if (path !== '/account/plan/stop') return is.plans();
        stops++;
        await held.promise;
        return Response.json(paying('ends'));
      } }, async ({ document, $, tell }) => {
        Object.assign(was(document), { account: 'in', paid: '1' });
        startYou(doorWith(sam));
        await settle();
        tell('pixelreel-account', { signedIn: true, here: true });
        await settle();
        assert.deepEqual([stops, $('you-lost').textContent], [1, '']);
        held.resolve();
        await settle();
        assert.deepEqual([stops, $('you-stands').textContent, $('you-lost').textContent, stored['pixelreel-to-stop']], [1, 'You have stopped.', '', undefined]);
      });
    });

    it('says no more that they have not stopped once they have, by hand', async () => {
      const stored = { 'pixelreel-to-stop': JSON.stringify({ of: 'sams-mark', at: Date.now() }) };
      let fails = true;
      await onPage(page('you'), { address: '/you', stored, answer: async (path) => (path !== '/account/plan/stop' ? Response.json(paying('on')) : fails ? Response.json({ error: 'Try again.' }, { status: 503 }) : Response.json(paying('ends'))) }, async ({ document, $ }) => {
        Object.assign(was(document), { account: 'in', paid: '1' });
        startYou(doorWith(sam));
        await settle();
        assert.equal($('you-lost').textContent, TO_STOP_SAYS.still);
        fails = false;
        await $('till-stop').press();
        await settle();
        assert.deepEqual([$('you-stands').textContent, $('you-lost').textContent, stored['pixelreel-to-stop']], ['You have stopped.', '', undefined]);
      });
    });

    it('shows nobody what the last one in pays, and keeps the wish of somebody else', async () => {
      const wish = JSON.stringify({ of: 'jos-mark', at: Date.now() }), stored = { 'pixelreel-to-stop': wish }, is = { now: sam, plans: () => Response.json(paying('on')) };
      await opened(is, async ({ $, tell }) => {
        await $('till-stop').press();
        await settle();
        assert.equal(stored['pixelreel-to-stop'], wish, 'Jo has not stopped yet');
        Object.assign(is, { now: { ...JO, of: 'jos-mark' }, plans: down });
        tell('pixelreel-account', { signedIn: true, here: true });
        await settle();
        assert.deepEqual([$('you-plan').hidden, $('till-stop').hidden, $('till-keep').hidden, $('you-stands').hidden], [true, true, true, true]);
        assert.deepEqual([is.stops, stored['pixelreel-to-stop'], $('you-lost').textContent], [1, wish, TO_STOP_SAYS.still]);
      }, stored);
    });

    it('says that a payment is through once the plan is there, and has them sign in to see one where nobody is', async () => {
      const is = { now: sam, plans: () => Response.json(paying('on')) };
      await opened(is, async ({ $ }) => { assert.equal($('till-says').textContent, PAID_SAYS.yes); }, {}, '/you#paid=wait');
      Object.assign(is, { plans: () => Response.json({ signedIn: true, plans: [small, big], seller: SELLER }) });
      await opened(is, async ({ $ }) => { assert.equal($('till-says').textContent, PAID_SAYS.wait); }, {}, '/you#paid=wait');
      for (const [address, said] of [['/you#paid=wait', 'Your payment is on its way. Sign in to see it.'], ['/you', '']]) await opened({ now: { signedIn: false }, plans: nobody }, async ({ $ }) => { assert.match($('you-out-says').textContent, said ? new RegExp(`^${said}$`) : /^(?!.*payment)/); }, {}, address);
    });
  });

  // signed out on another page of ours, and Back pressed by whoever sat down next: their address, their reels' names and what they pay were on the screen (25 Dec 2026)
  it('is opened afresh where Back brings it back to anybody but the one it was left by', async () => {
    const mine = 'pixelreel-mine-with', of = (mark) => JSON.stringify({ of: mark, ids: [], gone: [], at: 1 }), tried = {};
    for (const [who, now] of Object.entries({ theirs: {}, nobody: { [ACCOUNT_SEEN]: 'out', [mine]: of('') }, another: { [mine]: of('kims-mark') } })) {
      await onPage(page('you'), { address: '/you', stored: { [ACCOUNT_SEEN]: 'in', [mine]: of('sams-mark') } }, async ({ document, tell }) => {
        let afresh = 0;
        globalThis.location.reload = () => { afresh += 1; };
        document.documentElement ??= { style: {} };
        afreshForOthers();
        tell('pageshow', undefined, { persisted: false });
        tell('pagehide');
        for (const [name, value] of Object.entries(now)) localStorage.setItem(name, value);
        tell('pageshow', undefined, { persisted: true });
        tried[who] = [afresh, document.documentElement.style.visibility];
      });
    }
    assert.deepEqual(tried, { theirs: [0, undefined], nobody: [1, 'hidden'], another: [1, 'hidden'] });
  });

  it('has the way to the name they gave their reels once the plan for it has ended, to see it and take it off', async () => {
    let kept = { name: 'Mill Lane Bikes', web: null, logo: null, light: false, ours: false, over: true };
    await onPage(page('you'), { address: '/you', answer: (path, body) => {
      if (path !== '/account/end') return Response.json({ signedIn: true, plans: [small, big], seller: SELLER, ending: true });
      if (body) kept = { ...kept, name: null };
      return Response.json(kept);
    } }, async ({ $, document, asked }) => {
      await startPlan().show();
      await settle();
      const line = () => [$('own-end-line').hidden, $('own-end-line-says').textContent, $('own-end-key').textContent];
      assert.deepEqual(line(), [false, 'Not on your new reels now.', 'See it']);
      assert.ok(!$('own-end-line').classList.contains('you-pays'), 'which site.css shows only to whoever pays');
      await $('own-end-key').press();
      await settle();
      const there = () => ['own-end-look', 'own-end-name', 'own-end-web', 'own-end-pick', 'own-end-save', 'own-end-small', 'own-end-back'].filter((id) => { for (let one = $(id); one; one = one.parent) if (one.hidden) return false; return true; });
      assert.deepEqual([$('own-end').hidden, $('own-end-title').textContent, $('own-end-save').textContent, there()], [false, 'How your reels ended', 'Take it off', ['own-end-look', 'own-end-save', 'own-end-small', 'own-end-back']], 'nothing to type');
      await $('own-end-form').requestSubmit();
      await settle();
      assert.deepEqual(asked.at(-1), ['/account/end', { name: '', web: '', logo: null }]);
      assert.deepEqual([$('own-end-says').textContent, there(), document.activeElement.id], [OWN_END_SAYS.gone, ['own-end-back'], 'own-end-back']);
      await $('own-end-back').press();
      assert.deepEqual([$('own-end').hidden, $('own-end-line').hidden, document.activeElement.id], [true, true, 'you-offer'], 'and the way to it has gone');
    });
  });

  it('says as they type that a name or an address for the end of their reels is too long, and cuts neither', async () => {
    // a charity's name of 51 letters was pasted in, and its box kept 40: "...Health and Well" went on the end of its reels with nothing said
    const { ENDING_SAYS } = await import('../site/js/ending.js');
    await onPage(page('you'), { address: '/you', answer: (path) => Response.json(path === '/account/end' ? { name: null, web: null, logo: null, light: false, ours: false } : { signedIn: true, plans: [small, big], seller: SELLER, ending: true }) }, async ({ $ }) => {
      await startPlan().show();
      await settle();
      await $('own-end-key').press();
      await settle();
      const type = (id, words) => { $(id).value = words; $(id).dispatchEvent(new Event('input', { bubbles: true })); return $('own-end-says').textContent; };
      const long = 'Northumberland Community Health and Wellbeing Trust', web = 'https://www.northumberland-community-health-and-wellbeing-trust.example/';
      for (const [id, words] of [['own-end-name', long], ['own-end-web', web]]) assert.ok(Number($(id).getAttribute('maxlength')) > words.length, `${id} takes all of it`);
      assert.equal(type('own-end-name', long), ENDING_SAYS.longName);
      assert.equal(type('own-end-name', 'Northumberland Health Trust'), '', 'and nothing once it fits');
      assert.equal(type('own-end-web', web), 'That web address is too long. 60 letters at most.');
      assert.equal(type('own-end-web', 'northumberland-health.example'), '');
      assert.equal(type('own-end-web', 'northum'), '', 'nor of half an address, which is still being typed');
    });
  });

  it('asks why once they have stopped, which nothing waits on, only of somebody whose answer is counted', async () => {
    const counted = (html) => html.replace('<html', '<html data-came'), stopping = (stored, work, html = counted(page('you', { ...ON, counts: true }))) => {
      let now = paying('on');
      return onPage(html, { address: '/you', stored, answer: (path) => { if (path.endsWith('/stop')) now = paying('ends'); if (path.endsWith('/keep')) now = paying('on'); return Response.json(now); } }, async (on) => {
        const heard = [];
        onCounted((name, params) => heard.push([name, params]));
        await startPlan().show(); await settle();
        await work({ ...on, heard });
      });
    };
    await stopping({ 'pixelreel-place': 'GB' }, async ({ $, document, heard, asked }) => {   // wherever the tests are run
      assert.equal($('till-why').hidden, true, 'nobody is asked before they stop');
      await $('till-stop').press();
      assert.deepEqual([$('till-why').hidden, $('till-keep').hidden, document.activeElement.id], [false, false, 'you-band-title'], 'stopped already, with the way back where it was');
      await $('till-keep').press();
      assert.equal($('till-why').hidden, true, 'not of one who started again');
      await $('till-stop').press();
      const many = asked.length, keys = $('till-why').querySelectorAll('[data-why]');
      assert.deepEqual(keys.map((key) => [key.dataset.why, key.textContent]), Object.entries(WHY));
      await keys[1].press();
      assert.deepEqual([heard, asked.length, $('till-why').hidden, $('till-says').textContent, document.activeElement.id], [[['why_stopped', { why: 'done' }]], many, true, 'Thank you.', 'till-says'], 'and the keyboard is on the thanks, not on Start paying again');
    });
    for (const stored of [{ 'pixelreel-count': 'off' }, { 'pixelreel-place': 'FR' }]) await stopping(stored, async ({ $ }) => { await $('till-stop').press(); assert.equal($('till-why').hidden, true); });
    await stopping({}, async ({ $ }) => { await $('till-stop').press(); assert.deepEqual([$('till-why'), $('till-keep').hidden], [null, false], 'nor where nothing is counted'); }, page('you'));
  });

  // pressed as it came, 18 of 20 were lost: the keys were there before anything heard them, and the words over them came after (24 Dec 2026)
  it('keeps the lines under the first out of sight until every key answers and none moves again', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const turns = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
    let give;
    await onPage(page('you'), { address: '/you', answer: () => new Promise((done) => { give = done; }) }, async ({ $, asked }) => {
      startYou(doorWith(JO));
      await new Promise(setImmediate); await turns();
      assert.deepEqual([$('you-email').textContent, $('you-cards').dataset.settled], ['jo@example.org', undefined], 'who they are is known, and what they pay is not');
      give(Response.json(paying('on')));
      for (let i = 0; i < 5; i++) await new Promise(setImmediate);
      assert.deepEqual([$('till-card-line').hidden, $('you-cards').dataset.settled, asked.length], [false, '', 1]);
    });
    await onPage(page('you'), { address: '/you', answer: () => new Promise(() => {}) }, async ({ $ }) => {
      startYou(doorWith(JO));
      await new Promise(setImmediate); await turns();
      t.mock.timers.tick(2900);
      assert.equal($('you-cards').dataset.settled, undefined);
      t.mock.timers.tick(200);
      assert.equal($('you-cards').dataset.settled, '', 'a till that does not answer keeps nobody from signing out');
    });
    assert.match(readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), /#you-cards:not\(\[data-settled\]\) :is\(\.you-list > li:not\(\.you-top\), \.who-from\) \{ visibility: hidden; \}/);
  });

  it('asks for another card where one failed, and goes to Stripe\'s page with its keys off', async () => {
    await onPage(page('you'), { address: '/you', answer: (path) => Response.json(path === '/account/plans' ? paying('late') : { go: 'https://stripe.example/card' }) }, async ({ $, went }) => {
      await startPlan().show();
      await settle();
      assert.deepEqual([$('till-card').textContent, $('till-card').classList.contains('btn-gold'), $('till-plans').hidden], ['Change card', true, true]);
      assert.equal($('till-card').nextElementSibling, $('till-keep'), 'before stopping');
      assert.deepEqual([$('you-stands').hidden, $('you-stands').textContent, $('you-stands').nextElementSibling.hidden], [false, LATE_SAYS, true], 'the big words are of the card, not the reels left');
      await $('till-card').press();
      assert.deepEqual([went, $('till-card').disabled], [['https://stripe.example/card'], true], 'a second press has nothing to press');
    });
  });

  it('leads to the check where their bank asks every month, and thanks them as they come back to the page from it', async () => {
    let now = paying('late', { asks: true });
    const answer = (path) => Response.json(path === '/account/plans' ? now : { go: 'https://stripe.example/bill/1' });
    await onPage(page('you'), { address: '/you#paid=bank', answer }, async ({ $, went, tell }) => {
      await startPlan().show();
      await settle();
      assert.deepEqual([$('till-says').textContent, $('till-card').textContent], [TILL_SAYS.bank, 'Go to the check']);
      assert.equal($('you-stands').textContent, ASKS_SAYS, 'never that their card did not pay');
      assert.match($('you-plan').textContent, /^We could not take this month's £1\. Say yes to your bank, or you go back to free\./);
      await $('till-card').press();
      assert.deepEqual(went, ['https://stripe.example/bill/1']);
      now = paying('on');
      tell('pageshow', undefined, { persisted: true });
      await settle();
      assert.deepEqual([$('till-says').textContent, $('you-stands').hidden, $('till-card').textContent], [PAID_SAYS.yes, true, 'Open']);
    });
    now = paying('late', { asks: true });
    await onPage(page('plans'), { address: '/plans', answer }, async ({ $, tell }) => {
      startPlans(doorWith(JO));
      await settle();
      assert.deepEqual([$('plans-title').textContent, $('plans-card').textContent], [ASKS_SAYS, 'Go to the check']);
      now = paying('on');
      tell('pageshow', undefined, { persisted: true });
      await settle();
      assert.equal($('plans-card').hidden, true);
    });
  });

  it('says so where stopping a month its card never paid for ends it at once', async () => {
    let now = paying('late');
    await onPage(page('you'), { address: '/you', answer: (path) => { if (path.endsWith('/stop')) now = { signedIn: true, plans: [small], seller: SELLER }; return Response.json(now); } }, async ({ $, document }) => {
      await startPlan().show();
      await settle();
      await $('till-stop').press();
      await settle();
      assert.deepEqual([$('till-says').textContent, $('you-plan').hidden], ['You have stopped. Nothing more will be taken.', true]);
      assert.equal(document.activeElement, $('till-says'), 'and the keyboard is on that');
    });
  });

  it('takes away a plan that is over as Stop is pressed again, and says so', async () => {
    let now = paying('on');
    await onPage(page('you'), { address: '/you', answer: (path) => (path.endsWith('/stop') ? Response.json({ error: TILL_SAYS.none }, { status: 409 }) : Response.json(now)) }, async ({ $, document }) => {
      await startPlan().show();
      await settle();
      now = { signedIn: true, plans: [small], seller: SELLER };
      await $('till-stop').press();
      await settle();
      assert.deepEqual([$('till-says').textContent, $('you-plan').hidden, $('till-stop').hidden], [TILL_SAYS.none, true, true]);
      assert.equal(document.activeElement, $('till-says'), 'and the keyboard is on that');
    });
  });

  it('leads to the plans from a free account', async () => {
    await onPage(page('you'), { address: '/you', answer: () => Response.json({ signedIn: true, plans: [small, big], seller: SELLER }) }, async ({ $ }) => {
      const plan = startPlan();
      await plan.show();
      await settle();
      assert.deepEqual([$('you-plan').hidden, $('you-when').hidden, $('till-plans').hidden, $('till-card').hidden], [true, false, true, true]);
      assert.equal($('you-offer').href, '/plans', 'the one way to them');
    });
  });

  it('thanks them once it is there, though a browser has put the words of the wait into another language meanwhile', async () => {
    let now = { signedIn: true, plans: [small, big], seller: SELLER };
    await onPage(page('you'), { address: '/you#paid=wait', answer: () => Response.json(now) }, async ({ $ }) => {
      const plan = startPlan(), says = $('till-says'), translate = (line) => { for (const [at, node] of line.nodes.entries()) if (typeof node === 'string') line.nodes[at] = `(po polsku) ${node}`; else translate(node); };
      await plan.show();
      translate(says);
      assert.deepEqual([says.textContent, plan.waits()], [`(po polsku) ${PAID_SAYS.wait}`, true]);
      now = { ...now, pay: { name: 'Small', plan: 'small', price: '£1', reels: 10, left: 10, state: 'on', until: Date.now() + 20 * 86_400_000 } };
      await plan.show();
      assert.deepEqual([says.textContent, $('you-offer').hidden, plan.waits()], [PAID_SAYS.yes, false, false], 'it said that it was on its way for good (25 Dec 2026)');
    });
  });

  it('sells nothing again to somebody whose payment is still on its way', async () => {
    await onPage(page('you'), { address: '/you#paid=wait', answer: () => Response.json({ signedIn: true, plans: [small, big], seller: SELLER }) }, async ({ $ }) => {
      await startPlan().show();
      assert.deepEqual([$('till-says').textContent, $('you-offer').hidden], [PAID_SAYS.wait, true]);
    });
  });
});

describe('the page of plans', () => {
  const open = (now, work, more = {}) => onPage(page('plans'), { address: '/plans', answer: (path) => Response.json(path === '/account/plans' ? (typeof now === 'function' ? now() : now) : { go: 'https://stripe.example/pay' }), ...more }, work);
  const choose = (document, id) => document.querySelector(`[data-plan="${id}"] [data-choose]`);
  const offered = (document) => document.querySelectorAll('[data-plan]').filter((card) => !card.hidden).map((card) => [card.dataset.plan, card.querySelector('[data-price]').textContent]);

  // real life F61, 24 Dec 2026: a browser in Ohio had £1 for 14 seconds on a slow phone, and then $2, on the page that asks for money
  it('is in the money of whoever looks, before it is first drawn, and says no price where it does not know theirs', async () => {
    const plans = [{ id: 'small', name: 'Small', reels: 10, price: '£1', prices: { GB: '£1', US: '$2' } }, { id: 'big', name: 'Big', reels: 20, price: '£4', prices: { GB: '£4', US: '$5' }, own: true }];
    const html = page('plans', { ...ON, till: { ...ON.till, plans } }), script = readFileSync(new URL('../site/js/boot.js', import.meta.url), 'utf8');
    const drawn = (zone, chosen = null) => {
      const document = pageOf(html), watchers = [], kept = (key) => (key === 'pixelreel-place' ? chosen : null);
      runInNewContext(script, { document: Object.assign(document, { addEventListener() {}, querySelector: (what) => (what === '.top-in' ? null : Object.getPrototypeOf(document).querySelector.call(document, what)) }), addEventListener() {}, setTimeout() {},
        location: { pathname: '/plans', search: '', hash: '' }, navigator: { onLine: true }, localStorage: { getItem: kept }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, matchMedia: () => ({ matches: false }), innerWidth: 1000, innerHeight: 700,
        MutationObserver: class { constructor(run) { watchers.push(run); } observe() {} disconnect() {} }, Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: zone }) }) } });
      for (const run of watchers) run();
      return [...offered(document).map(([, price]) => price), document.documentElement.dataset.priced];
    };
    const pounds = ['£1', '£4', undefined], dollars = ['$2', '$5', undefined], none = ['£1', '£4', 'wait'];
    assert.deepEqual([drawn('Europe/London'), drawn('America/New_York'), drawn('Pacific/Honolulu')], [pounds, dollars, dollars]);
    assert.deepEqual([drawn('Europe/London', 'US'), drawn('America/New_York', 'GB-SCT')], [dollars, pounds], 'the country they chose, before the time where they are');
    assert.deepEqual([drawn('Europe/Paris'), drawn('UTC'), drawn(undefined), drawn('Europe/London', 'FR'), drawn('Europe/London', 'anywhere')], [none, none, none, none, none], 'no price is shown (site.css) until the service says');
    assert.match(readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), /html\[data-priced="wait"\] \[data-prices\] strong \{ visibility: hidden; \}/);
    await onPage(html, { address: '/plans', answer: () => Response.json({ signedIn: false, plans: [{ ...small, price: '€3' }], seller: SELLER }) }, async ({ document }) => {
      document.documentElement.dataset.priced = 'wait';
      startPlans(doorWith({ signedIn: false }));
      await settle();
      assert.deepEqual([offered(document), document.documentElement.dataset.priced], [[['small', '€3']], undefined], 'and then it is');
    });
    for (const [priced, said] of [['wait', 'Pixel Reel could not be reached. Check your internet, then try again.'], [undefined, '']]) {
      await onPage(html, { address: '/plans', answer: () => { throw new TypeError('Failed to fetch'); } }, async ({ $, document }) => {
        if (priced) document.documentElement.dataset.priced = priced;
        startPlans(doorWith({ signedIn: false }));
        await settle();
        assert.equal($('plans-says').textContent, said, 'or why it cannot, only where no price is there to read');
      });
    }
  });

  it('leads to the page where their bank asks them, says why, and thanks them as they come back from it', async () => {
    const was = { ...LOOK_MS };
    LOOK_MS.now = 20;
    let name = 'Small';
    const answer = (path) => Response.json({ '/account/plans': { ...paying('on', { name }), plans: [big] }, '/account/plan/sum': { today: '£3', at: 1, card: '3155' }, '/account/plan/start': { bank: 'https://stripe.example/bill/1' } }[path]);
    try {
      await onPage(page('plans'), { address: '/plans', answer }, async ({ $, document, went, asked, tell }) => {
        startPlans(doorWith(JO));
        await settle();
        await choose(document, 'big').press();
        await settle();
        $('till-sure').checked = true;
        await $('till-go').press();
        await settle();
        assert.deepEqual([$('till-says').textContent, $('till-bank').hidden, $('till-bank').href, $('till-go').hidden, $('till-change').hidden], [TILL_SAYS.bank, false, 'https://stripe.example/bill/1', true, true], 'nobody has said no to their card');
        assert.equal(document.activeElement.id, 'till-bank');
        assert.deepEqual(went, []);
        // back, and not said yes yet; then said yes to, and heard of a moment later
        const before = asked.length;
        tell('focus');
        await settle(50);
        assert.ok(asked.length > before);
        assert.deepEqual(went, []);
        name = big.name;
        await settle(60);
        assert.deepEqual(went, ['/#paid=yes']);
      });
      name = 'Small';
      await onPage(page('plans'), { address: '/plans', answer }, async ({ $, document, asked, tell }) => {
        startPlans(doorWith(JO));
        await settle();
        await choose(document, 'big').press();
        await settle();
        $('till-sure').checked = true;
        await $('till-go').press();
        await settle();
        await $('till-back').press();
        assert.equal($('till-bank').hidden, true);
        await choose(document, 'big').press();
        await settle();
        assert.deepEqual([$('till-go').hidden, $('till-bank').hidden, $('till-says').textContent], [false, true, ''], 'chosen again, it is Pay again');
        const before = asked.length;
        tell('focus');
        await settle(50);
        assert.equal(asked.length, before, 'and nothing is looked for');
      });
    } finally { Object.assign(LOOK_MS, was); }
  });

  // 24 Dec 2026: on a slow phone the prices are drawn 3.7 seconds in, and the script that hears Get 10 comes ten seconds after. A press between was lost
  it('keeps a press made before its script has come, says so, and presses it as that wakes', async () => {
    /** Runs boot.js as the page is read, and gives what a click on the page does until the scripts come. */
    const boots = (document) => {
      const clicks = [];
      runInNewContext(readFileSync(new URL('../site/js/boot.js', import.meta.url), 'utf8'), { document: Object.assign(document, { addEventListener() {} }), addEventListener: (type, run) => { if (type === 'click') clicks.push(run); }, setTimeout() {},
        location: { pathname: '/plans', search: '', hash: '' }, navigator: { onLine: true }, localStorage: { getItem: () => null }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, matchMedia: () => ({ matches: false }), URL, URLSearchParams,
        MutationObserver: class { observe() {} disconnect() {} } });
      return async (key) => { await key.press(); for (const run of clicks) run({ target: key, preventDefault() {} }); };
    };
    const lit = (document) => document.querySelectorAll('.is-pressed').map((key) => `${key.closest('[data-plan]')?.dataset.plan ?? 'join'}: ${key.textContent}`);
    await open({ signedIn: true, plans: [small, big], seller: SELLER }, async ({ $, document }) => {
      const click = boots(document), says = $('plans-says');
      await click(choose(document, 'small'));
      assert.deepEqual([says.textContent, lit(document)], ['One moment.', ['small: One moment.']], 'said at once');
      await click(choose(document, 'big'));
      await click(choose(document, 'big'));
      assert.deepEqual([says.textContent, lit(document)], ['One moment.', ['big: One moment.']], 'the last one is what they mean');
      startPlans(doorWith(JO));
      await settle();
      assert.deepEqual([$('till-pay').hidden, $('till-title').textContent, says.textContent, lit(document), document.querySelectorAll('[data-choose]').map((key) => key.textContent)], [false, '20 new reels a month', '', [], ['Get 10', 'Get 20']], 'and there it is, without another press');
      await $('till-back').press();
      await click(choose(document, 'small'));
      assert.deepEqual([$('till-title').textContent, lit(document)], ['10 new reels a month', []], 'awake, a press is a press, and is kept no more');
    });
    await open({ signedIn: true, plans: [small, big], seller: SELLER }, async ({ $, document }) => {
      boots(document);
      startPlans(doorWith(JO));
      await settle();
      assert.equal($('till-pay').hidden, true, 'nothing is pressed for somebody who pressed nothing');
    });
    await onPage(page('you'), { address: '/you', answer: () => Response.json({ signedIn: false }) }, async ({ $, document }) => {
      const click = boots(document), key = document.querySelector('.you-out [data-open="account"]'), pressed = [];
      await click(key);
      assert.deepEqual([$('you-out-says').textContent, lit(document)], ['One moment.', ['join: One moment.']]);
      assert.ok($('you-out-says').classList.contains('sr-only'), 'on the key itself, and to a screen reader: nothing on the page moves');
      hears(key, () => { pressed.push('open'); });
      await settle();
      assert.deepEqual([pressed, $('you-out-says').textContent, $('you-out-says').classList.contains('sr-only'), lit(document), key.textContent], [['open'], '', false, [], 'Join or sign in'], 'once, and as the door wakes');
    });
  });

  // found by axe, 24 Dec 2026: the step before Pay and the one for a name and logo take the page's own big words away, and theirs were a smaller
  // heading, so a screen reader's key for the main heading of the page found none. Stop our emails? was spoken as a status, and no heading at all
  it('has a main heading at every step, for a screen reader to go to, and only the one of the step that shows', () => {
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    for (const [name, own, step, shows] of [['plans', 'plans-title', 'till-title', null], ['you', 'you-title', 'own-end-title', '.you:has(#own-end:not([hidden])) #you-title']]) {
      const main = [...page(name).matchAll(/<h1\b([^>]*)>/g)].map(([, says]) => says);
      assert.deepEqual(main.map((says) => /id="([^"]*)"/.exec(says)[1]).sort(), [own, step].sort());
      if (shows) assert.ok(css.includes(`${shows} { display: none; }`), 'the page\'s own goes as the step comes');
      else assert.match(page(name), new RegExp(`<div id="plans-pick">[\\s\\S]*id="${own}"[\\s\\S]*id="plans-list"[\\s\\S]*id="till-pay"`), 'the page\'s own is in what is hidden as the step comes (startPlans)');
    }
    for (const name of ['plans', 'you', 'stop']) assert.doesNotMatch(page(name), /<h[1-6]\b[^>]*\brole=/, `${name}: a heading given another role is a heading no longer`);
  });

  it('says all of what is about to be paid before Pay, which goes to Stripe\'s own page', async () => {
    await open({ signedIn: true, plans: [small, big], seller: SELLER }, async ({ $, document, asked, went }) => {
      const heard = [];
      onCounted((name, { step }) => heard.push([name, step]));
      startPlans(doorWith(JO));
      await settle();
      assert.deepEqual(heard, []);
      await choose(document, 'big').press();
      assert.deepEqual([$('plans-pick').hidden, $('till-pay').hidden, $('till-title').textContent, document.activeElement.id], [true, false, '20 new reels a month', 'till-title']);
      assert.match($('till-days').textContent, /^Today£420 new reels.+£420 more$/, 'what is taken today, and what is taken next');
      const facts = $('till-facts').textContent, more = $('till-more').textContent;
      for (const said of ['It goes on, at £4 a month, until you press Stop paying there.', '£4 is all you pay.', 'We email you a reminder every 6 months', `Changed your mind? Email ${SELLER.email} by`]) assert.ok(facts.includes(said), said);
      for (const said of ['Unused reels do not carry over.', 'Your own name and logo']) assert.ok(more.includes(said) && !facts.includes(said), `${said}: apart from the plain facts of paying`);
      const mind = $('till-facts').nodes.at(-1).nodes, at = mind.findIndex((node) => String(node).endsWith('@'));
      assert.ok(at >= 0 && mind[at + 1].classes.has('whole'), 'an address breaks after its @ where it must, and not in a word (addressBits)');
      assert.match(readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), /\n\.till-more \{[^}]*grid-template-columns: minmax\(0, 1fr\)/, 'the card is no wider than the page, however long an address in it');
      assert.ok($('till-title').classList.contains('sr-only'), 'the ticket says it to whoever sees it');
      const step = $('till-pay').textContent, order = ['20 more', 'Unused reels', 'Stop any time in your account.', 'It goes on', 'Changed your mind', 'All of it, in the terms', 'Pay £4 a month', 'Sold by'].map((said) => step.indexOf(said));
      assert.deepEqual([...order].sort((a, b) => a - b), order, 'how to stop is said straight after what is taken, and all of it but who sells before Pay');
      assert.ok(!order.includes(-1));
      assert.equal($('till-seller').textContent, 'Sold by A Seller. help@example.org');
      assert.equal($('till-go').textContent, 'Pay £4 a month');
      await $('till-back').press();
      assert.deepEqual([$('plans-pick').hidden, document.activeElement], [false, choose(document, 'big')], 'back on what was pressed');
      await choose(document, 'big').press();
      await $('till-go').press();
      assert.deepEqual([asked.at(-1), went, $('till-go').disabled], [['/account/plan/start', { plan: 'big', amount: 400, currency: 'gbp' }], ['https://stripe.example/pay'], true]);
      assert.deepEqual(heard, [['shop', 'plan'], ['shop', 'plan'], ['shop', 'stripe']], 'for the owner\'s numbers (came.js)');
    });
  });

  it('leads quietly to who sells, in the terms, from the step before Pay, where they say', async () => {
    const html = page('plans', { ...ON, till: { ...ON.till, who: 'Jo Example, 1 Quiet Lane' } }), way = '<a href="/terms#who">Who you buy from</a></p>';
    assert.deepEqual([html.split(way).length, page('plans').includes('/terms#who')], [2, false]);
    await onPage(html, { address: '/plans', answer: () => Response.json({ signedIn: true, plans: [small, big], seller: SELLER }) }, async ({ $, document }) => {
      startPlans(doorWith(JO));
      await settle();
      await choose(document, 'small').press();
      assert.equal($('till-pay').hidden, false);
      assert.ok($('till-pay').textContent.includes('Who you buy from') && !/Sold by|Quiet Lane/.test($('till-pay').textContent));
    });
  });

  it('has whoever\'s card is refused for a dearer plan change it there and then', async () => {
    const session = {};
    await onPage(page('plans'), { address: '/plans', session, answer: (path) => {
      if (path === '/account/plans') return Response.json({ ...paying('on'), plans: [big] });
      if (path.endsWith('/sum')) return Response.json({ today: '£3.13', at: 1766, card: '4242' });
      return path.endsWith('/card') ? Response.json({ go: 'https://stripe.example/card' }) : Response.json({ error: TILL_SAYS.refused, card: true }, { status: 402 });
    } }, async ({ $, document, asked, went }) => {
      startPlans(doorWith(JO));
      await settle();
      await choose(document, 'big').press();
      assert.equal($('till-change').hidden, true);
      await $('till-sure').press();
      await $('till-go').press();
      assert.deepEqual([$('till-says').textContent, $('till-change').hidden, $('till-go').hidden], [TILL_SAYS.refused, false, false]);
      await $('till-back').press();
      await choose(document, 'big').press();
      assert.equal($('till-change').hidden, true, 'chosen again, it is Pay first');
      await $('till-sure').press();
      await $('till-go').press();
      await $('till-change').press();
      assert.deepEqual([asked.at(-1), went], [['/account/plan/card', { change: true }], ['https://stripe.example/card']]);
      assert.equal(JSON.parse(session['pixelreel-plan']).plan, 'big', 'which they come back to');
    });
  });

  it('moves whoever pays up a plan only once they have ticked that they mean it, for the sum and from the card it says', async () => {
    let say = null;
    await onPage(page('plans'), { address: '/plans', answer: (path) => {
      if (path === '/account/plans') return Response.json({ ...paying('on'), plans: [big] });
      return path.endsWith('/sum') ? new Promise((said) => { say = (answer) => said(Response.json(answer)); }) : Response.json({ paid: true });
    } }, async ({ $, document, asked, went }) => {
      startPlans(doorWith(JO));
      await settle();
      const starts = () => asked.filter(([path]) => path.endsWith('/start')), words = () => [$('till-sure-says').textContent, $('till-sure-card').textContent];
      await choose(document, 'big').press();
      assert.deepEqual([$('till-move').hidden, ...words(), $('till-sure').disabled], [false, 'Yes, move me up, £4 a month', 'One moment.', true], 'nothing to say yes to yet');
      say({ today: '£3.13', at: 1766, card: '4242' });
      await settle();
      assert.deepEqual([...words(), $('till-sure').disabled, $('till-go').getAttribute('aria-disabled')], ['Yes, move me up: £3.13 today, then £4 a month', 'From your card ending 4242', false, 'true']);
      assert.deepEqual([$('till-title').textContent, $('till-title').classList.contains('sr-only')], ['From 10 to 20 reels a month', false], 'that it is in the place of what they have, which the ticket does not say');
      // 24 Dec 2026: the key said the month's price, and took today's
      assert.equal($('till-go').textContent, 'Pay £3.13 today');
      assert.match($('till-days').textContent, /^Today£3\.13£4, less what is left of your £1/, 'what is taken today, on its own leaf');
      await $('till-go').press();
      assert.deepEqual([$('till-says').textContent, document.activeElement.id, starts()], ['Tick the box first.', 'till-sure', []]);
      // a small hand: three presses on nothing take the tick back, and it rests until there have been none for a while
      await $('till-sure').press();
      assert.deepEqual([$('till-sure').checked, $('till-says').textContent, $('till-go').getAttribute('aria-disabled')], [true, '', 'false']);
      const nothing = () => document.tell('pointerup', { target: { closest: () => null } });
      await nothing(); await nothing();
      assert.equal($('till-sure').checked, true, 'two are nothing much');
      await nothing();
      await $('till-go').press();
      assert.deepEqual([$('till-sure').checked, starts()], [false, []]);
      await $('till-sure').press();
      assert.equal($('till-says').textContent, 'Wait 10 seconds, then tick the box.');
      assert.equal($('till-sure').checked, false);
      const { now } = Date;
      try {
        Date.now = () => now() + 10_000;
        await $('till-sure').press();
        await $('till-go').press();
      } finally { Date.now = now; }
      assert.deepEqual([starts(), went], [[['/account/plan/start', { plan: 'big', amount: 400, currency: 'gbp', sure: true, at: 1766 }]], ['/#paid=yes']]);
    });
    // no sum came: there is nothing to tick, and Pay asks for it again
    let came = null;
    await onPage(page('plans'), { address: '/plans', answer: (path) => {
      if (path === '/account/plans') return Response.json({ ...paying('on'), plans: [big] });
      return path.endsWith('/sum') ? (came ? Response.json(came) : Response.json({ error: TILL_SAYS.lost }, { status: 503 })) : Response.json({ paid: true });
    } }, async ({ $, document, asked }) => {
      startPlans(doorWith(JO));
      await settle();
      await choose(document, 'big').press();
      await settle();
      assert.deepEqual([$('till-sure').disabled, $('till-sure-card').textContent], [true, 'Today\'s sum did not come. Press Pay to ask for it again.']);
      $('till-sure-card').textContent = 'La suma de hoy no llegó.';   // as a browser that translates the page has it
      came = { today: '£3.13', at: 1766, card: null };
      await $('till-go').press();
      await settle();
      assert.deepEqual([$('till-sure').disabled, $('till-sure-says').textContent, $('till-sure-card').textContent], [false, 'Yes, move me up: £3.13 today, then £4 a month', 'From the card you pay with now']);
      assert.deepEqual(asked.filter(([path]) => path.endsWith('/start')), [], 'and nothing is paid by it');
    });
    // a first plan has no tick, as Stripe's own page comes between: nothing is asked, and Pay pays at once
    await onPage(page('plans'), { address: '/plans', answer: (path) => Response.json(path === '/account/plans' ? { signedIn: true, plans: [small, big], seller: SELLER } : { go: 'https://stripe.example/pay' }) }, async ({ $, document, asked }) => {
      startPlans(doorWith(JO));
      await settle();
      await choose(document, 'big').press();
      assert.deepEqual([$('till-move').hidden, $('till-go').getAttribute('aria-disabled'), asked.length], [true, 'false', 1]);
      await $('till-go').press();
      assert.deepEqual(asked.at(-1), ['/account/plan/start', { plan: 'big', amount: 400, currency: 'gbp' }]);
    });
  });

  it('says yes to a whole month where that is what today takes, and to the card they pay with where its numbers are not known', () => {
    assert.deepEqual(sureSays(big), ['Yes, move me up, £4 a month', 'From the card you pay with now']);
    assert.deepEqual(sureSays(big, { today: '£4', card: '4242' }), ['Yes, move me up, £4 a month', 'From your card ending 4242']);
  });

  it('rests for a hand that presses all over the page, and never for somebody who does not', () => {
    let now = 1e12;
    const hand = restless(() => now), press = (times, nothing = true) => { for (let i = 0; i < times; i++) { now += 500; hand.press(nothing); } };
    press(2);
    assert.equal(hand.says(), '');
    now += 10_000; press(2);
    assert.equal(hand.says(), '', 'two now and two a while ago are not four');
    press(9, false);
    assert.equal(hand.says(), '', 'keys pressed one after another are somebody getting on with it');
    press(1);
    assert.equal(hand.says(), 'Wait 10 seconds, then tick the box.');
    now += 9000; press(1, false);
    now += 9000;
    assert.equal(hand.says(), 'Wait 10 seconds, then tick the box.', 'ten seconds with no press at all');
    now += 1000;
    assert.equal(hand.says(), '');
    press(9);
    now += 1e6;
    assert.equal(hand.says(), 'Load this page again, then tick the box.', 'the second time');
  });

  it('has somebody new sign in first, and goes on with the plan they chose', async () => {
    let now = { signedIn: false, plans: [small, big], seller: SELLER };
    const session = {};
    await open(() => now, async ({ $, document, tell }) => {
      const door = doorWith({ signedIn: false });
      startPlans(door);
      await settle();
      await choose(document, 'small').press();
      assert.deepEqual([door.asked.at(-1), $('till-pay').hidden], [['signUp', 'Sign in first. Nothing is paid yet.'], true]);
      now = { ...now, signedIn: true };
      tell('pixelreel-account', { signedIn: true });
      await settle();
      assert.deepEqual([$('till-pay').hidden, $('till-title').textContent], [false, '10 new reels a month']);
    }, { session });
    assert.deepEqual(session, {}, 'and the choice is forgotten once made');
    // by a company's button the page is left and come back to, which is the same page read again
    for (const [age, goes] of [[60_000, true], [31 * 60_000, false]]) {
      await open(now, async ({ $, document }) => {
        startPlans(doorWith(JO));
        await settle();
        assert.equal(!$('till-pay').hidden, goes, `${age / 60_000} minutes on`);
        if (!goes) return;
        await $('till-back').press();
        assert.ok(document.activeElement === choose(document, 'small'), 'and Back lands on what they had pressed, on the page before they signed in');
      }, { session: { 'pixelreel-plan': JSON.stringify({ plan: 'small', at: Date.now() - age }) } });
    }
  });

  it('has somebody signed out on another device sign in at Pay, and brings them back to it', async () => {
    let now = { signedIn: true, plans: [small, big], seller: SELLER };
    const session = {}, asked = [];
    const answer = (path) => { asked.push(path); return path.endsWith('/start') ? Response.json({ error: TILL_SAYS.out }, { status: 401 }) : Response.json(now); };
    await open(null, async ({ $, document, tell }) => {
      const door = doorWith(null, { now: async () => ({ signedIn: now.signedIn }) });
      startPlans(door);
      await settle();
      await choose(document, 'small').press();
      now = { ...now, signedIn: false };
      await $('till-go').press();
      await settle();
      assert.deepEqual([door.asked.at(-1), $('till-pay').hidden], [['signUp', 'Sign in first. Nothing is paid yet.'], false]);
      now = { ...now, signedIn: true };
      tell('pixelreel-account', { signedIn: true });
      await settle();
      assert.deepEqual([$('till-pay').hidden, $('till-title').textContent, $('till-says').textContent, asked.filter((path) => path.endsWith('/start')).length], [false, '10 new reels a month', '', 1], 'on the step they were on, with Pay theirs to press');
    }, { session, answer });
    assert.deepEqual(session, {});
  });

  it('has an address nobody has checked proved first', async () => {
    const door = doorWith(JO);
    await open({ signedIn: true, unchecked: true, plans: [small], seller: SELLER }, async ({ $, document }) => {
      startPlans(door);
      await settle();
      await choose(document, 'small').press();
      assert.deepEqual([door.asked.at(-1), $('till-pay').hidden], [['prove'], true]);
    });
    assert.ok(SIGNED_SAYS.prove);
  });

  it('shows what may be bought and at what price where they are, and says why where nothing is', async () => {
    for (const [now, cards, said, theirs] of [
      [{ signedIn: false, plans: [{ ...small, price: '$2' }, { ...big, price: '$6' }], seller: SELLER }, [['small', '$2'], ['big', '$6']], '', false],
      [{ signedIn: true, plans: [], sold: ['United Kingdom', 'United States'], seller: SELLER }, [], 'Paid plans are only in the United Kingdom and the United States for now.', false],
      [{ ...paying('on'), plans: [big] }, [['big', '£4']], '', true],
      [{ ...paying('on', { name: 'Big' }), plans: [] }, [], 'That is the biggest plan there is.', true],
      [{ ...paying('on', { name: 'Big', left: 0 }), plans: [] }, [], 'That is the biggest plan there is. More come on 23 January.', true],
      [{ ...paying('ends'), plans: [big] }, [['big', '£4']], 'You have stopped. Nothing more will be taken. 9 reels left, until midday on 23 January.', true]
    ]) await open(now, async ({ $, document }) => {
      startPlans(doorWith(JO));
      await settle();
      assert.deepEqual([offered(document), $('plans-says').textContent, !$('plans-you').hidden], [cards, said, theirs]);
      assert.equal($('plans-mine').hidden, !theirs, 'and the way to their account has a seat of its own');
    });
  });

  it('keeps the plan they stopped in its own seat until what they paid for is over, and says until when', async () => {
    const seat = ($) => [$('plans-now').hidden, $('plans-now').dataset.seat, ...['plans-now-price', 'plans-now-each', 'plans-now-have'].map((id) => $(id).textContent)];
    for (const [now, says] of [
      [{ ...paying('on'), plans: [big] }, [false, 'adult', '£1', 'a month', 'You have this now.']],
      [{ ...paying('ends'), plans: [big] }, [false, 'adult', 'Stopped', '', 'Yours until 23 Jan.']],
      [{ ...paying('ends', { until: Date.now() - 1000 }), plans: [big] }, [true]],
      [{ ...paying('late'), plans: [] }, [true]]
    ]) await open(now, async ({ $ }) => {
      startPlans(doorWith(JO));
      await settle();
      assert.deepEqual(seat($).slice(0, says.length), says, `${now.pay.state}`);
      assert.equal($('plans-mine').hidden, false);
    });
  });

  it('has what somebody has now in the seat of whoever it is for, at what they pay, and the whole front of the sofa for a card that did not pay', async () => {
    for (const [now, seat, price, late] of [
      [{ signedIn: true, plans: [small, big] }, 'cat', 'Free every month', false],
      [{ ...paying('on', { reels: small.reels }), plans: [big] }, 'adult', '£1 a month', false],
      [{ ...paying('on', { name: 'Big', price: '£4', reels: big.reels }), plans: [] }, 'child', '£4 a month', false],
      [{ ...paying('late', { reels: small.reels }), plans: [] }, 'adult', null, true],
      [{ ...paying('ends', { name: 'Big', price: '£4', reels: big.reels }), plans: [] }, 'child', 'Stopped', false],
      [{ ...paying('over', { name: 'Big', price: '£4', reels: big.reels, until: Date.now() - 1000 }), plans: [] }, 'child', null, false],
      // a plan that is sold no longer: a seat nobody is in, and never the first, where the way to their account is
      [{ ...paying('on', { name: 'Old', price: '£3', reels: 77 }), plans: [big] }, 'adult', '£3 a month', false]
    ]) for (const read of ['in English', 'in Polish']) await open(now, async ({ $, document }) => {
      // the browser's own translator changes the words on every key before the plans have come
      if (read === 'in Polish') for (const key of document.querySelectorAll('[data-choose]')) key.textContent = key.textContent.replace('Get', 'Pobierz');
      startPlans(doorWith(JO));
      await settle();
      assert.deepEqual([$('plans-now').dataset.seat, $('plans-pick').dataset.mine, $('plans-pick').hasAttribute('data-late')], [seat, seat, late], read);
      assert.equal($('plans-pick').hasAttribute('data-alone'), !price, 'and so for the way to the account of somebody whose biggest is over');
      if (price) assert.equal(`${$('plans-now-price').textContent} ${$('plans-now-each').textContent}`.trim(), price);
    });
  });

  it('has a plan that is sold no longer over the way to their account and not under it, and "Stopped" as big as a price where the seats stand one over another', async () => {
    // the cheapest plan taken off the sofa: every plan on it costs more than theirs, so none is hidden to leave its seat
    await open({ ...paying('ends', { name: 'Old', price: '£1', reels: 7 }), plans: [small, big] }, async ({ $ }) => {
      startPlans(doorWith(JO));
      await settle();
      assert.deepEqual([$('plans-now').dataset.seat, $('plans-now').hidden, $('plans-mine').hidden], ['cat', false, false]);
    });
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n#plans-pick:has\(#plans-now\[data-seat="cat"\]:not\(\[hidden\]\)\) \.seat-mine > \.btn \{ grid-row: 4; \}/);
    assert.match(css, /@container plans \(width < 19\.5rem\) \{[^}]*\}[^@]*\.seat-price strong, \.seat\[data-lasts\] \.seat-price strong, :root\[data-font="opendyslexic"\] \.seat\[data-lasts\] \.seat-price strong \{ display: inline; font-size: 2\.2rem; \}/);
  });

  it('offers nobody whose card has failed another plan, but the way to put it right', async () => {
    await open({ ...paying('late'), plans: [big] }, async ({ $, document, asked, went }) => {
      startPlans(doorWith(JO));
      await settle();
      assert.deepEqual([offered(document), $('plans-you').hidden, $('plans-now').hidden], [[], false, true]);
      assert.deepEqual([$('plans-title').textContent, $('plans-says').textContent.split('.')[0]], [LATE_SAYS, 'We could not take this month\'s £1']);
      await $('plans-card').press();
      assert.deepEqual([asked.at(-1)[0], went], ['/account/plan/card', ['https://stripe.example/pay']], 'there and then: Get more now leads here');
    });
    await open({ ...paying('on'), plans: [big] }, async ({ $ }) => {
      startPlans(doorWith(JO));
      await settle();
      assert.deepEqual([$('plans-card').hidden, $('plans-now').hidden], [true, false]);
      assert.equal($('plans-now').dataset.styled, undefined, 'left on it, hidden would hide nothing');
    });
  });

  it('says one moment where a plan is pressed before what it costs has come, and why where it never does', async () => {
    const was = { ...ANSWER_MS };
    for (const comes of [true, false]) {
      let give; const plans = new Promise((done) => { give = done; });
      ANSWER_MS.page = comes ? 5000 : 300;   // long enough that a busy machine has looked before it is up
      try {
        await onPage(page('plans'), { address: '/plans', answer: (path, body, init) => Promise.race([plans, new Promise((done, failed) => { init.signal.addEventListener('abort', () => failed(init.signal.reason)); })]) }, async ({ $, document }) => {
          startPlans(doorWith(JO));
          const pressed = choose(document, 'big').press();
          await settle();
          assert.equal($('plans-says').textContent, 'One moment.');
          if (comes) give(Response.json({ signedIn: true, plans: [small, big], seller: SELLER }));
          await pressed;
          assert.deepEqual([$('plans-says').textContent, $('till-pay').hidden], comes ? ['', false] : ['Pixel Reel could not be reached. Check your internet, then try again.', true]);
        });
      } finally { Object.assign(ANSWER_MS, was); }
    }
  });

  it('gives the keys back, and says why, where the line dies as somebody pays, or as they stop', async () => {
    const was = { ...ANSWER_MS }, dies = (body, init) => new Promise((done, failed) => { init.signal.addEventListener('abort', () => failed(init.signal.reason)); });
    const later = () => new Promise((done) => { setTimeout(done, 60); });
    ANSWER_MS.money = 30;
    try {
      await onPage(page('plans'), { address: '/plans', answer: (path, body, init) => (path === '/account/plans' ? Response.json({ signedIn: true, plans: [big], seller: SELLER }) : dies(body, init)) }, async ({ $, document, went }) => {
        startPlans(doorWith(JO));
        await settle();
        await choose(document, 'big').press();
        $('till-go').press();
        await settle();
        assert.deepEqual([$('till-says').textContent, $('till-go').disabled], ['One moment.', true]);
        await later();
        assert.deepEqual([$('till-says').textContent, $('till-go').disabled, $('till-go').textContent, went], ['Pixel Reel could not be reached. Check your internet, then try again.', false, 'Pay £4 a month', []]);
      });
      await onPage(page('you'), { address: '/you', answer: (path, body, init) => (path === '/account/plan/stop' ? dies(body, init) : Response.json(paying('on'))) }, async ({ $ }) => {
        await startPlan().show();
        await settle();
        $('till-stop').press();
        await later();
        assert.deepEqual([$('till-says').textContent, $('till-stop').disabled, $('till-stop').hidden], ['Pixel Reel could not be reached. Check your internet, then try again.', false, false]);
      });
    } finally { Object.assign(ANSWER_MS, was); }
  });

  it('says what changed where the price did between the two presses, and takes nothing', async () => {
    let price = 400;
    await onPage(page('plans'), { address: '/plans', answer: (path) => {
      if (path === '/account/plans') return Response.json({ signedIn: true, plans: [{ ...big, amount: price, price: `£${price / 100}` }], seller: SELLER });
      price = 500;
      return Response.json({ error: TILL_SAYS.changed, changed: true }, { status: 409 });
    } }, async ({ $, document, went }) => {
      startPlans(doorWith(JO));
      await settle();
      await choose(document, 'big').press();
      await $('till-go').press();
      await settle();
      assert.deepEqual([$('till-title').textContent, $('till-go').textContent, $('till-says').textContent, $('till-go').disabled, went], ['20 new reels a month', 'Pay £5 a month', TILL_SAYS.changed, false, []]);
    });
  });

  it('sells what is sold in another country as soon as it is chosen, in its money, and says nothing any longer that is not so', async () => {
    const [none, home, away] = [{ signedIn: true, plans: [], sold: ['United Kingdom', 'United States'], seller: SELLER }, { signedIn: true, plans: [small, big], seller: SELLER }, { signedIn: true, plans: [{ ...small, currency: 'usd', price: '$2' }, { ...big, currency: 'usd', price: '$6' }], seller: SELLER }];
    let now = none;
    await open(() => now, async ({ $, document, tell }) => {
      const at = async (place) => { now = place; tell('place'); await settle(); return [offered(document), $('plans-says').textContent]; };
      startPlans(doorWith(JO));
      await settle();
      assert.deepEqual([offered(document), $('plans-says').textContent], [[], 'Paid plans are only in the United Kingdom and the United States for now.']);
      assert.deepEqual(await at(home), [[['small', '£1'], ['big', '£4']], ''], 'taken to be abroad, and put right');
      assert.deepEqual(await at(away), [[['small', '$2'], ['big', '$6']], '']);
      // and on the step before Pay
      await choose(document, 'big').press();
      await at(home);
      assert.deepEqual([$('till-pay').hidden, $('till-go').textContent], [false, 'Pay £4 a month']);
      assert.deepEqual(await at(none), [[], 'Paid plans are only in the United Kingdom and the United States for now.']);
      assert.deepEqual([$('till-pay').hidden, $('plans-pick').hidden], [true, false], 'nothing to pay for there');
      $('plans-says').children[0].textContent = 'Los planes de pago solo están en el Reino Unido por ahora.';   // as a browser that translates the page has it
      assert.equal((await at(home))[1], '');
    });
  });

  it('shows the country chosen last, though what is sold in the one before is heard of after it', async () => {
    const says = [];
    await onPage(page('plans'), { address: '/plans', answer: () => new Promise((said) => { says.push((now) => said(Response.json(now))); }) }, async ({ document, tell }) => {
      startPlans(doorWith(JO));
      says[0]({ signedIn: true, plans: [], sold: ['United Kingdom'], seller: SELLER });
      await settle();
      tell('place');
      tell('place');
      says[2]({ signedIn: true, plans: [small, big], seller: SELLER });
      await settle();
      says[1]({ signedIn: true, plans: [{ ...small, price: '$2' }], seller: SELLER });
      await settle();
      assert.deepEqual(offered(document), [['small', '£1'], ['big', '£4']]);
    });
  });

  it('thanks somebody whose plan was paid for though the answer never came, and says that plan is the one they have', async () => {
    for (const [lost, said, counts] of [[true, PAID_SAYS.yes, 1], [false, TILL_SAYS.have, 0]]) {
      let now = { ...paying('on'), plans: [big] }, presses = 0;
      const door = doorWith(JO), heard = [];
      await onPage(page('plans'), { address: '/plans', answer: (path) => {
        if (path === '/account/plans') return Response.json(now);
        if (path.endsWith('/sum')) return Response.json({ today: '£3.13', at: 1766, card: '4242' });
        now = { ...paying('on', { name: 'Big', price: '£4', amount: 400, currency: 'gbp', reels: 20 }), plans: [] };
        if (lost && !presses++) throw new TypeError('Failed to fetch');
        return Response.json({ error: TILL_SAYS.have, have: true }, { status: 409 });
      } }, async ({ $, document }) => {
        onCounted((name) => heard.push(name));
        startPlans(door);
        await settle();
        await choose(document, 'big').press();
        await $('till-sure').press();
        await $('till-go').press();
        if (lost) { assert.equal($('till-pay').hidden, false); await $('till-go').press(); }
        await settle();
        assert.deepEqual([$('till-pay').hidden, $('plans-says').textContent, door.asked.at(-1)], [true, said, ['now', { fresh: true }]], 'what they have now is asked for again');
        assert.equal(document.activeElement, $('plans-you'), 'and not on a plan that is there no longer');
        assert.equal(heard.filter((name) => name === 'purchase').length, counts);
      });
    }
  });

  it('says nothing was taken to somebody who came back without paying', async () => {
    await open({ signedIn: true, plans: [small, big], seller: SELLER }, async ({ $ }) => {
      startPlans(doorWith(JO));
      await settle();
      assert.equal($('plans-says').textContent, PAID_SAYS.no);
      const heard = [];
      onCounted((name, { step }) => heard.push([name, step]));
      assert.deepEqual(heard, [['shop', 'unpaid']]);
    }, { address: '/plans#paid=no' });
  });

  // back from a new card for a dearer plan on their account, with not a word of it, they could think they had paid (25 Dec 2026)
  it('has whoever put a new card in for a dearer plan back on that plan, told that nothing is taken yet', async () => {
    const session = { 'pixelreel-plan': JSON.stringify({ plan: 'big', at: Date.now() }) }, now = { signedIn: true, plans: [big], seller: SELLER, pay: { name: 'Small', price: '£1', reels: 3, state: 'on', until: Date.now() + 9 * 86_400_000, left: 1 } };
    await open(now, async ({ $ }) => {
      startPlans(doorWith(JO));
      await settle();
      assert.deepEqual([$('till-pay').hidden, $('till-says').textContent, $('till-change').hidden], [false, PAID_SAYS.fresh, true]);
    }, { address: '/plans#paid=fresh', session });
    assert.match(PAID_SAYS.fresh, /Nothing is taken yet\. Tick the box, then press Pay\./);
    // gone for longer than the plan is remembered, or from a page of before: there is no box to tick, nor Pay
    await open(now, async ({ $ }) => {
      startPlans(doorWith(JO));
      await settle();
      assert.deepEqual([$('till-pay').hidden, $('plans-says').textContent], [true, 'Your new card is in. Nothing is taken yet.']);
    }, { address: '/plans#paid=fresh' });
  });
});

describe('where an account is deleted', () => {
  it('is at the address the companies people sign in with are given, only with accounts', () => {
    assert.deepEqual([pagesAt(null)['/account/delete'], pagesAt(OFF)['/account/delete']], [undefined, 'delete']);
    // open to anybody with the address, and kept out of search as every page about an account is (24 Dec 2026)
    assert.ok(!sitemapXml('https://reels.example', OFF).includes('/account/delete<'));
    assert.match(sitePage('delete', 'https://reels.example', { listed: true, values: { here: 'on' }, door: OFF }), /<meta name="robots" content="noindex, nofollow">/);
    assert.doesNotMatch(page('delete', OFF), /\{\{|undefined/);   // the rest of it: leaving.test.js
    assert.match(page('privacy', OFF), /<a href="\/account\/delete">Delete it any time<\/a>/, 'and the privacy page leads to it');
  });
});

describe('whose account it is', () => {
  // on the credits page, whose people keep a word of the same name, the address was nearly written over every one of them (25 Dec 2026)
  it('is said in the menu under the little person, and nowhere else on any page', async () => {
    for (const name of ['credits', 'home', 'how', 'plans', 'yours']) await onPage(page(name), { address: name === 'home' ? '/' : `/${name}`, stored: { [ACCOUNT_SEEN]: 'in' }, answer: (path) => Response.json(path === '/account' ? JO : path === '/account/plans' ? { signedIn: true, plans: [small, big], seller: SELLER } : {}) }, async ({ document }) => {
      const words = () => document.querySelector('main').textContent, before = words();
      const front = startDoor();
      await front.now({ fresh: true }); await settle();
      const whose = document.querySelectorAll('.person-whose');
      assert.deepEqual(whose.map((el) => el.textContent), ['jo@example.org'], name);
      assert.ok(!words().includes('jo@example.org'), name);
      if (name === 'credits') assert.equal(words(), before);
    });
  });
});

describe('a page whose styles were lost on the way', () => {
  // 24 Dec 2026: with no signal for a second as it opened, the front page said "Paid. Thank you." and "signed in" to anybody at all
  const bare = (part) => part.nodes.map((node) => (typeof node === 'string' ? node : 'hidden' in node.attributes || node.tag === 'dialog' || node.tag === 'head' ? '' : ` ${bare(node)} `)).join('');   // as a browser shows it by itself
  const saidOn = (name) => bare(pageOf(page(name))).replace(/\s+/g, ' ').trim();

  it('says nothing of being signed in, or of having paid, which is not so of everybody', () => {
    for (const name of ['home', 'reel', 'watch', 'you', 'plans', 'yours', 'how', 'not-found']) {
      const said = saidOn(name);
      assert.match(said, /^Skip to the main part Page not working\? Load it again /, `${name}: and says first what to do`);
      assert.doesNotMatch(said, /signed in|Sign out|Paid\. Thank|Your receipt|You're in\.|You have \d|Card and receipts/, name);
    }
    assert.match(saidOn('home'), /Ask anything\. Watch the answer\. Pixel Reel turns/, 'only the front page of somebody new');
  });

  it('shows them, where they are so, by the styles', () => {
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n\[hidden\]:not\(\[data-styled\]\) \{ display: none !important; \}/);
    assert.match(css, /\n:where\(\[data-styled\]\) \{ display: block; \}\n:where\(span\[data-styled\]\) \{ display: inline; \}/, 'weighing nothing, so each keeps the look its own rule gives it');
  });
});

describe('the home page straight after paying', () => {
  const back = (answer, address, look) => onPage(page('home'), { address, answer }, async (at) => {
    const { documentElement: root } = globalThis.document;
    root.dataset.paying = address.split('=')[1];   // as boot.js has it
    await startThanks();
    await look({ ...at, paying: root.dataset.paying });
  });

  it('says first that it is paid, what they have and until when, and what is taken next', async () => {
    // four fresh readers, 23 Dec 2026: it said "Thank you. That is paid." small, under the box, and none of them could say what they
    // had bought, until when, or whether more would be taken
    await back(() => Response.json(paying('on', { left: 10, taken: '£1' })), '/#paid=yes', async ({ $, paying: mark }) => {
      // and 24 Dec 2026, on a phone: said in a sentence, none of eight could say when they pay again; on the two leaves, six could
      const days = [...$('just-paid-has').querySelectorAll('li')].map((day) => [...day.children].map((part) => part.textContent));
      assert.deepEqual(days, [['Today', '10 reels', '£1 paid'], ['23\u00a0January', '£1 again', 'unless you stop']]);
      assert.equal($('just-paid').hasAttribute('data-leaves'), true);
      assert.equal($('just-paid-next').textContent, 'It is £1 a month for 10 fresh reels. Your 10 last until 23\u00a0January.');
      assert.equal($('mynotes-says').textContent, '', 'and not again under the box');
      assert.equal(mark, 'yes');
      assert.equal(globalThis.location.hash, '', 'said once: opened again, the page asks what to make');
    });
    const home = page('home');
    assert.match(home, /<h1 id="hero-title">.*<span class="for-paid" hidden data-styled>Paid\. Thank you\.<\/span><\/h1>/);
    assert.match(home, /<div class="just-paid" id="just-paid" data-leaves hidden data-styled>[\s\S]*?<a href="\/you">your&nbsp;account<\/a>\. Your receipt comes by email\.<\/p>\s*<\/div>\s*<div class="ff" id="first-film"[\s\S]*?<aside class="mynotes"/, 'over the box');
    assert.match(readFileSync(new URL('../site/css/first.css', import.meta.url), 'utf8'), /:root\[data-account="in"\] #make > \.ff \{ display: none; \}/, 'with no film between them: who has just paid is signed in');
    assert.doesNotMatch(home, /just-paid[^>]*>[^<]*£/, 'and no price in the page itself');
    assert.doesNotMatch(page('home', OFF), /for-paid|just-paid/, 'nothing of it with nothing to buy');
  });

  it('brings what Send says into sight, where the bottom of a laptop\'s window hid it', async () => {
    // 24 Dec 2026: the words are under the key, so a press on Send looked as if it had done nothing
    const sends = '<button type="button" id="next-send" data-send="Why the sky is blue" data-says="#next-says">Send</button><p id="next-says" role="status"></p>';
    await onPage(page('home').replace('</main>', `${sends}</main>`), { answer: () => Response.json({}) }, async ({ $ }) => {
      const seen = [], says = $('next-says'), send = $('next-send');
      Object.assign(globalThis.location, { origin: 'https://reels.example' });
      Object.assign(globalThis.navigator, { clipboard: { writeText: async () => {} } });
      globalThis.matchMedia = () => ({ matches: true, addEventListener: () => {} });
      says.scrollIntoView = (how) => seen.push([says.textContent, how.block]);
      try {
        startSending();
        await send.tell('click');
      } finally {
        delete globalThis.matchMedia;
      }
      assert.deepEqual(seen, [['Link copied. Now paste it into an email or a message.', 'nearest']]);
    });
  });

  it('says what was taken of a plan changed part way, and nothing of the next month to somebody who has stopped', () => {
    const { pay } = paying('on', { reels: 20, left: 17, price: '£4', taken: '£3.10' });
    const day = '23\u00a0January';
    assert.deepEqual(thanksSays(pay), { days: [{ on: 'Today', big: '17 reels', small: '£3.10 paid' }, { on: day, big: '£4', small: 'unless you stop' }], has: `You paid £3.10. You have 17 new reels, to use any time until ${day}.`, next: `It is £4 a month for 20 fresh reels. Your 17 last until ${day}.` });
    assert.equal(thanksSays({ ...pay, left: 1 }).next, `It is £4 a month for 20 fresh reels. Your 1 lasts until ${day}.`);
    assert.match(thanksSays({ ...pay, own: true }).next, /\. Add your own name and logo in your account, before your first one\.$/);
    assert.deepEqual(thanksSays({ ...pay, taken: undefined, left: 1, state: 'ends' }), { days: [], has: `You have 1 new reel, to use any time until ${day}.`, next: '' });
    assert.deepEqual(thanksSays({ ...pay, until: null }), { days: [], has: 'You paid £3.10. You have 17 new reels.', next: '' });
  });

  it('thanks nobody who has not paid, and still thanks somebody it cannot ask about', async () => {
    await back(() => Response.json({ signedIn: true, plans: [small], seller: SELLER }), '/#paid=yes', async ({ $, paying: mark }) => {
      assert.deepEqual([mark, $('just-paid-has').textContent], [undefined, '']);
    });
    await back(() => Response.json({}), '/#paid=no', async ({ $, paying: mark }) => {
      assert.deepEqual([mark, $('mynotes-says').textContent], [undefined, PAID_SAYS.no]);
    });
    await back(() => new Response('', { status: 503 }), '/#paid=yes', async ({ $, paying: mark }) => {
      assert.deepEqual([mark, $('just-paid-has').textContent, $('just-paid-next').textContent, $('just-paid').hasAttribute('data-leaves')], ['yes', 'Your new reels are ready to use.', '', false]);
    });
  });

  it('is one screen with the days after it: the box and the reel beside it level, and one gold thing to press', () => {
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n {2}:root\[data-account="in"\] #make > :is\(\.mynotes, \.used-now, \.starters\) \{ grid-column: 1; grid-row: 2; \}\n {2}:root\[data-account="in"\] #make > \.starters \{ grid-column: 2; \}/, 'one row, so one top and one foot');
    assert.match(css, /\n:root\[data-account="in"\] #make \.mynotes-make\.is-empty:not\(:disabled\) \{ --bg: var\(--gold\);/);
    assert.match(css, /\n\.left-tag \{(?![^}]*(?:background|box-shadow))[^}]*\}/, 'how many are left is words, not a key');
    assert.doesNotMatch(css, /\.left-tag \{[^}]*nowrap/, 'and words that may break, or the number runs out under the frame of the box in the biggest letters');
    assert.deepEqual([...css.matchAll(/\n {2}:root\[data-account="in"\] #make \.mynotes-box \{ min-height: ([\d.]+)rem/g)].map(([, floor]) => Number(floor)), [6.5, 4.25], 'short enough by itself to grow to the pictures beside it, with a line more under it');
  });
});
