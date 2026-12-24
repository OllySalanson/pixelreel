// The line does not break: it goes quiet. What was sent got there, and nothing comes back, as when a phone's mast forgets a call. What does the page say, second by second, after each press?
import { ask, AS_LIVE, finish, line, LAPTOP, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const says = (page) => page.evaluate(() => { const d = document.querySelector('dialog[open]'); return `${location.pathname.replace(/^\/r\/.+/, '/r/<id>')} "${[...document.querySelectorAll('[role=status], [role=alert]')].filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()).filter(Boolean).join(' | ').slice(0, 130)}" ${d ? 'panel open' : ''} off: ${[...document.querySelectorAll('button[disabled], button[aria-disabled=true]')].filter((b) => b.getClientRects().length).map((b) => b.innerText.trim() || b.getAttribute('aria-label')).join(', ').slice(0, 60)}`; });
const tale = (name, who, port, path, press, { account = true } = {}) => async () => {
  const l = await line(port);
  await story(name, { who, out, url: here.url, device: PHONE, context: { proxy: l.proxy }, film: name === 'quiet-make' }, async (s) => {
    if (account) { await s.step('Signs in', () => signIn(s, `${name}@example.org`)); await sleep(800); } else { await s.page.goto(here.url); await sleep(1500); }
    const began = [0]; l.onAsk((row) => { if (row.method === 'POST' && row.path.startsWith(path)) { l.half(); began[0] = Date.now(); } });
    await s.step('Presses, and the line goes quiet', () => press(s));
    for (const at of [5, 15, 30, 45, 60]) await s.step(`${at} seconds after`, async () => { await sleep(Math.max(0, (began[0] || Date.now()) + at * 1000 - Date.now())); return says(s.page); });
    l.onAsk(null); l.back();
    await s.step('Loads the page again', async () => { await s.page.reload(); await sleep(3500); return says(s.page); });
    s.end('look', 'how long it waits, and what it says');
  });
  await l.stop();
};
await together(
  tale('quiet-make', 'Tia presses Make it', 9131, '/try', (s) => ask(s.page, 'My council tax letter says I owe 214 pounds by Friday')),
  tale('quiet-pay', 'Mum presses Pay', 9132, '/account/plan', async (s) => { await s.page.goto(`${here.url}/plans`); await sleep(1200); await s.page.locator('button:has-text("Choose Small")').click(); await sleep(500); await s.page.locator('#till-go').click(); }),
  tale('quiet-sign-in', 'Norman asks for a number by email', 9133, '/account/', async (s) => { await s.page.locator('.top-account:visible').first().click(); await sleep(800); await s.page.locator('dialog[open] input[type=email]').fill('norman.made.up@fastmail.com'); await s.page.locator('dialog[open] button:has-text("Email me a number")').click(); }, { account: false }),
  tale('quiet-ready', 'Leah taps a ready question', 9134, '/try', async (s) => { await s.page.goto(here.url); await sleep(1200); await s.page.locator('button[data-try-note]').first().click(); }, { account: false })
);
await finish(out); await here.stop(); process.exit(0);
