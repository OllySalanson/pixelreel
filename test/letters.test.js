// The emails an account is sent (service/letters.mjs): what each says, who is sent which and when, and the way to stop them.
// Every price and name is made up.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';
import { Accounts, emailOf, MailBudget, signInSender } from '../service/accounts.mjs';
import { MemoryDb } from '../service/db.mjs';
import { Door, doorSettings } from '../service/door.mjs';
import { BEHIND, createLetters, EMAIL_PICTURES, Post, stopsOf, stopsWho } from '../service/letters.mjs';
import { RateLimit } from '../service/limits.mjs';
import { Reels } from '../service/reels.mjs';
import { TURNSTILE_TEST } from '../service/robot.mjs';
import { createService } from '../service/server.mjs';
import { pagesAt, sitemapXml, sitePage } from '../service/site.mjs';
import { DiskStore } from '../service/store.mjs';
import { EMAIL_ART, EMAIL_SCENES } from '../scripts/email-art.mjs';
import { startStop, STOP_SAYS } from '../site/js/stop.js';
import { onPage, settle } from './small-page.js';

const BASE = 'https://reels.example', SECRET = 'a secret of the tests\' own, longer than thirty-two letters';
const SELLER = { name: 'A Seller', email: 'help@example.org' }, FREE = { most: 2, period: 'month' };
/** What is in an email for Outlook on Windows alone. */
const FOR_WORD = /<!--\[if mso\]>(.*?)<!\[endif\]-->/g;
const JAN = Date.parse('2027-01-20T10:00:00Z'), WHO = 'a'.repeat(32);

