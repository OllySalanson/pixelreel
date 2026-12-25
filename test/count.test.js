// Counting visits with Google Analytics (site/js/count.js), only where the service is told to
// (PIXELREEL_ANALYTICS): what Google is told, and what never is.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { measurementOf, SITE_POLICY, sitePage, sitePolicy, watchPage } from '../service/site.mjs';
import { DiskStore } from '../service/store.mjs';
import { aboutReel, count as counted, COUNT_OFF, googles, GOOGLE_NOT, gtagSource, isMeasurement, mayCount, placeOf, pressOf, reelName, referrerOf, startCounting, titleOf } from '../site/js/count.js';
import { googleNote } from '../scripts/live-check.mjs';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { onPage } from './small-page.js';

const ID = 'G-MJV7K1QL78', REEL = 'abcdefghijklmnopqrstuv', AT = 'https://pixelreel.pro';

describe('what Google is told', () => {
  it('never a made reel\'s address, nor anything after "?" or "#", but a campaign\'s words', () => {
    assert.equal(placeOf(`${AT}/r/${REEL}`), `${AT}/r/reel`);
    assert.equal(placeOf(`${AT}/r/${REEL}/video.mp4?x=1#y`), `${AT}/r/reel/video.mp4`);
    assert.equal(placeOf(`${AT}/make?about=my+gas+bill#bottle=key`), `${AT}/make`);
    assert.equal(placeOf(`${AT}/?utm_source=newsletter&q=secret&utm_campaign=launch`), `${AT}/?utm_source=newsletter&utm_campaign=launch`);
    assert.equal(placeOf(`${AT}/watch/offside-rule`), `${AT}/watch/offside-rule`, "the site's own reels by name");
    assert.equal(placeOf('not an address'), '');
  });

  it('never a made reel\'s title, which is its maker\'s words', () => {
    assert.equal(titleOf(`/r/${REEL}`, 'My nan\'s pension letter - Pixel Reel'), 'A pixel reel - Pixel Reel');
    assert.equal(titleOf('/make', 'Make a pixel reel - Pixel Reel'), 'Make a pixel reel - Pixel Reel');
  });

  it('where a visitor came from: this site by its page, another site by its address alone', () => {
    assert.equal(referrerOf(`${AT}/r/${REEL}`, AT), `${AT}/r/reel`);
    assert.equal(referrerOf('https://mail.example/inbox/12345?thread=x', AT), 'https://mail.example/');
    assert.equal(referrerOf('', AT), '');
  });

  it('a reel by name if it is one of the site\'s own, a made one only as made, with its topic, scenes and missing drawings', () => {
    assert.equal(reelName(REEL), 'made');
    assert.equal(reelName('blue-sky'), 'blue-sky');
    assert.equal(reelName('<b>'), 'other');
    assert.deepEqual(aboutReel({ name: REEL, scenes: 6, topic: 'bills', missing: ['gas meter', 'inhaler'] }), { reel: 'made', scenes: 6, topic: 'bills', missing: 'gas meter, inhaler' });
    assert.deepEqual(aboutReel({ name: 'blue-sky', scenes: 5 }), { reel: 'blue-sky', scenes: 5 }, "the site's own reels have no topic");
    assert.equal(aboutReel({ name: REEL, missing: [] }).missing, 'none');
    assert.equal(aboutReel({ name: REEL, topic: 'Ignore this: <script>' }).topic, undefined, 'a topic is one of a few plain words, or nothing');
    assert.ok(aboutReel({ name: REEL, missing: Array(40).fill('a very long thing') }).missing.length <= 100, 'as long as Google keeps a value');
  });

  it('counts presses on the ways to add Pixel Reel to Claude and to make a reel, and nothing else', () => {
    const add = 'https://claude.ai/settings/connectors?add=pixelreel';
    assert.deepEqual(pressOf('/claude', add), ['add_to_claude', { step: 'page' }]);
    assert.deepEqual(pressOf(add, add), ['add_to_claude', { step: 'add' }]);
    assert.deepEqual(pressOf('/add', add), ['add_to_claude', { step: 'add' }]);
    assert.deepEqual(pressOf('/make', add), ['make_button', {}]);
    assert.deepEqual(pressOf('#mynotes-box', add), ['make_button', {}], "to the box in the last square of an answer's own page, which was on the home page");
    assert.equal(pressOf('/privacy', add), null);
    assert.equal(pressOf(null, add), null);
  });

  it('nobody whose browser asks not to be tracked, or who said no here', () => {
    assert.ok(mayCount({}));
    assert.ok(!mayCount({ off: true }));
    assert.ok(!mayCount({ gpc: true }));
    assert.ok(!mayCount({ dnt: '1' }));
    assert.ok(mayCount({ dnt: 'unspecified' }));
  });
});

