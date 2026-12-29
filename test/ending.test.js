// The ending of a member's own (service/ending.mjs, site/js/ending.js): their name, web address and logo at the end of their
// reels in place of Pixel Reel's, and their reels read before the others waiting, where the plan they pay for gives it. Above
// all, that none of it is ever in a reel somebody else is given. Every name here is made up.
import assert from 'node:assert/strict';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, beforeEach, describe, it } from 'node:test';
import { emailOf } from '../service/accounts.mjs';
import { MemoryDb } from '../service/db.mjs';
import { Door, doorSettings } from '../service/door.mjs';
import { cannotOf, endFor, Endings, logoOf } from '../service/ending.mjs';
import { createFitLook, FIT } from '../service/fit.mjs';
import { RateLimit } from '../service/limits.mjs';
import { BusyError, Reels } from '../service/reels.mjs';
import { createRobotCheck, TURNSTILE_TEST } from '../service/robot.mjs';
import { createService } from '../service/server.mjs';
import { privacyDoor, sitePage, tillWords } from '../service/site.mjs';
import { DiskStore } from '../service/store.mjs';
import { payOf, plansOf, Till, tillSettings } from '../service/till.mjs';
import { ENDING_SAYS, lightOf, nameOf, webOf } from '../site/js/ending.js';
import { OWN_FACTS, payingSays, TILL_SAYS } from '../site/js/till.js';

const BASE = 'https://reels.example';
const DOOR = {
  PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: TURNSTILE_TEST.passes, PIXELREEL_TURNSTILE_SECRET: TURNSTILE_TEST.secretPasses, PIXELREEL_DOOR_SECRET: 'a door secret of more than thirty-two letters', PIXELREEL_DOOR_DB: 'memory',
  PIXELREEL_REELS_WITHOUT_ACCOUNT: '5/day', PIXELREEL_REELS_PLAN_FREE: '5/month', PIXELREEL_STOP: '10'
};
const TILL = { PIXELREEL_TILL: '1', PIXELREEL_STRIPE_KEY: 'sk_test_pretend', PIXELREEL_STRIPE_HOOK: 'whsec_pretend', PIXELREEL_PLANS: 'small: Small, 10, £1, $2; big: Big, 20, £2, $3, own', PIXELREEL_SELLER: 'A Seller', PIXELREEL_SELLER_EMAIL: 'help@example.org' };
const settingsOf = (more = {}) => tillSettings({ ...DOOR, ...TILL, ...more }, doorSettings(DOOR));

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-ending-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

/** A picture `width` by `height`, all `colour` but for `clear` of it down its left, as a PNG in base64. */
function png(width, height, colour, clear = 0) {
  const canvas = createCanvas(width, height), g = canvas.getContext('2d');
  g.fillStyle = colour;
  g.fillRect(width * clear, 0, width, height);
  return canvas.toBuffer('image/png').toString('base64');
}
const LOGO = png(120, 60, '#b3261e');

