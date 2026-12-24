// The mend for the lost answer, tried by five people who do not do quite what the page hopes: one gives up and goes to Your reels,
// one has no account, one loads the page again first, one changes a word, one sent a photo.
import { ask, AS_LIVE, finish, line, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, AS_LIVE);
const left = (s) => s.page.evaluate(async () => { const a = await (await fetch('/account', { cache: 'no-store' })).json(); return `${a.left} of ${a.most} left`; });
const shelf = async (s) => { await s.page.goto(`${here.url}/yours`); await sleep(2500); return s.page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 260)); };
const pressAgain = (s) => async () => { await s.page.locator('#mynotes-make').click({ timeout: 5000 }); await s.page.waitForURL(/\/r\//, { timeout: 15000 }).catch(() => {}); await sleep(2000); return s.look(); };
const WORDS = 'My council tax letter says I owe 214 pounds by Friday and I do not know why';
const tale = (name, who, port, { account = true, then, first }) => async () => {
  const l = await line(port);
  await story(name, { who, out, url: here.url, context: { proxy: l.proxy }, film: name === 'gives-up' }, async (s) => {
    if (account) { await s.step('Signs in', () => signIn(s, `${name}@example.org`)); await sleep(1000); } else await s.step('Opens the front page', async () => { await s.page.goto(here.url); await sleep(2000); });
    const before = await s.step('How many there are', () => left(s));
    l.onAsk((row) => { if (row.method === 'POST' && row.path === '/try') l.half(); });
    await s.step('Presses Make it, and the answer is lost', () => (first ? first(s) : ask(s.page, WORDS)));
    await s.step('Eleven seconds of tunnel', () => sleep(11000)); l.onAsk(null);
    await s.step('Out, on another network', async () => { l.network(); await sleep(2500); return (await s.look()).says; });
    await then(s);
    const after = await s.step('How many there are now', () => left(s));
    const kept = await s.step('Your reels', () => shelf(s));
    const spent = Number(before.split(' ')[0]) - Number(after.split(' ')[0]), had = (kept.match(/ Delete /g) ?? []).length;
    s.end(spent > had ? 'lost' : 'fine', `${before}, then ${after}; ${had} in Your reels; asked ${l.seen.filter((r) => r.method === 'POST' && r.path === '/try').length} times`);
  });
  await l.stop();
};
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAS0lEQVR42u3PQQkAAAgEsItjPfuHMYb4FAYrsKR9LQICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIClwUKqm6Hw0Z0iAAAAABJRU5ErkJggg==', 'base64');
await together(
  tale('gives-up', 'Tia gives up on it, and looks in Your reels at home that night', 9111, { then: async (s) => { await s.step('Closes it. At home, opens the site again', async () => { await s.page.goto('about:blank'); await sleep(500); await s.page.goto(here.url); await sleep(2500); return s.look(); }); } }),
  tale('no-account', 'Tia\'s brother, who has no account', 9112, { account: false, then: async (s) => { await s.step('Tries again', pressAgain(s)); } }),
  tale('loads-again', 'Marcus, who loads the page again before pressing', 9113, { then: async (s) => { await s.step('Loads the page again', async () => { await s.page.reload(); await sleep(2500); return s.page.evaluate(() => `in the box: "${document.querySelector('.mynotes textarea').value}"`); }); await s.step('Tries again', async () => { if (!(await s.page.locator('.mynotes textarea').first().inputValue())) await ask(s.page, WORDS); else await s.page.locator('#mynotes-make').click(); await s.page.waitForURL(/\/r\//, { timeout: 15000 }).catch(() => {}); await sleep(2000); return s.look(); }); } }),
  tale('changes-a-word', 'Bea, who puts a comma in, as people do when a thing has not worked', 9114, { then: async (s) => { await s.step('Adds a full stop, and tries again', async () => { await s.page.locator('.mynotes textarea').first().fill(`${WORDS}.`); return pressAgain(s)(); }); } }),
  tale('a-photo', 'Ken, who sent a photo of a letter', 9115, { first: async (s) => { await s.page.locator('.mynotes input[type=file]').first().setInputFiles({ name: 'letter.png', mimeType: 'image/png', buffer: png }); await sleep(1500); await s.page.locator('#mynotes-make').click(); }, then: async (s) => { await s.step('Tries again', pressAgain(s)); } })
);
await finish(out); await here.stop(); process.exit(0);