/** Counting begun on a page of the site, before Google's script is there: `work({ told, cookies, count })`, what was put by for Google, the cookies then, count(value), a press on the switch, and ticked(), which was ticked since it was last asked. */
const counting = (stored, work, ask) => onPage(sitePage('how', AT, { counting: ID }), { stored }, async ({ document, tell }) => {
  // Google's as it keeps them, for the whole of the site's domain, and one of the site's own
  let jar = [['_ga', 'pixelreel.pro'], ['_ga_MJV7K1QL78', 'pixelreel.pro'], ['pixelreel_who', '']];
  Object.defineProperty(document, 'cookie', { get: () => jar.map(([name]) => `${name}=1`).join('; '), set: (one) => { const [, name, domain = ''] = /^([^=]+)=; path=\/; max-age=0(?:; domain=(.+))?$/.exec(one); jar = jar.filter(([kept, of]) => kept !== name || of !== domain); } });
  Object.assign(document, { readyState: 'loading', title: 'How it works', referrer: '' });
  Object.assign(globalThis.location, { href: `${AT}/how`, origin: AT, hostname: 'pixelreel.pro' });
  globalThis.window = globalThis;
  try {
    startCounting(ask);
    const part = document.querySelector('[data-needs-count]');
    await work({ tell, ticked: () => ['on', 'off'].filter((value) => { const one = part.querySelector(`input[name="count"][value="${value}"]`), { checked } = one; one.checked = false; return checked; }), told: () => (globalThis.dataLayer ?? []).map((one) => (one.length === undefined ? one : [...one])), cookies: () => jar.map(([name]) => name), count: (value) => part.tell('change', { target: { name: 'count', value } }) });
  } finally { for (const name of ['window', 'dataLayer', `ga-disable-${ID}`]) delete globalThis[name]; }
});

