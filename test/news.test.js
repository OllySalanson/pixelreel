import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { liveSide, main, newsOf } from '../scripts/news.mjs';
import { Accounts, emailOf } from '../service/accounts.mjs';
import { MemoryDb } from '../service/db.mjs';
import { stopsOf } from '../service/letters.mjs';

const BASE = 'https://reels.example', SECRET = 'a pretend secret, long enough to sign with', WORDS = `# Reels now have music\n\nPick a tune,\nor none at all.\n\n[Hear one](${BASE}/how)\n`;

describe('the email about something new', () => {
  const folder = mkdtempSync(join(tmpdir(), 'pixelreel-news-test-')), file = join(folder, 'music.md');
  writeFileSync(file, WORDS);
  after(() => rmSync(folder, { recursive: true, force: true }));

  /** Three who asked, one who did not, one whose address nobody has checked, and one who has closed their account since. */
  async function people() {
    const db = new MemoryDb(), accounts = new Accounts({ db }), sent = [], said = [];
    const enter = (address, news = true) => accounts.signIn(emailOf(address), 'email', { news });
    const jo = await enter('jo@example.org'), closed = await enter('gone@example.org');
    await enter('kim@example.org');
    await enter('sam@example.org');
    await enter('quiet@example.org', false);
    await accounts.close(closed.id);
    await db.create(`accounts/${'u'.repeat(32)}`, { email: 'unproved@example.org', unchecked: { company: 'facebook' }, news: '2027-01-01' });
    let fails = () => false;
    const mail = async (message) => { if (fails(message)) throw Object.assign(new Error('Resend did not answer'), { unsent: true }); sent.push(message); };
    const run = (...args) => main(args, { side: async () => ({ baseUrl: BASE, from: 'Pixel Reel <hello@reels.example>', secret: SECRET, key: 'pretend', db }), mail, gap: 0, out: (line) => said.push(line) });
    return { db, accounts, jo, sent, said, run, failing: (when) => { fails = when; } };
  }
  const to = (sent) => sent.map((one) => one.to).sort();

  it('sends nothing by itself: it shows the email and says how many would get it, and nobody\'s address', async () => {
    const { sent, said, run } = await people();
    assert.equal(await run(file), 0);
    assert.deepEqual(sent, []);
    assert.match(said[0], /^Subject: Reels now have music\n\nReels now have music\n\nPick a tune, or none at all\.\n\nHear one:\nhttps:\/\/reels\.example\/how\?mail=news\n/);
    assert.match(said[0], /Nothing is sent\. 3 asked for new things and have not had this one\. To send it: .* --send 3$/);
    assert.doesNotMatch(said.join(), /example\.org/);
  });

  it('goes to one address to look at, and is not counted as had by whoever that is', async () => {
    const { sent, said, run } = await people();
    assert.equal(await run(file, '--to', 'jo@example.org'), 0);
    assert.deepEqual(to(sent), ['jo@example.org']);
    await run(file);
    assert.match(said.at(-1), /3 asked/);
    assert.ok(!('tag' in sent[0]) || sent[0].tag === null, 'nor counted as one sent');
  });

  it('goes only to those who asked, at an address that is checked, each once, with a way to stop them', async () => {
    const { db, jo, sent, said, run } = await people();
    for (const wrong of [['--send'], ['--send', '4']]) assert.equal(await run(file, ...wrong), 1);
    assert.deepEqual([sent, said.at(-1)], [[], 'Nothing is sent. 3 would get it, not 4: --send 3'], 'it must be told how many');
    assert.equal(await run(file, '--send', '3'), 0);
    assert.deepEqual(to(sent), ['jo@example.org', 'kim@example.org', 'sam@example.org']);
    const hers = sent.find((one) => one.to === 'jo@example.org');
    assert.equal(hers.headers['List-Unsubscribe'], `<${BASE}/account/stop?who=${stopsOf(SECRET, jo.id)}>`);
    assert.match(hers.text, /You asked for emails about new things\.\nStop these emails: /);
    assert.equal(said.at(-1), '3 sent. That is everybody who asked.');
    await new Promise((ok) => setImmediate(ok));
    assert.equal((await db.having('numbers', 'day', null))[0].data.mail_news_sent, 3, 'counted for the owner\'s page');
    assert.equal(await run(file, '--send', '3'), 1);
    assert.equal(sent.length, 3, 'nobody has it twice');
  });

  it('goes on another day with whoever is left, where the day\'s emails ran out or one could not go', async () => {
    const { db, sent, said, run, failing } = await people();
    failing((message) => message.to === 'kim@example.org');
    assert.equal(await run(file, '--send', '3'), 1);
    assert.equal(said.at(-1), '2 sent. 1 are still to have it: run it again tomorrow, with --send 1.');
    failing(() => false);
    const today = new Date().toISOString().slice(0, 10), { data } = await db.get(`days/${today}`);
    await db.put(`days/${today}`, { ...data, mails: 60 });
    assert.equal(await run(file, '--send', '1'), 1);
    assert.equal(sent.length, 2, 'the rest of the day\'s are kept for signing in and what matters more');
    await db.put(`days/${today}`, { ...data, mails: 0 });
    assert.equal(await run(file, '--send', '1'), 0);
    assert.deepEqual(to(sent), ['jo@example.org', 'kim@example.org', 'sam@example.org']);
  });

  it('says what is wrong with its words, or its name, and sends nothing', async () => {
    assert.deepEqual(newsOf(WORDS, BASE), { title: 'Reels now have music', lines: ['Pick a tune, or none at all.'], button: { words: 'Hear one', to: `${BASE}/how` } });
    for (const [wrong, why] of [['Hello', /begin with its title/], ['# Hello\n\nWords', /end with its button/], [`# Hello\n\n[Go](${BASE}/how)`, /1 to 4 short lines/], ['# Hello\n\nWords\n\n[Go](https://elsewhere.example/)', /must lead to/], [`# ${'long '.repeat(13)}\n\nWords\n\n[Go](${BASE}/)`, /letters long/]]) assert.throws(() => newsOf(wrong, BASE), why);
    const { sent, said, run } = await people(), bad = join(folder, 'My news.md');
    writeFileSync(bad, WORDS);
    assert.deepEqual([await run(), await run(bad), await run(file, '--to', 'nobody'), sent], [1, 1, 1, []]);
    assert.match(said[1], /name its file/);
  });

  it('reads the live service\'s settings and two of its secrets, and stops where accounts are off', () => {
    const service = (env) => JSON.stringify({ metadata: {}, spec: { template: { metadata: {}, spec: { containers: [{ env: Object.entries(env).map(([name, value]) => (value.startsWith('secret ') ? { name, valueFrom: { secretKeyRef: { name: value.slice(7), key: 'latest' } } } : { name, value })) }] } } } });
    const asked = [], live = { PIXELREEL_DOOR: '1', PIXELREEL_URL: BASE, PIXELREEL_SIGN_IN_FROM: 'a@reels.example', PIXELREEL_SELLER_EMAIL: 'hello@reels.example', PIXELREEL_FIRESTORE_PROJECT: 'pretend-project', PIXELREEL_DOOR_SECRET: 'secret the-door', PIXELREEL_RESEND_KEY: 'secret the-key', PIXELREEL_CLAUDE_KEY: 'secret not-asked' };
    const gcloud = (env) => (args) => { asked.push(args.at(-1)); return args[0] === 'run' ? service(env) : `${args.at(-1).slice(9)}!\n`; };
    const { baseUrl, replyTo, secret, key, perDay, db } = liveSide({ gcloud: gcloud(live) });
    assert.deepEqual([perDay, liveSide({ gcloud: gcloud({ ...live, PIXELREEL_MAILS_A_DAY: '1000' }) }).perDay], [undefined, 1000], 'as many a day as the service may send: it kept to 60 of 100 on a bigger plan');
    asked.length = 0; liveSide({ gcloud: gcloud(live) });
    assert.deepEqual([baseUrl, replyTo, secret, key, String(db)], [BASE, 'hello@reels.example', 'the-door!', 'the-key!', 'Firestore pretend-project pixelreel']);
    assert.deepEqual(asked.filter((one) => one.startsWith('--secret')), ['--secret=the-door', '--secret=the-key']);
    assert.throws(() => liveSide({ gcloud: gcloud({}) }), /accounts are switched off/);
  });
});