describe('what an ending may be', () => {
  it('a name is one line of letters the pixel font has, and no longer than it can show', () => {
    assert.equal(nameOf('  Siôn &\n Łukasz’s   Gärten '), 'Siôn & Łukasz’s Gärten');
    assert.deepEqual([nameOf(''), nameOf(null), nameOf('   ')], [null, null, null]);
    assert.throws(() => nameOf('x'.repeat(41)), { message: ENDING_SAYS.longName });
    for (const odd of ['Pixel \u202Eleer', 'Магазин', '\u{1F600}', 'a\u0000b']) assert.throws(() => nameOf(odd), { message: ENDING_SAYS.oddName }, JSON.stringify(odd));
  });

  it('a web address is shown bare, and only one that looks like one', () => {
    assert.equal(webOf(' https://Shop.example/ '), 'Shop.example');
    assert.equal(webOf('shop.example.org/our-bikes'), 'shop.example.org/our-bikes');
    // as Instagram's, TikTok's, Etsy's and Facebook's own Share give them: refused, all of them, until 24 Dec 2026
    for (const [shared, shown] of [
      ['https://www.instagram.com/yourshop?igsh=MWx3ZmR5&utm_source=qr', 'www.instagram.com/yourshop'],
      ['https://www.ebay.co.uk/str/yourshop?mkcid=16&mkevt=1&mkrid=711-127632-2357-0&ssspo=abc&sssrc=3418065&ssuid=abc&widget_ver=artemis&media=COPY', 'www.ebay.co.uk/str/yourshop'],
      ['https://www.ebay.co.uk/sch/i.html?_nkw=teapot', 'www.ebay.co.uk/sch/i.html?_nkw=teapot'],
      ['https://maps.app.goo.gl/AbCdEf123?g_st=ic', 'maps.app.goo.gl/AbCdEf123'],
      ['https://linktr.ee/yourshop?ltsid=0a1b', 'linktr.ee/yourshop'],
      ['https://www.depop.com/yourshop/?moduleOrigin=meet_the_seller', 'www.depop.com/yourshop'],
      ['https://www.facebook.com/profile.php?id=100064&eav=AfZ1&paipv=0', 'www.facebook.com/profile.php?id=100064'],
      ['https://www.gofundme.com/f/help-our-hall?attribution_id=sl:0a1b2c3d-4e5f&lang=en_GB&ts=1766580000&utm_campaign=man_sharesheet_dash&utm_medium=customer&utm_source=copy_link', 'www.gofundme.com/f/help-our-hall'],
      ['https://www.eventbrite.co.uk/e/craft-fair-tickets-1234567890?aff=oddtdtcreator', 'www.eventbrite.co.uk/e/craft-fair-tickets-1234567890'],
      ['https://www.eventbrite.com/e/fair-tickets-1234567890?discount=EARLY&aff=oddtdtcreator', 'www.eventbrite.com/e/fair-tickets-1234567890?discount=EARLY'],
      ['yourshop.example/?aff=jo', 'yourshop.example/?aff=jo'],
      ['yourshop.co.uk.', 'yourshop.co.uk'],
      ['https://www.instagram.com/yourshop/?hl=en', 'www.instagram.com/yourshop'],
      ['https://www.tiktok.com/@yourshop?_t=ZN-8&_r=1', 'www.tiktok.com/@yourshop'],
      ['https://youtube.com/@yourshop?si=Ab_C-d', 'youtube.com/@yourshop'],
      ['https://www.etsy.com/uk/shop/YourShop?ref=shop-header-name&listing_id=1', 'www.etsy.com/uk/shop/YourShop'],
      ['https://www.facebook.com/profile.php?id=100012345678901&mibextid=ZbWKwL', 'www.facebook.com/profile.php?id=100012345678901'],
      ['yourshop.example/?utm_source=ig&utm_medium=social', 'yourshop.example'],
      ['yourshop.example/bikes#new', 'yourshop.example/bikes'],
      ['yourshop.example/?p=12&fbclid=Iw', 'yourshop.example/?p=12']
    ]) assert.deepEqual([webOf(shared), webOf(shown)], [shown, shown], 'and read once more, as it is kept, it is the same');
    assert.equal(webOf(''), null);
    for (const odd of ['shop', 'javascript:alert(1)', 'a b.example', 'shop.example/<b>', 'shop.example/?a=<b>', 'shop.example/#/a', '?igsh=1', '-a.example']) assert.throws(() => webOf(odd), { message: ENDING_SAYS.web }, odd);
    assert.throws(() => webOf(`${'a'.repeat(60)}.example`), { message: ENDING_SAYS.longWeb }, 'and one that is only too long is told so');
  });

  it('a logo is a small PNG, drawn afresh, so nothing hidden in it is kept, and known if it was made for the dark', async () => {
    const sent = Buffer.from(LOGO, 'base64'), hidden = Buffer.concat([sent, Buffer.from('a note hidden after it')]);
    const kept = await logoOf(hidden.toString('base64')), bytes = Buffer.from(kept.logo, 'base64'), drawn = await loadImage(bytes);
    assert.deepEqual([drawn.width, drawn.height, kept.light], [120, 60, false]);
    assert.ok(!bytes.includes('hidden'));
    assert.equal((await logoOf(png(100, 50, '#ffffff', 0.5))).light, true, 'white, with nothing behind it');
    assert.equal((await logoOf(png(100, 50, '#ffffff'))).light, false, 'white all over is a picture on paper');
    assert.equal(lightOf(new Uint8ClampedArray(16)), null);
    const bomb = Buffer.from(sent);
    bomb.writeUInt32BE(60_000, 16);   // says it is 60,000 across
    for (const bad of [bomb.toString('base64'), png(641, 10, '#000'), png(10, 321, '#000'), png(10, 10, '#000', 1), 'not a picture', '', 7, null, Buffer.from('<svg/>').toString('base64'), sent.subarray(0, 40).toString('base64')]) await assert.rejects(logoOf(bad), { message: ENDING_SAYS.logo });
  });

  it('has its logo looked at once, as it is added, and none is kept that is not fit to show or that nobody could look at', async () => {
    let fit = async () => true;
    const looks = [], said = [], endings = new Endings({ db: new MemoryDb(), fit: (one, whose) => { looks.push([Object.keys(one).join(), whose]); return fit(); }, log: (line) => said.push(line) });
    const { logo } = await endings.set('a', { name: 'Mill Lane', logo: LOGO });
    await endings.set('a', { name: 'Mill Lane Bikes' });
    assert.deepEqual(looks, [['logo,light', 'a']], 'not again for a new name');
    for (const [look, says] of [[async () => false, ENDING_SAYS.unfit], [async () => { throw new Error('no answer'); }, ENDING_SAYS.unseen]]) {
      fit = look;
      await assert.rejects(endings.set('a', { name: 'New', logo: png(20, 20, '#00f') }), { message: says });
      assert.deepEqual(await endings.of('a'), { name: 'Mill Lane Bikes', web: null, logo, light: false }, 'nothing changed');
    }
    await assert.rejects(new Endings({ db: new MemoryDb() }).set('a', { logo: LOGO }), { message: ENDING_SAYS.unseen }, 'with nothing to look, none is taken');
    assert.deepEqual(said, ['logo: not taken, as it could not be looked at: no answer']);
  });

  it('is shown to Claude as it would be seen, and only a plain yes or no is taken', async () => {
    const asked = [], spent = [], said = [];
    let reply = '{"fit": true}';
    const client = { messages: { create: async (request) => { asked.push(request); return { model: 'claude-haiku-5-5', content: [{ type: 'text', text: reply }], usage: { input_tokens: 1000, output_tokens: 10 } }; } } };
    const look = createFitLook({ client, perDay: 4, spend: (cents) => spent.push(cents), log: (line) => said.push(line) });
    const white = png(40, 20, '#fff');
    assert.equal(await look({ logo: white, light: true }, 'a'), true);
    const shown = await loadImage(Buffer.from(asked[0].messages[0].content[0].source.data, 'base64'));
    assert.deepEqual([shown.width, shown.height], [40, 20]);
    assert.equal(asked[0].system, FIT);
    reply = 'It swears.\n{"fit": false}';
    assert.equal(await look({ logo: LOGO }, 'a'), false);
    for (const odd of ['{"fit": "yes"}', 'Yes.']) {
      reply = odd;
      await assert.rejects(look({ logo: LOGO }, 'a'));
    }
    reply = '{"fit": true}';
    await assert.rejects(look({ logo: LOGO }, 'a'), { message: ENDING_SAYS.today });
    // and that is what they are told, not to try again in a minute, till midnight (24 Dec 2026)
    await assert.rejects(new Endings({ db: new MemoryDb(), fit: look }).set('a', { name: 'Mill Lane', logo: LOGO }), { message: ENDING_SAYS.today });
    assert.equal(await look({ logo: LOGO }, 'b'), true, 'and one account uses up nobody else\'s');
    assert.equal(spent.length, 5);
    assert.equal(said[1], 'logo: looked at, not fit to show, so not taken; 1000 tokens in, 10 out (claude-haiku-5-5)');
  });

  it('is what a reel\'s page says of a logo that was asked for', () => {
    assert.deepEqual([[null, null], ['logo', null], ['logo', { first: true, end: null }], ['logo', { end: { name: 'x' } }], ['logo', { end: { logo: Buffer.alloc(1) } }], [null, { end: {} }]].map(([cannot, own]) => cannotOf(cannot, own)),
      [null, 'logo', 'logo', 'addlogo', null, null]);
  });

  it('is kept by itself, changed a part at a time, and forgotten whole', async () => {
    const endings = new Endings({ db: new MemoryDb(), fit: async () => true });
    assert.deepEqual(await endings.of('a'), { name: null, web: null, logo: null, light: false });
    const { logo } = await endings.set('a', { name: 'Mill Lane Bikes', web: '', logo: LOGO });
    assert.ok(logo);
    assert.deepEqual(await endings.set('a', { name: 'Mill Lane', web: 'mill.example' }), { name: 'Mill Lane', web: 'mill.example', logo, light: false }, 'its logo left as it was');
    await assert.rejects(endings.set('a', { name: 'New', web: 'no', logo: null }), { message: ENDING_SAYS.web });
    assert.equal((await endings.of('a')).name, 'Mill Lane', 'nothing half changed');
    assert.equal((await endings.set('a', { name: 'Mill Lane', logo: null })).logo, null);
    await endings.forget('a');
    assert.equal((await endings.of('a')).name, null);
  });

  it('has our name nowhere on it, unless the setting says so', () => {
    const none = { name: null, web: null, logo: null, light: false }, some = { ...none, name: 'Mill Lane', logo: LOGO };
    assert.deepEqual(endFor(none), {}, 'nothing given: their video just ends');
    assert.equal(endFor(none, { alone: false }), null, 'or ends as every other does');
    assert.deepEqual(endFor(some), { name: 'Mill Lane', logo: Buffer.from(LOGO, 'base64') });
    assert.equal(endFor(some, { alone: false }).ours, true);
  });
});