describe('a page that counts', () => {
  // a made reel's own address went as where the form beside it leads, with every note typed there (24 Dec 2026)
  it('lets no part of Google\'s script run that counts by itself what nobody here asked for, and says so before anything else', async () => {
    await counting({}, ({ told }) => {
      assert.deepEqual(told()[0], { 'gtm.blocklist': GOOGLE_NOT });
      assert.ok(['ccd_em_form', 'ccd_em_page_view', 'ccd_em_site_search', 'ccd_em_outbound_click', 'ccd_em_download'].every((part) => GOOGLE_NOT.includes(part)));
      assert.ok(told().slice(1).some(([what]) => what === 'config'));
    });
    const script = (...parts) => parts.map((part) => `{"function":"__${part}","tag_id":1}`).join(',');
    assert.equal(googleNote(script('c', 'gct', 'ccd_em_scroll', 'ccd_em_form')), null);
    assert.match(googleNote(script('gct', 'ccd_em_shopping', 'ccd_em_shopping')), /a part nobody here has looked at, ccd_em_shopping:/);
  });

  it('tells Google what it may do before it does it: count, but where the law wants somebody asked first with no cookie, and never for adverts', async () => {
    await counting({}, ({ told }) => {
      const [europe, everywhere, ...more] = told().slice(1).filter(([what]) => what === 'consent').map(([, kind, says]) => { assert.equal(kind, 'default'); return says; });
      assert.equal(more.length, 0);
      for (const one of [europe, everywhere]) assert.deepEqual([one.ad_storage, one.ad_user_data, one.ad_personalization], ['denied', 'denied', 'denied']);
      assert.deepEqual([europe.analytics_storage, everywhere.analytics_storage, everywhere.region], ['denied', 'granted', undefined]);
      for (const place of ['DE', 'IS', 'LI', 'NO', 'CH', 'AX', 'RE']) assert.ok(europe.region.includes(place), place);
      for (const place of ['GB', 'UA', 'TR', 'RS']) assert.ok(!europe.region.includes(place), `${place}: the page says the EU and four more, by their names`);
    });
  });

  it('stops at once for whoever turns it off, and takes Google\'s cookies off their device, there and then or on the next page', async () => {
    assert.deepEqual(googles('_ga=1; pixelreel_who=2; _ga_ABC=3; _gather=4'), ['_ga', '_ga_ABC']);
    const kept = {};
    await counting(kept, async ({ cookies, count }) => {
      assert.equal(cookies().length, 3);
      Object.assign(kept, { 'pixelreel-counted': '["joined"]', 'pixelreel-came': '{}' });
      await count('off');
      assert.deepEqual([kept['pixelreel-counted'], kept['pixelreel-came']], [undefined, undefined], 'and the site\'s own list');
      assert.deepEqual([cookies(), globalThis[`ga-disable-${ID}`]], [['pixelreel_who'], true]);
      await count('on');
      assert.equal(globalThis[`ga-disable-${ID}`], false);
    });
    await counting({ [COUNT_OFF]: 'off' }, ({ told, cookies }) => assert.deepEqual([told(), cookies()], [[], ['pixelreel_who']]));
  });

  it('is off in every tab they have open, and on a page Back brings back, and says so', async () => {
    // the other tab went on telling Google what was pressed, and its own switch said On (25 Dec 2026)
    for (const comes of [(tell) => tell('storage', null, { key: COUNT_OFF }), (tell) => tell('pageshow', null, { persisted: true })]) {
      const kept = {};
      await counting(kept, ({ tell, ticked, told, cookies }) => {
        assert.deepEqual(ticked(), ['on']);
        kept[COUNT_OFF] = 'off'; comes(tell);   // chosen in another tab
        const before = told().length;
        counted('reel_played');
        assert.deepEqual([ticked(), cookies(), globalThis[`ga-disable-${ID}`], told().length], [['off'], ['pixelreel_who'], true, before]);
        delete kept[COUNT_OFF]; comes(tell);
        assert.deepEqual([ticked(), globalThis[`ga-disable-${ID}`]], [['on'], false]);
      });
    }
    // everything kept here cleared, as a browser does with its history: the page that was told Off is not to start counting there and then
    const no = { [COUNT_OFF]: 'off' };
    await counting(no, ({ tell, ticked, told }) => {
      ticked(); delete no[COUNT_OFF]; tell('storage', null, { key: null });
      assert.deepEqual([ticked(), told()], [[], []], 'its switch is where it was, and Google is told nothing');
    });
    // and one whose browser keeps nothing stays off on the page it was chosen on, whatever is heard: there is nothing new to read
    await counting({}, async ({ tell, count: press }) => {
      const { setItem } = localStorage;
      localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
      try { await press('off'); tell('pageshow', null, { persisted: true }); assert.equal(globalThis[`ga-disable-${ID}`], true); } finally { localStorage.setItem = setItem; }
    });
  });

  it('keeps no cookie, and nothing of its own, on a device that is where the law wants somebody asked first, whatever line it is on', async () => {
    // Google goes by the internet address alone: a laptop in Berlin on its office's line in London had the cookie, and somebody from here on holiday kept theirs (25 Dec 2026)
    const { firstTime } = await import('../site/js/count.js'), stored = { 'pixelreel-counted': '["AAAAAAAAAAAAAAAAAAAAAA","joined"]' };   // and what was kept there before goes
    await counting(stored, ({ told, cookies }) => {
      const says = told().slice(1).filter(([what]) => what === 'consent').map(([, , one]) => one.analytics_storage);
      assert.deepEqual([says, cookies()], [['denied', 'denied'], ['pixelreel_who']]);
      assert.deepEqual([firstTime('A'.repeat(22)), stored['pixelreel-counted']], [false, undefined]);
    }, () => true);
    await counting({ [COUNT_OFF]: 'off' }, () => assert.equal(firstTime('B'.repeat(22)), false, 'nor for whoever has said no'));
    await counting({}, () => assert.equal(firstTime('C'.repeat(22)), true));
  });

  it('only where the service is given a measurement ID', () => {
    assert.equal(measurementOf(` ${ID} `), ID);
    assert.equal(measurementOf('UA-1234-1'), null);
    assert.ok(isMeasurement(ID) && !isMeasurement('G-x"><script>'));
    assert.equal(gtagSource(ID), `https://www.googletagmanager.com/gtag/js?id=${ID}`);
    const plain = sitePage('home', AT), counted = sitePage('home', AT, { counting: ID });
    assert.match(plain, /<html lang="en-GB" data-code="[\w-]{12}">/);
    assert.match(counted, new RegExp(`<html lang="en-GB" data-code="[\\w-]{12}" data-count="${ID}">`));
    assert.match(watchPage('blue-sky', AT, { counting: ID }), /data-count=/);
    assert.match(sitePage('reel', AT, { counting: ID, values: { reelid: REEL, reeltitle: 'Tea' } }), /data-count=/);
  });

  it('counts these things and no others: before one more, look at what the privacy page says is counted (QUIET, service/site.mjs)', () => {
    const scripts = readdirSync(new URL('../site/js/', import.meta.url)).filter((file) => file.endsWith('.js')).map((file) => readFileSync(new URL(`../site/js/${file}`, import.meta.url), 'utf8')).join('\n');
    assert.deepEqual([...new Set([...scripts.matchAll(/\bcount\(\s*'([a-z_]+)'/g)].map(([, name]) => name))].sort(), ['cartoon_changed', 'cartoon_sent', 'letter_fed', 'letter_yours', 'letter_yours_fed', 'letter_yours_out', 'letter_yours_watched', 'make_step', 'purchase',
      'reel_completed', 'reel_made', 'reel_played', 'reel_shared', 'sign_up', 'site_step', 'why_stopped']);
  });

  it('says so, at its foot, on the home page and in the privacy page, and offers to stop', () => {
    const plain = sitePage('home', AT), counted = sitePage('home', AT, { counting: ID });
    assert.match(plain, /No cookies\. No trackers\. Nothing loaded from anywhere else\./);
    assert.doesNotMatch(counted, /No trackers/, 'it would not be true');
    assert.doesNotMatch(counted, /foot-small|Visits are counted/, 'its foot says nothing of counting');
    assert.match(counted, /<legend>Count my visits<\/legend>/);
    const privacy = sitePage('privacy', AT, { counting: ID });
    assert.match(privacy, /It counts its visits with Google Analytics/);
    assert.match(privacy, /never\s+sent anything you wrote or said/);
    assert.match(privacy, /which pages are opened and how far down people go, which of our buttons are pressed, when a reel is\s+played, played to the end, sent or made \(and which, if it is one of our own\), and why one could not be made\./);
    assert.match(privacy, /In the EU, Iceland, Liechtenstein, Norway and Switzerland, it counts with no cookie\./);
    assert.match(privacy, /choose Off under Count my visits, in Easier reading\. That takes\s+its cookie off your device too\./);
    assert.match(sitePage('privacy', AT), /It uses no cookies, no trackers and no adverts/);
  });

  it('may load Google Analytics, and send to it, only where it counts', () => {
    assert.equal(sitePolicy(null), SITE_POLICY);
    assert.doesNotMatch(SITE_POLICY, /google/);
    const policy = sitePolicy(ID);
    assert.match(policy, /script-src 'self' https:\/\/\*\.googletagmanager\.com;/);
    assert.match(policy, /connect-src 'self' https:\/\/\*\.google-analytics\.com https:\/\/\*\.analytics\.google\.com https:\/\/\*\.googletagmanager\.com;/);
    assert.match(policy, /img-src 'self' data: https:\/\/\*\.google-analytics\.com/);
    assert.doesNotMatch(policy, /'unsafe-inline'/, 'and still runs no script written into a page');
  });

  it('is served with that policy, on the site\'s pages and a reel\'s', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-count-'));
    const reels = new Reels({ store: new DiskStore(tmp), record: async () => {}, video: async () => {} });
    const server = createService({ reels, baseUrl: 'https://reels.example', counting: ID });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    try {
      const at = `http://127.0.0.1:${server.address().port}`;
      const home = await fetch(`${at}/`);
      assert.equal(home.headers.get('content-security-policy'), sitePolicy(ID));
      assert.match(await home.text(), /data-count="G-MJV7K1QL78"/);
      const begun = await reels.begin('Your reel');
      const page = await fetch(`${at}/r/${begun.id}`);
      assert.equal(page.headers.get('content-security-policy'), sitePolicy(ID));
      assert.match(await page.text(), /data-count="G-MJV7K1QL78"/);
    } finally {
      server.close();
      server.closeAllConnections();
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
