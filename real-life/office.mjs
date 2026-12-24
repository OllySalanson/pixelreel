// The office's web filter answers in our place; a phone whose clock is put right in the middle of a reel; a phone passed round the table.
import { ask, AS_LIVE, finish, IPHONE, LAPTOP, madeReel, PHONE, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url);
const BLOCKED = '<!doctype html><html><head><title>Access denied</title></head><body><h1>This has been blocked by your organisation</h1><p>Category: Streaming media. Ticket 48213.</p></body></html>';
const blocked = (status) => (route) => route.fulfill({ status, contentType: 'text/html', body: BLOCKED });
const at = (s) => s.page.evaluate(() => { const r = document.querySelector('#watch .reel'); return `${location.pathname.replace(/\/r\/.*/, '/r/<id>')} ${r?.className ?? ''} ${r?.querySelector('.reel-time')?.innerText ?? ''} "${(r?.querySelector('.reel-words')?.innerText ?? '').slice(0, 80)}" says "${[...document.querySelectorAll('[role=status], [role=alert], .mynotes-says, .reel-note, .reel-said')].map((e) => e.innerText?.trim()).filter(Boolean).join(' / ').slice(0, 240)}" sounds ${[...(window.__playing ?? [])].filter((a) => !a.paused).length}`; });
const play = async (s) => { await s.page.goto(made.url); await sleep(1200); await s.page.locator('#watch .reel-big').click(); await sleep(3000); };
const jumping = (context) => context.addInitScript(() => { if (window !== window.top) return; const Real = Date; window.__jump = Number(sessionStorage.getItem('jump') ?? 0); window.Date = class Date extends Real { constructor(...g) { if (g.length) super(...g); else super(Real.now() + window.__jump); } static now() { return Real.now() + window.__jump; } }; });
const jump = (s, ms) => s.page.evaluate((by) => { window.__jump += by; sessionStorage.setItem('jump', window.__jump); return new Date().toISOString(); }, ms);
const H = 3_600_000;
await together(
  ...[403, 200].map((status) => () => story(`office-blocks-asking-${status}`, { who: `Tariq at his desk: the office filter answers the press itself, with its own page (${status})`, out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    await s.step('Opens the front page', async () => { await s.page.goto(here.url); await sleep(1000); await s.page.route((u) => u.pathname === '/try' && !u.search, (route) => (route.request().method() === 'POST' ? blocked(status)(route) : route.continue())); return at(s); });
    await s.step('Presses Make it', async () => { await ask(s.page, 'What does our new expenses policy change for me'); await sleep(4000); return `${await at(s)} box "${await s.page.locator('.mynotes textarea').first().inputValue()}"`; });
    s.end('look', 'what it tells him');
  })),
  ...[403, 200].map((status) => () => story(`office-blocks-sound-${status}`, { who: `Tariq again: sound files are blocked (${status})`, out, url: here.url, device: LAPTOP }, async (s) => {
    await s.page.route(/\.mp3/, blocked(status));
    await s.step('Plays a reel', async () => { await play(s); return at(s); });
    await s.step('Six seconds on', async () => { await sleep(6000); return at(s); });
    await s.step('Twelve seconds on', async () => { await sleep(6000); return at(s); });
    s.end('look', 'whether it plays on, and says why there is no voice');
  })),
  () => story('office-blocks-the-reel', { who: 'Tariq: the page comes, what is in the reel is blocked', out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    await s.page.route(/play\.json|reel\.json/, blocked(403));
    await s.step('Opens it', async () => { await s.page.goto(made.url); await sleep(6000); return at(s); });
    s.end('look', 'what it says');
  }),
  ...[['forward', 3 * H], ['back', -3 * H]].map(([way, by]) => () => story(`clock-put-right-${way}-playing`, { who: `Ana's plane has landed, and her phone puts its clock ${way} three hours in the middle of a reel`, out, url: here.url, film: false, setup: jumping }, async (s) => {
    await s.step('It plays', async () => { await play(s); return at(s); });
    await s.step('The clock changes', async () => { await jump(s, by); await sleep(1500); return at(s); });
    await s.step('Ten seconds on', async () => { await sleep(10000); return at(s); });
    await s.step('Pauses, and plays again', async () => { await s.page.keyboard.press('Space'); await sleep(800); const a = await at(s); await s.page.keyboard.press('Space'); await sleep(2500); return `${a} || ${await at(s)}`; });
    s.end('look', 'whether it goes on');
  })),
  ...[['forward', 3 * H], ['back', -3 * H]].map(([way, by]) => () => story(`clock-put-right-${way}-making`, { who: `The same, as it is being made (${way})`, out, url: here.url, film: false, setup: jumping }, async (s) => {
    await s.step('Asks', async () => { await s.page.goto(here.url); await sleep(1000); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); await sleep(2500); return at(s); });
    await s.step('The clock changes', async () => { await jump(s, by); await sleep(1500); return at(s); });
    await s.step('It comes', async () => { await s.until(() => /big-shown|is-playing/.test(document.querySelector('#watch .reel')?.className ?? ''), null, 45000); await sleep(2500); return at(s); });
    await s.step('Your reels', async () => { await s.page.goto(`${here.url}/yours`); await sleep(1000); return s.page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 200)); });
    s.end('look', 'whether it comes, and says true things');
  })),
  ...[['android', PHONE, 'chromium'], ['iphone', IPHONE, 'webkit']].map(([name, device, browser]) => () => story(`passed-round-the-table-${name}`, { who: `A phone handed across the table and turned round, four times (${name})`, out, url: here.url, device, browser }, async (s) => {
    const size = () => s.page.evaluate(() => { const b = document.querySelector('#watch canvas').getBoundingClientRect(); return `${innerWidth}x${innerHeight}: picture ${Math.round(b.width)}x${Math.round(b.height)} from ${Math.round(b.top)}`; });
    await s.step('Plays', async () => { await play(s); return `${await size()} ${await at(s)}`; });
    const { width, height } = device.viewport;
    for (const [i, turn] of ['to its side', 'upright, the other way up', 'to its other side', 'upright'].entries()) await s.step(`Turned ${turn}`, async () => { await s.page.setViewportSize(i % 2 ? { width, height } : { width: height, height: width }); await sleep(1800); return `${await size()} ${await at(s)}`; });
    s.end('look', 'whether it plays on, and fits each time');
  }))
);
await finish(out); await here.stop(); process.exit(0);