describe('what each email says', () => {
  const letters = createLetters({ baseUrl: BASE, free: FREE, seller: SELLER }), stops = stopsOf(SECRET, WHO);
  const all = {
    signIn: letters.signIn({ number: '123456', link: `${BASE}/#signin=abc&by=facebook` }),
    welcome: letters.welcome({ stops }),
    used: letters.used({ most: 2, back: Date.parse('2027-02-01T00:00:00Z'), plan: { reels: 10, price: '£1' }, stops }),
    paid: letters.paid({ plan: 'Small', taken: '£1', price: '£1', count: 10, next: Date.parse('2027-02-20T10:00:00Z'), refund: Date.parse('2027-02-03T10:00:00Z'), on: JAN }),
    failed: letters.failed({ plan: 'Small', price: '£1', left: 1, holds: JAN, count: 10 }),
    asks: letters.failed({ plan: 'Small', price: '£1', left: 1, count: 10, asks: true }),
    stopped: letters.stopped({ until: Date.parse('2027-02-20T10:00:00Z') }),
    remind: letters.remind({ plan: 'Small', price: '£1', next: JAN, then: Date.parse('2027-02-20T10:00:00Z'), last: '£1' }),
    returned: letters.returned({ on: JAN }),
    again: letters.again({ price: '£1', count: 10, next: Date.parse('2027-02-20T10:00:00Z') }),
    ended: letters.ended({ plan: 'Small', price: '£1' })
  };

  it('is a few plain words and one button, the same in plain text, with nothing in it that tells of its being opened', () => {
    for (const [name, { subject, text, html }] of Object.entries(all)) {
      const at = `${name}: ${text}`;
      assert.ok(subject.length < 60 && !/undefined|null|NaN|\{\{/.test(subject + text + html), at);
      assert.ok(text.split(/\s+/).length < (name === 'paid' ? 265 : name === 'remind' ? 105 : 92), at);
      assert.equal(html.match(/border-bottom-width:8px/g).length, 1, `${name} has one button`);
      const [to] = /<a href="([^"]+)" style="display:inline-block/.exec(html).slice(1);
      assert.ok(text.includes(to.replace(/&amp;/g, '&')), `${name}: its button's address is in the plain words too`);
      assert.deepEqual([...html.matchAll(/<img src="([^"]+)"/g)].map(([, src]) => src), [`${BASE}/site/art/icon-128.png`, `${BASE}/site/art/email-${name === 'returned' ? 'ended' : name.toLowerCase()}.png`], 'the same pictures in everybody\'s');
      assert.doesNotMatch(html.replace(FOR_WORD, ''), /<script|<style|<link/);
    }
    assert.match(all.signIn.html, /signin=abc&amp;by=facebook/);
    assert.deepEqual(Object.values(all).map(({ tag }) => tag), ['signin', 'welcome', 'used', ...Array(8).fill('money')]);
    assert.ok(all.welcome.text.includes(`\n${BASE}/?mail=welcome#make\n`), 'its button says which email it was in, and nothing of whose');
  });

  it('can be read in a mailbox that darkens emails by itself, which turns dark words white, and what is behind them dark only where it is light enough', () => {
    const light = (colour) => { const [r, g, b] = colour.match(/[0-9a-f]{2}/g).map((two) => Number.parseInt(two, 16)); return (r * 299 + g * 587 + b * 114) / 1000; };
    for (const [name, { html }] of Object.entries(all)) {
      const behind = new Set([...html.matchAll(/background:(#[0-9a-f]{6})/g)].map(([, colour]) => colour));
      behind.delete('#141b2d');   // behind its picture, whose words are light
      assert.deepEqual([...behind].sort(), Object.values(BEHIND).filter((colour) => colour !== BEHIND.gold || /border-bottom-width|<span/.test(html)).sort(), name);
    }
    for (const [what, colour] of Object.entries(BEHIND)) assert.ok(light(colour) > 206, `${what}: ${light(colour)} of 255`);
  });

  it('is as wide in Outlook on Windows as anywhere, with room round its button\'s words, and nobody else reads what is for that', () => {
    for (const [name, { html, text }] of Object.entries(all)) {
      const forWord = [...html.matchAll(FOR_WORD)].map(([, words]) => words).join(''), tags = (words, tag) => words.split(`<${tag}`).length - words.split(`</${tag}>`).length;
      assert.match(forWord, /<table role="presentation" align="center" width="520"/, name);
      assert.deepEqual(['table', 'tr', 'td'].map((tag) => tags(forWord, tag)), [0, 0, 0], `${name}: what it opens it shuts`);
      assert.match(html, /border-bottom-width:8px;mso-padding-alt:13px 24px;"><a [^>]*padding:13px 24px;/, name);
      assert.doesNotMatch(text, /mso|<!--/);
    }
  });

  it('has a picture of its own at its top, drawn and there to fetch, with words for whoever does not see it', () => {
    assert.deepEqual(Object.keys(EMAIL_PICTURES).sort(), Object.keys(EMAIL_SCENES).sort());
    for (const [name, words] of Object.entries(EMAIL_PICTURES)) {
      const png = readFileSync(new URL(`../site/art/email-${name}.png`, import.meta.url));
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [EMAIL_ART.w * EMAIL_ART.scale, EMAIL_ART.h * EMAIL_ART.scale], name);
      assert.ok(png.length < 10_000 && /^[A-Z][^"<]+\.$/.test(words), name);
    }
    assert.match(all.paid.html, /email-paid\.png" width="512" alt="A gold ticket on a red carpet\."/);
    assert.doesNotMatch(letters.owner({ title: 'Two new accounts', lines: ['Look.'] }).html, /email-/, 'none on what the owner asked to be told');
  });

  it('says what the account has, as the service is set', () => {
    assert.match(all.welcome.text, /^You're in\. 2 free reels every month\.\n\nAsk a question.*\n\nMake a reel:\n/);
    assert.match(all.used.text, /^All 2 made\.\n\n2 more come on 1\u00a0February, free\.\n\nWant more now\? 10 for\u00a0£1 a month\.\n\nSee the plans:\nhttps:\/\/reels\.example\/plans\?mail=used\n/);
    const open = createLetters({ baseUrl: BASE });
    assert.doesNotMatch(open.welcome({ stops }).text, /\d+ reels|every month/, 'no number where there is no limit');
    assert.match(open.used({ most: 2, back: JAN, stops }).text, /See your reels:\nhttps:\/\/reels\.example\/yours\?mail=used\n/, 'and no word of plans with none to buy');
    assert.match(open.used({ most: 10, back: JAN, paying: true, stops }).text, /10 more come on 20\u00a0January\.\n/, 'nor "free" to one who pays');
  });

  it('says what was paid, when next, how to stop and how to have it back, and who to ask', () => {
    assert.doesNotMatch(all.paid.text, /logo/);
    assert.match(letters.paid({ plan: 'Shop', taken: '£8', price: '£8', count: 100, next: JAN, own: true }).text, /Your reels can end with your own name and logo\. Add them in your account\./);
    assert.match(all.paid.text, /£1 paid\.\n\nSmall: 10 new reels a month\.\n\nThe next £1 is on 20\u00a0February\./);
    assert.match(all.paid.text, /Changed your mind\? Reply to this email by 3\u00a0February and you get your £1 back\./);
    assert.doesNotMatch(letters.paid({ plan: 'Small', taken: '£1', price: '£1', count: 10, next: JAN }).text, /Changed your mind/, 'the first time only');
    for (const name of ['failed', 'stopped', 'returned', 'again', 'ended']) assert.ok(all[name].text.includes('Sold by A Seller. Questions? help@example.org'), name);   // and `paid` among its facts, below
    assert.deepEqual(['paid', 'failed', 'asks', 'stopped', 'again', 'ended'].map((name) => /You (pay|paid) for Pixel Reel by the month/.exec(all[name].text)[1]), ['pay', 'pay', 'pay', 'paid', 'pay', 'paid'], 'never that they pay, under "You have stopped" (24 Dec 2026)');
    assert.match(all.failed.text, /You can still make 1 new reel until 10\u00a0am on 20\u00a0January, unless you stop\./);
    assert.match(all.asks.text, /You can still make 1 new reel, unless you stop\.\n/, 'and one that has waited since before the day was kept with it says none');
    for (const name of ['failed', 'asks']) assert.match(all[name].text, /\n\nOr go to reels\.example yourself, and open Your account\.\n/, 'for whoever presses nothing in an email about money, as all eight said they would not (24 Dec 2026)');
    const asked = letters.failed({ plan: 'Small', price: '£1', left: 0, count: 10, asks: true });
    assert.equal(asked.subject, 'Your £1 for Pixel Reel has not gone through');
    assert.match(asked.text, /Your bank wants to check it is you before we take £1 for Small\.\n\nSay yes, and you have 10 more to make\.\n/, 'and nobody is told to change a card that is right');
    assert.deepEqual([false, true].map((asks) => letters.failed({ plan: 'Small', price: '£1', left: 0, count: 10, card: '4242', asks }).text.split('\n\n')[1]), ['We could not take £1 for Small from your card ending 4242.', 'Your bank wants to check it is you before we take £1 for Small from your card ending 4242.']);
    assert.match(letters.failed({ plan: 'Small', price: '£1', left: 0, count: 10 }).text, /for Small\.\n\nChange it, and you have 10 more to make\.\n/, 'never that they can still make reels, with none left');
    assert.match(letters.stopped({ until: JAN, refund: Date.parse('2027-02-03T10:00:00Z'), back: '£1' }).text, /Want your £1 back\? Reply to this email by 3\u00a0February and you get it\. Your plan then ends at once\./, 'one who stops in the first days');
    assert.doesNotMatch(all.stopped.text, / back\?/);
    assert.match(all.returned.text, /Nothing more will be taken\.\n\nYou have 2 free reels every month\.\n.*If you asked for your money back, it goes to the card you paid with\. Banks can take two weeks\./s);
    assert.match(letters.stopped({ until: JAN, refund: Date.parse('2027-02-03T10:00:00Z') }).text, /Want your money back\?/, 'and one kept waiting since before the sum was said');
    assert.match(letters.stopped({ until: Date.parse('2027-02-05T10:13:00Z') }).text, /You keep what you paid for until 10:13\u00a0am on 5\u00a0February\./, 'read on that morning, the day alone was all of it');
    assert.match(letters.stopped({ until: Date.parse('2027-02-05T00:00:00Z') }).text, /until the end of 4\u00a0February\./);
    assert.match(letters.stopped({ until: null }).text, /Nothing more will be taken\.\n\nYou have 2 free reels every month\.\n/);
  });

  // what the law asks of each, and that it is the plainest thing there (Digital Markets, Competition and Consumers Act 2024, sections 259 and 261; from 1 January 2027)
  it('says in its big words the day a plan ends, and, every six months, what is taken next and when', () => {
    const big = ({ html }) => /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)[1].replace(/<[^>]+>/g, '').replace(/\u00a0/g, ' '), stopped = (given) => big(letters.stopped(given));
    assert.equal(stopped({ until: Date.parse('2027-02-20T10:00:00Z') }), 'You have stopped. Your plan ends on 20 February.');
    assert.equal(stopped({ until: Date.parse('2027-02-05T00:00:00Z') }), 'You have stopped. Your plan ends on 4 February.', 'as the hour under it says: the end of that day');
    assert.equal(stopped({ until: null, on: JAN }), 'You have stopped. Your plan ended on 20 January.');
    assert.equal(stopped({ until: null }), 'You have stopped.', 'one kept waiting since before the day was kept with it');
    assert.deepEqual([big(all.returned), big(letters.returned({})), big(letters.closed({ on: JAN }))], ['Your plan ended on 20 January.', 'Your plan has ended.', 'Your account is deleted. Your plan ended on 20 January.']);
    assert.deepEqual([all.remind.subject, big(all.remind)], ['A reminder: £1 on 20 January, unless you stop', 'A reminder: £1 on 20 January.']);
    for (const said of ['It is the same as last time.', 'Then it is £1 a month until you stop. The next is on 20\u00a0February. Stop before that, and this £1 is the last.', 'To stop, open your account and press Stop paying, before 10\u00a0am on 20\u00a0January.', 'https://reels.example/you?mail=money']) assert.ok(all.remind.text.includes(said), said);
    assert.match(letters.remind({ plan: 'Small', price: '£1.50', next: JAN, then: JAN, last: '£1', dearer: '£0.50' }).text, /Last time it was £1, so this is £0\.50 more\./);
    // every fact the law wants in writing with whoever buys, all together, and as they press Pay alone
    const facts = all.paid.text.slice(all.paid.text.indexOf('Your plan, all together'));
    for (const said of ['Small: 10 new reels every month', '£1 a month, with any tax in it', 'We took £1 on ', 'It goes on every month until you stop. Stop before 20\u00a0February and £1 is all you pay.', 'press Stop paying, before 10\u00a0am on 20\u00a0February',
      'We email you a reminder every 6 months, 5 to 14 days before a payment.', 'by 3\u00a0February and you get your £1 back. Your plan then ends at once. That is 14 days', 'In the UK, the law says', SELLER.name, SELLER.email]) assert.ok(facts.includes(said), `${said}: ${facts}`);
    const renewed = letters.paid({ plan: 'Small', taken: '£1', price: '£1', count: 10, next: JAN, first: false }).text;
    assert.doesNotMatch(renewed, /all together|reminder/);
    assert.match(renewed, /Stop any time, in one press, in your account\./);
    // where the seller's address is, and never the address
    const known = createLetters({ baseUrl: BASE, free: FREE, seller: SELLER, who: true }).paid({ plan: 'Small', taken: '£1', price: '£1', count: 10, next: JAN, refund: JAN });
    assert.ok(known.text.includes(`Their address is in our terms: ${BASE}/terms#who`) && known.html.includes(`<a href="${BASE}/terms#who"`), known.text);
  });

  it('can be stopped, but for those to sign in and about money', () => {
    for (const [name, one] of Object.entries(all)) {
      const can = ['welcome', 'used'].includes(name);
      assert.equal(one.text.includes(`Stop these emails: ${BASE}/stop#${stops}`), can, name);
      assert.deepEqual(one.headers, can ? { 'List-Unsubscribe': `<${BASE}/account/stop?who=${stops}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : undefined, name);
    }
    assert.equal(stopsWho(SECRET, stops), WHO);
    for (const not of [undefined, '', WHO, `${'b'.repeat(32)}.${stops.split('.')[1]}`, `${stops}x`, stopsOf('another secret', WHO)]) assert.equal(stopsWho(SECRET, not), null, String(not));
  });

  it('goes to Resend whole: its look, its plain words and the way to stop it', async () => {
    const asked = [];
    const send = signInSender({ key: 're_key', from: 'Pixel Reel <in@reels.example>', fetch: async (url, init) => { asked.push([url, init.headers.authorization, JSON.parse(init.body)]); return Response.json({ id: 'one' }); } });
    assert.deepEqual(await send({ to: 'jo@example.org', ...all.welcome }), { id: 'one' });
    const { tag, ...welcome } = all.welcome;
    assert.deepEqual(asked, [['https://api.resend.com/emails', 'Bearer re_key', { from: 'Pixel Reel <in@reels.example>', to: ['jo@example.org'], ...welcome, tags: [{ name: 'kind', value: tag }] }]]);
    // and a reply goes to the address it gives for questions, as nobody reads the one it is from (24 Dec 2026)
    let body;
    await signInSender({ key: 're_key', from: 'Pixel Reel <in@reels.example>', replyTo: 'hello@reels.example', fetch: async (url, init) => { body = JSON.parse(init.body); return Response.json({ id: 'two' }); } })({ to: 'jo@example.org', ...all.paid });
    assert.deepEqual([body.from, body.reply_to], ['Pixel Reel <in@reels.example>', ['hello@reels.example']]);
    const refused = signInSender({ key: 're_key', from: 'a@reels.example', fetch: async () => Response.json({ message: 'no such domain' }, { status: 403 }) });
    await assert.rejects(refused({ to: 'jo@example.org', ...all.signIn }), (err) => err.unsent && /403 .*no such domain/.test(err.message) && !err.message.includes('123456'));
  });
});

describe('who is sent which', () => {
  let now, db, accounts, budget, sent, logged, post, fail;
  beforeEach(() => {
    now = JAN; db = new MemoryDb(); sent = []; logged = []; fail = null;
    accounts = new Accounts({ db, now: () => now });
    budget = new MailBudget({ db, now: () => now });
    post = new Post({ letters: createLetters({ baseUrl: BASE, free: FREE }), accounts, budget, secret: SECRET, plan: (account, most, place) => ({ reels: most * 5, price: place }), now: () => now, log: (line) => logged.push(line), mail: async (message) => { if (fail) throw fail; sent.push(message); } });
  });
  const enter = (email = 'jo@example.org') => accounts.signIn(emailOf(email), 'email');
  const make = async (id, times = 1) => { for (let i = 0; i < times; i++) assert.ok(await accounts.take(id, FREE)); };

  it('is a welcome as somebody joins, and never again', async () => {
    const jo = await enter();
    assert.ok(await post.welcome(jo));
    assert.deepEqual([sent[0].to, sent[0].subject], ['jo@example.org', "You're in. 2 free reels every month"]);
    assert.equal(await post.welcome(await enter()), false, 'signed in again');
    await accounts.close(jo.id);
    assert.equal(await post.welcome(await enter()), false, 'nor one closed and opened again, which would let anybody have them sent');
    assert.equal(sent.length, 1);
  });

  // 24 Dec 2026: "We only email an address we have checked", said their account to somebody whose unchecked address had just been written to, and it may be a stranger's
  it('is no welcome to an address a company only said was theirs, until they have proved it, and then one', async () => {
    const joined = [], jo = { company: 'facebook', sub: '77', email: 'jo@example.org', checked: false };
    post.tells = { joined: (one) => joined.push(one.id), mailed() {} };
    const { account } = await accounts.signInBy(jo);
    assert.deepEqual([account.new, account.unchecked, await post.welcome(account), sent.length], [true, true, false, 0]);
    assert.equal(joined.length, 1, 'though they have joined');
    const proved = await accounts.prove(account.id, emailOf('jo@example.org'), 'facebook');
    assert.ok(await post.welcome(proved));
    assert.deepEqual([sent.map(({ to }) => to), joined.length], [['jo@example.org'], 1], 'and they join once');
    assert.equal(await post.welcome((await accounts.signInBy(jo)).account), false, 'nor the next time');
    // proved to be the address of somebody who had an account already, who was told as they joined
    const { account: other } = await accounts.signInBy({ ...jo, sub: '78', email: 'sam@example.org' });
    await enter('sam@example.org');
    assert.equal(await post.welcome(await accounts.prove(other.id, emailOf('sam@example.org'), 'facebook')), false);
    assert.equal(sent.length, 1);
  });

  it('is work that the service stays awake for, from the moment it is asked for until it has gone', async () => {
    const work = [], jo = await enter();
    post.during = (what, promise) => { work.push(what); promise.then(() => work.pop()); return promise; };
    await make(jo.id, 2);
    for (const send of [() => post.welcome(jo), () => post.used(jo.id, FREE), () => post.money(jo, 'ended', { plan: 'Small', price: '£1' })]) {
      const before = sent.length, going = send();
      assert.equal(work[0], 'an email being sent', 'before anything has been waited for');
      assert.ok(await going);
      assert.equal(sent.length, before + 1);
    }
  });

  it('is word of a month\'s reels all made, once in that month, with when more come and what more would cost', async () => {
    const { id } = await enter();
    await make(id);
    assert.equal(await post.used(id, FREE, '£1'), false, 'one is left');
    await make(id);
    assert.ok(await post.used(id, FREE, '£1'));
    assert.match(sent[0].text, /2 more come on 1\u00a0February, free\.\n\nWant more now\? 10 for\u00a0£1 a month\./);
    assert.equal(await post.used(id, FREE), false, 'said already');
    now = Date.parse('2027-02-03T10:00:00Z');
    assert.equal(await post.used(id, FREE), false, 'a new month, with none made');
    await make(id, 2);
    assert.ok(await post.used(id, FREE));
    assert.equal(sent.length, 2);
    assert.equal(await post.used(id, { most: 2, period: 'day' }), false, 'nothing for an allowance that is back tomorrow');
    assert.equal(await post.used(id, null), false, 'nor for no limit');
    assert.equal(await post.used(id, { most: 2, period: 'paid', from: 1, until: now - 1 }), false, 'nor while the next month is not paid for, which said more had come on a day gone by');
  });

  it('is something new once each, and a month\'s reels all made once, whichever came between them', async () => {
    const { id } = await accounts.signIn(emailOf('jo@example.org'), 'email', { news: true }), news = { title: 'Reels now have music', lines: ['Pick a tune.'], button: { words: 'Hear one', to: `${BASE}/how` } };
    await post.news('music', news, { gap: 0 });
    await make(id, 2);
    assert.ok(await post.used(id, FREE));
    await post.news('music', news, { gap: 0 });   // gone on with, where the day's room ran out
    await accounts.giveBack(id, FREE);
    await make(id);
    assert.equal(await post.used(id, FREE), false);
    assert.equal(sent.length, 2, sent.map(({ subject }) => subject).join(', '));
    // one marked as it was until 24 Dec 2026 has had it too
    const { id: kim } = await accounts.signIn(emailOf('kim@example.org'), 'email', { news: true }), found = await db.get(`accounts/${kim}`);
    await db.put(`accounts/${kim}`, { ...found.data, told: 'music' });
    assert.deepEqual([(await accounts.wanting('music')).length, (await accounts.wanting('voices')).length], [0, 2]);
  });

  it('is nothing to whoever said no, or whose address nobody has checked', async () => {
    const { id } = await enter();
    await make(id, 2);
    await accounts.mails(id, { used: false });
    assert.equal(await post.used(id, FREE), false);
    const { account } = await accounts.signInBy({ company: 'facebook', sub: '7', email: 'kim@example.org', checked: false });
    await make(account.id, 2);
    assert.equal(await post.used(account.id, FREE), false);
    assert.deepEqual(sent, []);
  });

  it('is lost, and only that, where a welcome cannot be sent: nobody waits, and one refused does not use up the day', async () => {
    const jo = await enter(), today = async () => (await db.get('days/2027-01-20'))?.data.mails ?? 0;
    fail = Object.assign(new Error('Resend would not send it: 500'), { unsent: true });
    assert.equal(await post.welcome(jo), false);
    assert.equal(await today(), 0);
    fail = new Error('Resend did not answer in 10 s');
    assert.equal(await post.money(jo, 'failed', { plan: 'Small', price: '£1' }), false);
    assert.equal(await today(), 1, 'one that may have gone counts');
    fail = null;
    while (await budget.take('money'));
    assert.equal(await post.money(jo, 'failed', { plan: 'Small', price: '£1' }), false);
    assert.deepEqual(logged.filter((line) => !/ waits, and goes /.test(line)), ['post: a welcome could not be sent: Resend would not send it: 500', 'post: that a plan was not paid for could not be sent: Resend did not answer in 10 s', 'post: that a plan was not paid for was not sent: there is no room for it in today\'s emails']);
    db.fail = new Error('out of reach');
    assert.equal(await post.used(jo.id, FREE), false, 'nor does a database out of reach break anything');
    assert.equal(await post.money(jo, 'paid', { plan: 'Small', taken: '£1', price: '£1', count: 10, next: now }), false, 'nor for one that would wait');
  });

  // 24 Dec 2026: on a day of about 95 emails, whoever paid, stopped or had a card refused was sent nothing, then or later
  it('about money waits where it cannot go, and goes once it can, once, from whichever copy of the service looks first', async () => {
    const jo = await enter(), sam = await enter('sam@example.org'), owed = [], paid = { plan: 'Small', taken: '£1', price: '£1', count: 10, next: JAN + 30 * 86_400_000 };
    post.tells = { to: 'owner@example.org', paid() {}, mailed() {}, trouble: (title) => owed.push(title) };
    while (await budget.take('money'));
    assert.deepEqual([await post.money(jo, 'paid', paid), await post.money(sam, 'paid', paid), await post.owner('owner@example.org', { title: 'A plan was ended', lines: ['Look in Stripe.'] }, { now: true })], [false, false, false]);
    assert.deepEqual(owed, ['Emails about money wait'], 'and the owner is told, once a day');
    const kept = await db.having('waiting', 'at', null);
    assert.equal(kept.length, 3);
    assert.doesNotMatch(JSON.stringify(kept), /@/, 'with nobody\'s address, which may be gone by then');
    now += 11 * 60_000;
    await post.look();
    assert.deepEqual([sent, post.look()], [[], undefined], 'not that day, and not asked again at once');
    now += 86_400_000;
    const other = new Post({ letters: post.letters, accounts, budget: new MailBudget({ db, now: () => now }), secret: SECRET, mail: post.mail, now: () => now });
    other.tells = post.tells;
    await Promise.all([post.look(), other.look()]);
    assert.deepEqual(sent.map(({ to, subject }) => `${to} ${subject}`).sort(), ['jo@example.org Thank you. You paid £1', 'owner@example.org A plan was ended', 'sam@example.org Thank you. You paid £1']);
    assert.deepEqual(await db.having('waiting', 'at'), []);
  });

  // somebody who stopped, started again and stopped again within a day was never told of the last: it said the very words of the first (25 Dec 2026)
  it('about money goes each time it is so, though it says what one said that day, and once however often it is tried', async () => {
    const jo = await enter(), seen = new Set(), went = [];
    let lost = false;
    // Resend's own rule: one key is one email for a day
    const resend = async (url, { headers, body }) => {
      if (!seen.has(headers['idempotency-key'])) went.push(JSON.parse(body).subject);
      seen.add(headers['idempotency-key']);
      if (lost) throw new TypeError('fetch failed');
      return Response.json({ id: 'one' });
    };
    post.mail = signInSender({ key: 're_key', from: 'a@reels.example', fetch: resend });
    const until = now + 86_400_000, stands = (state) => db.put(`accounts/${jo.id}`, { ...jo, pay: { state } });
    await post.money(jo, 'stopped', { until });
    await post.kept(jo, { price: '£1', count: 10, next: until });
    await stands('ends');
    lost = true;   // it had it, and the line dropped before it said so
    assert.equal(await post.money(jo, 'stopped', { until }), false);
    lost = false;
    now += 11 * 60_000;
    await post.look();
    assert.deepEqual([went, await db.having('waiting', 'at')], [['You have stopped paying', 'You have started paying again', 'You have stopped paying'], []]);
    // done three times while none could go, only the last is told once they can: two of the same came together
    const { mail } = post;
    went.length = 0;
    post.mail = async () => { throw new Error('Resend did not answer in 10 s'); };
    await post.money(jo, 'paid', { plan: 'Small', taken: '£1', price: '£1', count: 10, next: until });
    await post.money(jo, 'stopped', { until });
    await post.kept(jo, { price: '£1', count: 10, next: until });
    await post.money(jo, 'stopped', { until });
    post.mail = mail;
    now += 11 * 60_000;
    await post.look();
    assert.deepEqual(went.sort(), ['Thank you. You paid £1', 'You have stopped paying']);
    // and what the owner is told is the same however many copies say it
    went.length = 0;
    for (let copy = 0; copy < 2; copy++) await post.owner('owner@example.org', { title: 'A plan was ended', lines: ['Look in Stripe.'] }, { now: true });
    assert.deepEqual(went, ['A plan was ended']);
  });

  it('a reminder that waited goes only while that payment is still to come', async () => {
    const jo = await enter(), next = now + 7 * 86_400_000, given = { plan: 'Small', price: '£1', next, then: next + 31 * 86_400_000 }, stands = (pay) => db.put(`accounts/${jo.id}`, { ...jo, pay });
    for (const [pay, goes] of [[{ state: 'on', until: next }, 1], [{ state: 'ends', until: next }, 0], [{ state: 'on', until: given.then }, 0]]) {
      sent.length = 0;
      fail = new Error('Resend did not answer in 10 s');
      await post.remind(jo, given);
      await stands(pay);
      fail = null;
      now += 11 * 60_000;
      await post.look();
      assert.deepEqual([sent.length, await db.having('waiting', 'at')], [goes, []], JSON.stringify(pay));
    }
  });

  it('about money that Resend would not take is tried again in ten minutes, and never says what is so no longer', async () => {
    const jo = await enter(), stands = (state) => db.put(`accounts/${jo.id}`, { ...jo, pay: { state } });
    fail = Object.assign(new Error('Resend would not send it: 500'), { unsent: true });
    await stands('late');
    await post.money(jo, 'failed', { plan: 'Small', price: '£1', left: 2, count: 10, card: '0002' });
    assert.doesNotMatch(JSON.stringify((await db.having('waiting', 'at')).map(({ data }) => data.given)), /card|0002/, 'a card\'s numbers are kept nowhere, not till then either');
    now += 5 * 60_000;
    await post.look();
    fail = null;
    now += 10 * 60_000;
    await post.look();
    assert.deepEqual(sent.map(({ subject }) => subject), ['Your card did not pay']);
    assert.match(sent[0].text, /We could not take £1 for Small\.\n/);
    fail = new Error('Resend did not answer in 10 s');
    await post.money(jo, 'failed', { plan: 'Small', price: '£1', left: 2, count: 10 });
    await post.money(jo, 'stopped', { until: now });
    await stands('on');   // a card that has paid since, or somebody who started again
    fail = null;
    now += 11 * 60_000;
    await post.look();
    assert.deepEqual([sent.length, await db.having('waiting', 'at')], [1, []]);
    fail = new Error('Resend did not answer in 10 s');
    await post.money(jo, 'ended', { plan: 'Small', price: '£1' });
    await accounts.close(jo.id);
    fail = null;
    now += 11 * 60_000;
    await post.look();
    assert.deepEqual([sent.length, await db.having('waiting', 'at')], [1, []], 'nor to an account that has closed');
  });

  it('says a month\'s reels are made only of what they have now, and once in each month paid for', async () => {
    const { id } = await enter(), month = { most: 2, period: 'paid', from: JAN, until: JAN + 30 * 86_400_000 };
    await make(id, 2);
    const pays = async (pay) => db.put(`accounts/${id}`, { ...(await db.get(`accounts/${id}`)).data, pay: { state: 'on', until: month.until, from: JAN, count: 0, ...pay } });
    await pays({});
    assert.equal(await post.used(id, FREE), false, 'four seconds after "Thank you. £1 paid."');
    await pays({ count: 2 });
    assert.deepEqual([await post.used(id, month), await post.used(id, month)], [true, false]);
    await pays({ count: 2, from: JAN + 5 });
    assert.deepEqual([await post.used(id, month), await post.used(id, { ...month, from: JAN + 5 })], [false, true], 'a dearer plan is a new month, in the same one of the calendar');
    assert.equal(sent.length, 2);
  });
});

/** Stands in for npm run voices. */
async function record(dir) {
  mkdirSync(join(dir, 'audio'), { recursive: true });
  writeFileSync(join(dir, 'audio', 'clip0.mp3'), 'ID3');
  writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips: [{ text: 'Boil the kettle.', file: 'clip0.mp3', seconds: 6 }] }));
}

describe('the emails, from joining to stopping them', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-letters-'));
  const db = new MemoryDb(), mails = [], reels = new Reels({ store: new DiskStore(join(tmp, 'store')), record, video: async () => {}, now: () => JAN });
  const door = new Door({
    settings: doorSettings({ PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: TURNSTILE_TEST.passes, PIXELREEL_TURNSTILE_SECRET: 'live-secret', PIXELREEL_DOOR_SECRET: SECRET, PIXELREEL_DOOR_DB: 'memory', PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/month', PIXELREEL_REELS_PLAN_FREE: '2/month' }),
    db, reels, baseUrl: BASE, mail: async (message) => { mails.push(message); }, robot: async () => ({ ok: true }), resolve: async () => [{ exchange: 'mx.example.org', priority: 10 }], now: () => JAN
  });
  const tea = { format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'Kettle', caption: 'Boil it.', say: 'Boil the kettle.', picture: { type: 'big', text: 'BOIL' } }] };
  let breaks = false, slow = null;
  const server = createService({ reels, baseUrl: BASE, limits: { tries: new RateLimit({ perHour: 1000, perDay: 1000 }) }, writer: async () => slow ?? (breaks ? { ...tea, scenes: [] } : tea), door, log: () => {} });
  let local;
  before(() => new Promise((ok) => { server.listen(0, '127.0.0.1', () => { local = `http://127.0.0.1:${server.address().port}`; ok(); }); }));
  after(() => { server.close(); server.closeAllConnections(); rmSync(tmp, { recursive: true, force: true }); });
  const ask = (path, body, headers = {}) => fetch(`${local}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-reel-place': 'GB', ...headers }, body: JSON.stringify(body) });
  const signIn = async (email) => {
    assert.equal((await ask('/account/email', { email, check: 'token' })).status, 200);
    const mail = mails.findLast((one) => one.to === email), res = await ask('/account/in', { email, number: /^(\d{6}) is your/.exec(mail.subject)[1] });
    return res.headers.getSetCookie().find((line) => line.startsWith('pixelreel_account='))?.split(';')[0];
  };
  const subjects = (email) => mails.filter((one) => one.to === email).map((one) => one.subject.replace(/^\d{6}/, 'number'));
  const make = async (cookie) => { const { status } = await ask('/try', { about: 'tea' }, { cookie, 'x-reel-check': 'token' }); await server.written(); await reels.idle(); return status; };

  it('come as they join and as the last of a month\'s reels is written, and one that broke is not the last', async () => {
    const cookie = await signIn('jo@example.org');
    assert.deepEqual(subjects('jo@example.org'), ['number is your Pixel Reel number', "You're in. 2 free reels every month"]);
    assert.equal(await make(cookie), 200);
    breaks = true;
    assert.equal(await make(cookie), 200);
    breaks = false;
    assert.equal(subjects('jo@example.org').length, 2, 'the one that broke is theirs again');
    assert.equal(await make(cookie), 200);
    assert.deepEqual(subjects('jo@example.org').slice(2), ['You have made your 2 for this month']);
    assert.equal(await make(cookie), 429);
  });

  it('say a month\'s are all made only once none of theirs is still being made, as it may yet be given back', async (t) => {
    // two at once: the first written, "All 2 made" went, and the second failed, so one was left; it never went again that month (24 Dec 2026)
    const cookie = await signIn('two@example.org'), all = () => subjects('two@example.org').filter((one) => /^You have made/.test(one)).length;
    let end = null;
    t.after(() => end?.(tea));
    const begin = async () => { slow = new Promise((ok) => { end = ok; }); const reel = await (await ask('/try', { about: 'tea' }, { cookie, 'x-reel-check': 'token' })).json(); slow = null; return { ...reel, end }; };
    const second = await begin();
    assert.equal((await ask('/try', { about: 'tea' }, { cookie, 'x-reel-check': 'token' })).status, 200);
    for (let i = 0; i < 200 && ![...door.making.values()].some((one) => one.due); i++) await new Promise((ok) => { setTimeout(ok, 5); });   // until the first is written
    await reels.idle();
    assert.equal(all(), 0, 'one is still being made');
    second.end({ ...tea, scenes: [] });
    await server.written();
    assert.equal(all(), 0, 'and it failed, so one is left');
    // the next is written and cannot be heard, and the one after is stopped: both theirs again
    const { record: usual } = reels;
    reels.record = async () => { throw new Error('the voice broke'); };
    await make(cookie);
    reels.record = usual;
    const third = await begin();
    assert.equal((await fetch(`${local}/r/${third.id}`, { method: 'DELETE', headers: { origin: BASE, cookie, 'x-reel-key': third.key } })).status, 200);
    third.end(tea);
    await server.written();
    assert.equal(all(), 0);
    await make(cookie);
    assert.deepEqual([all(), door.making.size], [1, 0], 'and the last that can be watched is the one');
  });

  it('stop at one press of what is in them, by whoever has it, and only that', async () => {
    const cookie = await signIn('kim@example.org'), mail = mails.at(-1), url = /<([^>]+)>/.exec(mail.headers['List-Unsubscribe'])[1].replace(BASE, local);
    const wants = async () => (await (await fetch(`${local}/account`, { headers: { cookie } })).json()).emails;
    await ask('/account/emails', { news: true }, { cookie });
    assert.deepEqual(await wants(), { used: true, news: true });
    // looked at, as a mail scanner looks at every link: it goes to the page, and stops nothing
    const looked = await fetch(url, { redirect: 'manual' });
    assert.deepEqual([looked.status, looked.headers.get('location')], [303, `/stop#${new URL(url).searchParams.get('who')}`]);
    assert.deepEqual(await wants(), { used: true, news: true });
    // pressed in a mail program, which asks from no page and knows no cookie
    const pressed = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'List-Unsubscribe=One-Click' });
    assert.deepEqual([pressed.status, await pressed.json(), await wants()], [200, { stopped: true }, { used: false, news: false }]);
    assert.equal((await fetch(url, { method: 'POST' })).status, 200, 'and again');
    assert.equal((await fetch(`${local}/account/stop?who=${stopsOf('another secret', WHO)}`, { method: 'POST' })).status, 404);
    assert.equal((await fetch(`${local}/account/stop`, { method: 'POST' })).status, 404);
    await make(cookie); await make(cookie);
    assert.deepEqual(subjects('kim@example.org').length, 2, 'no more come');
    await ask('/account/close', {}, { cookie });
    assert.equal((await fetch(url, { method: 'POST' })).status, 404, 'an account closed is sent nothing');
  });
});

describe('the page an email\'s Stop these emails opens', () => {
  const door = { sitekey: 'k', ways: ['google'], signUp: true, free: FREE }, html = sitePage('stop', BASE, { door, values: { here: 'on' } });

  it('is there only with accounts, and nobody\'s to find', () => {
    assert.deepEqual([pagesAt(null)['/stop'], pagesAt(door)['/stop']], [undefined, 'stop']);
    assert.ok(!sitemapXml(BASE, door).includes('/stop<'));
    assert.doesNotMatch(html, /\{\{|undefined/);
  });

  // real life F20, 24 Dec 2026: an office's mail filter opens every link in an email, in a real browser, and stopped somebody's for them
  it('does nothing as it opens, but asks, and stops them at one press', async () => {
    await onPage(html, { address: '/stop#who.signed', answer: () => Response.json({ stopped: true }) }, async ({ $, document, asked }) => {
      await startStop();
      await settle();
      assert.deepEqual([asked, globalThis.location.hash], [[], ''], 'nothing asked of the service, and whose they are kept out of the address');
      assert.deepEqual([$('stop-title').textContent, $('stop-go').textContent, $('stop-go').hidden, $('stop-you').hidden], ['Stop our emails?', 'Stop them', false, true]);
      await $('stop-go').press();
      assert.deepEqual(asked, [['/account/stop?who=who.signed', null]]);
      assert.deepEqual([$('stop-title').textContent, $('stop-says').textContent, $('stop-go').hidden, $('stop-you').hidden, document.activeElement.id], [...STOP_SAYS.done, true, false, 'stop-you']);
    });
  });

  // an iPhone 6s, 7 or first SE, 24 Dec 2026: it said "Stopping your emails..." for ever, sent nothing, and a second press did nothing
  it('stops them on an iPhone that can go no further than iOS 15', async () => {
    const had = Object.getOwnPropertyDescriptor(AbortSignal, 'timeout');
    delete AbortSignal.timeout;
    try {
      await onPage(html, { address: '/stop#who.signed', answer: () => Response.json({ stopped: true }) }, async ({ $, asked }) => {
        await startStop();
        await $('stop-go').press();
        assert.deepEqual([asked.length, $('stop-title').textContent], [1, STOP_SAYS.done[0]]);
      });
    } finally {
      Object.defineProperty(AbortSignal, 'timeout', had);
    }
  });

  it('knows whose they are still, loaded again before the press', async () => {
    await onPage(html, { address: '/stop#who.signed', answer: () => Response.json({ stopped: true }) }, async ({ $, asked }) => {
      await startStop();
      globalThis.location.hash = '';
      await startStop();
      assert.equal($('stop-go').hidden, false);
      await $('stop-go').press();
      assert.equal(asked[0][0], '/account/stop?who=who.signed');
    });
  });

  it('says so where the link is not a good one, or there is no signal, and tries again at a press', async () => {
    let answer = () => { throw new TypeError('fetch failed'); };
    await onPage(html, { address: '/stop#who.signed', online: false, answer: () => answer() }, async ({ $ }) => {
      await startStop();
      await $('stop-go').press();
      assert.deepEqual([$('stop-title').textContent, $('stop-says').textContent, $('stop-go').textContent, $('stop-go').hidden, $('stop-you').hidden], [STOP_SAYS.not, 'You are not online. Check your internet, then try again.', STOP_SAYS.again, false, true]);
      answer = () => Response.json({ error: 'no' }, { status: 404 });
      await $('stop-go').press();
      assert.deepEqual([$('stop-title').textContent, $('stop-says').textContent, $('stop-go').hidden, $('stop-you').hidden], [...STOP_SAYS.gone, true, false]);
    });
    await onPage(html, { address: '/stop', answer: () => answer() }, async ({ $, asked }) => {
      await startStop();
      assert.deepEqual([$('stop-title').textContent, $('stop-go').hidden, $('stop-you').hidden, asked], [STOP_SAYS.gone[0], true, false, []], 'nor a key that could do nothing');
    });
  });
});