describe('the plan that gives it', () => {
  it('is one with "own" at its end, on sale or off', () => {
    assert.deepEqual(plansOf('a: A, 1, £1; b: B, 2, £2, own; c: C, 3, £3, own, off; d: D, 4, £4, off, own; e: E, 5, £5, off').map(({ id, own = false, sale }) => [id, own, sale]), [['a', false, true], ['b', true, true], ['c', true, false], ['d', true, false], ['e', false, false]]);
    assert.deepEqual([settingsOf().alone, settingsOf({ PIXELREEL_OWN_END_ALONE: '0' }).alone], [true, false]);
  });

  it('keeps it for whoever was sold it, though the plan loses it later, and says so before it is paid', () => {
    const sub = { id: 's', status: 'active', customer: 'c', currency: 'gbp', metadata: { plan: 'big', name: 'Big', reels: '20', own: '1' }, latest_invoice: { status: 'paid' }, items: { data: [{ price: { unit_amount: 200 }, current_period_start: 1, current_period_end: 4e9 }] } };
    const accounts = { paid: () => true }, till = (plans) => new Till({ settings: settingsOf(plans ? { PIXELREEL_PLANS: plans } : {}), db: null, accounts, baseUrl: BASE, stripe: async () => {} });
    assert.equal(payOf(sub).own, true);
    assert.equal('own' in payOf({ ...sub, metadata: { ...sub.metadata, own: '' } }), false);
    assert.equal(till('big: Big, 20, £2, $3').ownOf({ pay: payOf(sub) }), true);
    assert.equal(till().ownOf({ pay: { plan: 'big' } }), true, 'and one sold before it was given');
    assert.equal(till().ownOf({ pay: { plan: 'small' } }), false);
    assert.deepEqual([till().page.own, till('big: Big, 20, £2, $3').page.own], [true, undefined]);
    assert.deepEqual(payingSays({ reels: 20, price: '£2', own: true }).more.slice(1), OWN_FACTS);
    assert.ok(!payingSays({ reels: 20, price: '£2' }).more.some((line) => OWN_FACTS.includes(line)));
  });

  it('is on no page unless a plan has it', () => {
    const on = { sitekey: 'k', ways: [], signUp: true, free: null, till: { seller: { name: 'A Seller', email: 'help@example.org' }, from: ['£1'], plans: [{ id: 'small', name: 'Small', reels: 3, price: '£1', own: false }] } }, own = { ...on, till: { ...on.till, own: true } };
    const page = (name, door) => sitePage(name, BASE, { values: { here: 'on' }, door });
    for (const door of [null, on, own]) assert.doesNotMatch(page('home', door), /own-end|Your name and logo|\{\{/);
    assert.doesNotMatch(page('you', on), /own-end|Your name and logo|\{\{/);
    assert.match(page('you', own), /id="own-end-key"/);   // on their account's own page
    assert.doesNotMatch(page('you', own), /\{\{/);
    assert.doesNotMatch(privacyDoor(on).nobody + tillWords(on.till).payterms, /own ending|own name/);
    assert.match(privacyDoor(own).nobody, /its name, web address and logo, until you take them off or\s+delete your account/);
    assert.match(tillWords(own.till).payterms.replaceAll('**', ''), /If your reels end with your own name, only give a name and a logo that are yours to use/);
  });
});

const tea = { format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'Kettle', caption: 'Boil it.', say: 'Boil the kettle.', picture: { type: 'big', text: 'BOIL' } }] };
/** Records a folder's reel with nothing: its manifest, and a clip for each line. */
const fakeRecord = async (dir) => {
  const { scenes } = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
  mkdirSync(join(dir, 'audio'), { recursive: true });
  const clips = scenes.map((scene, i) => ({ text: scene.say, file: `${String(i).padStart(16, '0')}.mp3`, seconds: 3 }));
  for (const clip of clips) writeFileSync(join(dir, 'audio', clip.file), 'a voice');
  writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ voice: 'bm_george', clips }));
};
let stores = 0;
const freshStore = () => new DiskStore(join(tmp, `store${++stores}`));

describe('first in the queue', () => {
  it('goes before the others waiting to be read, in the order they came, and stops nothing in hand', async () => {
    const read = [];
    let go;
    const held = new Promise((ok) => { go = ok; });
    const reels = new Reels({ store: freshStore(), record: async (dir) => { read.push(JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8')).title); await held; await fakeRecord(dir); }, video: async () => {}, atOnce: { here: 1 } });
    const make = async (title, own = null) => { const { id } = await reels.begin(title, { own }); await reels.write(id, { ...tea, title }); return id; };
    for (const [title, own] of [['one', null], ['two', null], ['three', null], ['a member', { first: true }], ['four', null], ['another', { first: true }]]) await make(title, own);
    go();
    await reels.idle();
    assert.deepEqual(read, ['one', 'a member', 'another', 'two', 'three', 'four']);
  });

  it('is let in though the others waiting are as many as may, and goes first still after a restart', async () => {
    const store = freshStore(), never = new Reels({ store, record: () => new Promise(() => {}), video: async () => {}, maxQueue: 2, atOnce: { here: 1 } });
    const make = async (title, own = null) => { const { id } = await never.begin(title, { own }); await never.write(id, { ...tea, title }); return id; };
    await make('in hand'); await make('waiting'); await make('waiting too');
    await assert.rejects(never.begin('one more'), BusyError);
    const ids = [await make('a member', { first: true }), await make('another', { first: true })];
    await assert.rejects(never.begin('a third', { own: { first: true } }), BusyError, 'as many of them may wait as of the others');
    assert.deepEqual(await Promise.all(ids.map(async (id) => (await never.status(id)).first)), [true, true]);
    assert.equal(never.voiceJob(await never.status(ids[0])).first, true, 'as its status says, which is what a restart reads');
  });
});

describe('a video, and a reel somebody else is having made', () => {
  const video = (made, held) => async (dir) => { made.push(JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8')).title); await held; };

  it('has a member\'s video made before the others asked for, each in the order they came, and after a restart too', async () => {
    const store = freshStore(), made = [], record = async (dir) => { await fakeRecord(dir); };
    let go;
    const held = new Promise((ok) => { go = ok; }), reels = new Reels({ store, record, video: video(made, held), videoAfterVoice: false });
    const make = async (title, own = null) => { const { id } = await reels.begin(title, { own }); await reels.write(id, { ...tea, title }); return id; };
    const ids = [];
    for (const [title, own] of [['one', null], ['two', null], ['three', null], ['a member', { first: true }], ['another', { first: true }]]) ids.push(await make(title, own));
    await reels.idle();
    for (const id of ids) await reels.requestVideo(id);
    assert.deepEqual(reels.queue.map(({ first }) => first === true), [true, true, false, false], 'one is in hand');
    go();
    await reels.idle();
    assert.deepEqual(made, ['one', 'a member', 'another', 'two', 'three']);
    // and lined up so again by the next copy, by what its status says
    const next = new Reels({ store, record, video: () => new Promise(() => {}), videoAfterVoice: false }), asked = { ...await next.status(ids[3]), video: 'queued', videoAsked: true };
    await next.goOnWith(asked);
    assert.deepEqual([...next.active, ...next.queue].map(({ kind, first }) => [kind, first]), [['video', true]]);
  });

  it('is made first from when a member joins it, being written or waiting to be read', async () => {
    const read = [];
    let go;
    const held = new Promise((ok) => { go = ok; });
    const reels = new Reels({ store: freshStore(), record: async (dir) => { read.push(JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8')).title); await held; await fakeRecord(dir); }, video: async () => {}, atOnce: { here: 1 } });
    const begin = async (title) => (await reels.begin(title)).id, write = (id, title) => reels.write(id, { ...tea, title });
    const ids = {};
    for (const title of ['in hand', 'one', 'waiting', 'two', 'being written']) ids[title] = await begin(title);
    for (const title of ['in hand', 'one', 'waiting', 'two']) await write(ids[title], title);
    await reels.begin('beside one nobody pays for', { beside: ids.one });
    for (const title of ['waiting', 'being written']) await reels.begin('a member\'s', { beside: ids[title], own: { first: true } });
    // until it is moved up the line, and not only marked: its status says so a moment sooner
    for (const by = Date.now() + 5000; Date.now() < by && !(reels.queue.some(({ id, first }) => id === ids.waiting && first) && reels.writing.get(ids['being written']).first);) await new Promise((ok) => { setTimeout(ok, 5); });
    await write(ids['being written'], 'being written');
    go();
    await reels.idle();
    assert.deepEqual(read, ['in hand', 'waiting', 'being written', 'one', 'two']);
    assert.equal((await reels.status(ids['being written'])).first, true, 'and its video too, by its status');
  });
});

describe('a member\'s reels, on the website', () => {
  let reels, server, local, door, members, films, fits = true, people = 0;
  /** A service with a till that says who pays for a plan with an ending of their own (`members`); `films` is every video asked for. */
  async function open({ alone = true } = {}) {
    films = []; members = new Set();
    const db = new MemoryDb(), log = () => {};
    // each video is what it would say at its end, so that whose it is can be read
    const video = async (dir, out, _part, { end } = {}) => {
      const logo = existsSync(join(dir, 'end.png'));
      films.push({ end, logo });
      writeFileSync(out, `ends with ${end ? JSON.stringify(end) : 'Pixel Reel'}`);
    };
    reels = new Reels({ store: freshStore(), record: fakeRecord, video, videoAfterVoice: true });
    const till = () => ({ settings: { alone, plans: [] }, page: { seller: { name: 'A Seller', email: 'help@example.org' }, from: ['£1'], own: true }, ownOf: (account) => members.has(account.id), fresh: async (account) => account, handle: async () => false, close: async () => {}, look: () => {} });
    door = new Door({ settings: doorSettings(DOOR), db, reels, baseUrl: BASE, mail: async () => ({ id: 'm' }), google: null, log, till, fit: async () => fits, robot: createRobotCheck({ secret: 's', hostname: 'reels.example', fetch: async () => Response.json({ success: true, action: 'make', hostname: 'reels.example' }) }) });
    server = createService({ reels, baseUrl: BASE, limits: { tries: new RateLimit({ perHour: 1000, perDay: 1000 }) }, writer: async () => ({ ...tea, general: true }), trustProxy: true, door, log, kept: { typed: true, examples: [] } });
    await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
    local = `http://127.0.0.1:${server.address().port}`;
  }
  const shut = () => { server?.close(); server?.closeAllConnections(); };
  beforeEach(async () => { shut(); await open(); });
  after(shut);

  /** Somebody signed in, a member or not, or nobody: { id, end(body), make(words) }. */
  async function person({ member = false, signedIn = true } = {}) {
    const { id } = signedIn ? await door.accounts.signIn(emailOf(`jo${++people}@example.org`), 'email') : { id: null };
    if (member) members.add(id);
    const headers = { origin: BASE, 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-forwarded-for': `203.0.113.${++people % 250}`, ...(id ? { cookie: door.sessions.cookie(id, 0).split(';')[0] } : {}) };
    const answer = async (res) => ({ status: res.status, ...(await res.json()) });
    return {
      id, headers,
      end: (body) => fetch(`${local}/account/end`, body ? { method: 'POST', headers, body: JSON.stringify(body) } : { headers }).then(answer),
      make: async (words) => {
        const made = await fetch(`${local}/try`, { method: 'POST', headers: { ...headers, 'x-reel-check': `good:${Math.random()}` }, body: JSON.stringify({ notes: [words] }) }).then(answer);
        assert.equal(made.status, 200, made.error);
        await server.written(); await server.kept(); await reels.idle();
        return made;
      }
    };
  }
  const filmOf = async (id) => (await fetch(`${local}/r/${id}/video.mp4`)).text();
  const pageOf = async (id, rest = '') => (await fetch(`${local}/r/${id}${rest}`)).text();
  const MINE = { name: 'Mill Lane Bikes', web: 'https://mill.example/', logo: LOGO };

  it('are given only to whoever pays for them', async () => {
    // signed out on another device, somebody who pays for it was told "Your plan does not have this." (24 Dec 2026)
    for (const [who, status, error] of [[await person({ signedIn: false }), 401, TILL_SAYS.out], [await person(), 403, ENDING_SAYS.plan]]) {
      for (const answer of [await who.end(), await who.end(MINE)]) assert.deepEqual([answer.status, answer.error], [status, error]);
      const { id } = await who.make('How do kettles work?');
      const { end, first } = await reels.status(id);
      assert.deepEqual([end, first], [undefined, undefined]);
      assert.equal(await filmOf(id), 'ends with Pixel Reel');
    }
    const jo = await person({ member: true });
    assert.equal((await fetch(`${local}/account/end`, { method: 'POST', headers: { ...jo.headers, origin: 'https://elsewhere.example' }, body: '{}' })).status, 403, 'and never for another website\'s page');
    assert.deepEqual([(await jo.end({ ...MINE, web: 'nowhere' })).error, (await jo.end({ ...MINE, logo: 'x' })).error], [ENDING_SAYS.web, ENDING_SAYS.logo]);
    fits = false;
    const refused = await jo.end(MINE);
    fits = true;
    assert.deepEqual([refused.status, refused.error, (await jo.end()).name], [422, ENDING_SAYS.unfit, null]);
    assert.equal((await jo.end({ name: 'x', logo: 'A'.repeat(1_100_000) })).status, 413);
  });

  it('are still theirs to see and to take off once the plan has ended, and on no new reel', async () => {
    const jo = await person({ member: true });
    await jo.end(MINE);
    members.delete(jo.id);
    const kept = await jo.end();
    assert.deepEqual([kept.status, kept.name, kept.web, Boolean(kept.logo), kept.over], [200, 'Mill Lane Bikes', 'mill.example', true, true]);
    const { id } = await jo.make('How do kettles work?');
    assert.equal(await filmOf(id), 'ends with Pixel Reel');
    // to take off, all at once, and not to change
    for (const given of [{ name: 'Another', web: '', logo: null }, { name: '', web: '' }, { name: '', web: '', logo: LOGO }]) assert.deepEqual([(await jo.end(given)).error, (await jo.end()).name], [ENDING_SAYS.plan, 'Mill Lane Bikes']);
    const gone = await jo.end({ name: '', web: '', logo: null });
    assert.deepEqual([gone.status, gone.name, gone.web, gone.logo, gone.over], [200, null, null, null, true]);
    assert.equal(await door.db.get(`endings/${jo.id}`), null, 'nothing of it is kept');
    assert.equal((await jo.end()).status, 403, 'and there is nothing to see');
  });

  it('are not said to be no part of their plan to somebody signed out on another device since', async () => {
    const jo = await person({ member: true });
    await door.accounts.signOut(jo.id);
    assert.deepEqual([await jo.end(), await jo.end(MINE)], Array(2).fill({ status: 401, error: 'Sign in first.' }));
  });

  it('end with their name, address and logo, in the video, on the reel\'s page and on another website', async () => {
    const jo = await person({ member: true }), saved = await jo.end(MINE);
    assert.deepEqual([saved.status, saved.name, saved.web, saved.ours], [200, 'Mill Lane Bikes', 'mill.example', false]);
    const { id } = await jo.make('How do kettles work?');
    assert.deepEqual(films, [{ end: { name: 'Mill Lane Bikes', web: 'mill.example', logo: true }, logo: true }]);
    assert.equal((await reels.status(id)).first, true);
    for (const page of [await pageOf(id), await pageOf(id, '/embed')]) {
      assert.match(page, /<div class="reel-by"><img src="\/r\/[\w-]{22}\/end\.png" alt=""><strong>Mill Lane Bikes<\/strong><span>mill\.example<\/span>/);
      assert.doesNotMatch(page, /href="[^"]*mill\.example/, 'words, and no link: nobody here has looked at where it goes');
    }
    assert.doesNotMatch(await pageOf(id, '/embed'), /Made with Pixel Reel/);
    const logo = await fetch(`${local}/r/${id}/end.png`);
    assert.equal(JSON.parse(await pageOf(id, '/play.json')).logo, `${BASE}/r/${id}/end.png`);
    assert.deepEqual([logo.status, logo.headers.get('content-type'), (await loadImage(Buffer.from(await logo.arrayBuffer()))).width], [200, 'image/png', 120]);
    // changed later, the reels made before stay as they were
    await jo.end({ name: 'Another Name', logo: null });
    assert.match(await pageOf(id), /Mill Lane Bikes/);
    assert.match(await filmOf((await jo.make('What is a spout for?')).id), /"name":"Another Name"\}/);
  });

  it('are never what anybody else is given, whether their reel is kept, being made, or read again', async () => {
    const jo = await person({ member: true });
    await jo.end(MINE);
    const words = 'How do kettles work?', mine = await jo.make(words);
    assert.match(await filmOf(mine.id), /Mill Lane/);
    for (const who of [await person({ signedIn: false }), await person()]) {
      const theirs = await who.make(words), status = await reels.status(theirs.id);
      assert.ok(status.copy, 'a copy of the reel kept for that question');
      assert.deepEqual([status.end, status.first], [undefined, undefined]);
      assert.equal(await filmOf(theirs.id), 'ends with Pixel Reel');
      assert.equal((await fetch(`${local}/r/${theirs.id}/end.png`)).status, 404);
      for (const rest of ['', '/embed', '/play.json']) assert.doesNotMatch(await pageOf(theirs.id, rest), /Mill Lane|mill\.example|end\.png/);
    }
    // nor in anything kept: only the reels they made hold it, and the copy's video is one that ends as every other does, drawn once
    await server.saved.settled();
    const kept = await reels.store.list('saved');
    assert.ok(kept.length > 0);
    for (const key of kept) assert.doesNotMatch((await reels.store.get(key)).toString('latin1'), /Mill Lane|mill\.example/, key);
    assert.ok(!kept.some((key) => key.endsWith('/end.png')));
    assert.equal(String(await reels.store.get(kept.find((key) => key.endsWith('/video.mp4')))), 'ends with Pixel Reel');
    assert.equal(films.length, 2, 'the member\'s, and one for everybody else');
    // one read from theirs while it is made (Reels.asKept) has none of it either
    const beside = await reels.begin('x', { beside: mine.id });
    await reels.took(beside.id, mine.id);
    assert.equal(await reels.asKept(beside.id, `reels/${mine.id}`), true);
    await reels.idle();
    assert.equal(await filmOf(beside.id), 'ends with Pixel Reel');
    assert.equal(await reels.store.get(`reels/${beside.id}/end.png`), null);
  });

  it('end so when they are given a reel kept for everybody, whose own video is left as it is', async () => {
    const nobody = await person({ signedIn: false }), words = 'How do kettles work?', before = await nobody.make(words);
    const kept = (await reels.store.list('saved')).find((key) => key.endsWith('/reel.json')).replace(/\/reel\.json$/, '');
    await reels.store.put(`${kept}/video.mp4`, 'ends with Pixel Reel');   // as one kept after its video was made has
    const jo = await person({ member: true });
    await jo.end(MINE);
    const mine = await jo.make(words);
    assert.ok((await reels.status(mine.id)).copy);
    assert.match(await filmOf(mine.id), /Mill Lane/);
    assert.equal(await filmOf(before.id), 'ends with Pixel Reel');
    assert.equal(String(await reels.store.get(`${kept}/video.mp4`)), 'ends with Pixel Reel');
    // while theirs is being made, it is never the kept one that is sent in its place
    const status = await reels.status(mine.id);
    assert.equal(await reels.file('B'.repeat(22), 'video.mp4', status), null);
  });

  it('have no name at their end until they give one, and ours again once they stop paying', async () => {
    const jo = await person({ member: true }), bare = await jo.make('How do kettles work?');
    assert.equal(await filmOf(bare.id), 'ends with {}');
    assert.doesNotMatch(await pageOf(bare.id, '/embed'), /Made with Pixel Reel|reel-by/);
    await jo.end(MINE);
    members.clear();
    const after = await jo.make('What is a spout for?');
    assert.equal(await filmOf(after.id), 'ends with Pixel Reel');
    members.add(jo.id);
    const { name, over } = await jo.end();
    assert.deepEqual([name, over], ['Mill Lane Bikes', undefined], 'and it is there still if they come back');
  });

  it('may have ours small under theirs, where the setting says so', async () => {
    shut();
    await open({ alone: false });
    const jo = await person({ member: true });
    assert.equal(await filmOf((await jo.make('How do kettles work?')).id), 'ends with Pixel Reel', 'nothing given: as every reel ends');
    assert.equal((await jo.end(MINE)).ours, true);
    const { id } = await jo.make('What is a spout for?');
    assert.match(await filmOf(id), /"ours":true/);
    assert.match(await pageOf(id, '/embed'), /reel-by[\s\S]*Made with Pixel Reel/);
  });

  it('are forgotten with their account, and a reel is made all the same if what they gave cannot be read', async () => {
    const jo = await person({ member: true });
    await jo.end(MINE);
    const of = door.endings.of;
    door.endings.of = async () => { throw new Error('out of reach'); };
    const made = await jo.make('How do kettles work?');
    assert.equal((await reels.status(made.id)).state, 'ready');
    door.endings.of = of;
    assert.equal((await fetch(`${local}/account/close`, { method: 'POST', headers: jo.headers })).status, 200);
    assert.equal((await door.endings.of(jo.id)).name, null);
  });
});
