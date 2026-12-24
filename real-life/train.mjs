// One thumb on a train.
import { ask, finish, line, sleep, stand, story, PHONE, IPHONE } from './kit.mjs';
const [, out = 'out'] = process.argv.slice(2), only = process.env.ONLY?.split(',');
const LIVE = { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1', PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/month', PIXELREEL_REELS_PLAN_FREE: '3/month', PIXELREEL_TRIES_PER_HOUR: '5' };
const want = (name) => !only || only.includes(name);
const here = await stand(8800, LIVE);
let port = 9100;
const wire = async () => line(port++);
const tries = (l) => l.seen.filter((r) => r.method === 'POST' && r.path === '/try').map((r) => `${r.status ?? 'none'}${r.lost ? ' (answer lost)' : ''}`);

// The signal goes as Make it is pressed: the ask gets there, its answer does not, and the phone comes back on another network.
if (want('answer-lost')) {
  const l = await wire();
  await story('answer-lost', { who: 'Tia, one thumb on a train, her letter from the council typed in', out, url: here.url, context: { proxy: l.proxy } }, async (s) => {
    await s.step('Opens the front page', () => s.page.goto(here.url));
    await sleep(1500);
    l.onAsk((row) => { if (row.method === 'POST' && row.path === '/try') l.half(); });
    await s.step('Types her question and presses Make it as the train goes into a tunnel', () => ask(s.page, 'My council tax letter says I owe 214 pounds by Friday and I do not know why'));
    for (const t of [3, 8, 11]) await s.step(`In the tunnel, ${t} seconds`, async () => { await sleep(t === 3 ? 3000 : t === 8 ? 5000 : 3000); return s.look(); });
    l.onAsk(null);
    await s.step('Out of the tunnel, on another network', async () => { l.network(); await sleep(2500); return s.look(); });
    await s.step('What the service did with the press', async () => tries(l).join(', '));
    await s.step('Presses Make it again, as anybody would', async () => { await s.page.locator('#mynotes-make').click({ timeout: 5000 }); await sleep(5000); return s.look(); });
    await s.step('And the service', async () => tries(l).join(', '));
    await s.step('Looks in Your reels for the first one', async () => { await s.page.goto(`${here.url}/yours`); await sleep(1500); return `${(await s.page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 300)}`; });
    const last = tries(l).at(-1);
    s.end(/^200/.test(last) ? 'fine' : 'lost', `the second press got ${last}`);
  });
  await l.stop();
}

// The signal goes for eleven seconds while it is written, comes back as another network, then a phone call.
if (want('tunnel-and-call')) {
  const l = await wire();
  await story('tunnel-and-call', { who: 'Tia, on the same train, then her mum rings', out, url: here.url, context: { proxy: l.proxy } }, async (s) => {
    await s.step('Opens the front page', () => s.page.goto(here.url));
    await sleep(1200);
    await s.step('Asks', async () => { await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 20000 }); });
    await sleep(3000);
    await s.step('Writing it', () => s.look());
    await s.step('The tunnel: eleven seconds of nothing', async () => { l.hole(); await sleep(11000); return s.look(); });
    await s.step('Back, on another network', async () => { l.network(); await sleep(3000); return s.look(); });
    let wake;
    await s.step('Her mum rings: the call covers the screen', async () => { wake = await s.pocket(); }, { shot: false });
    await sleep(25000);
    await s.step('The call ends after 25 seconds', async () => { await wake(); await sleep(1500); return s.look(); });
    await s.step('Watches it', async () => { await s.page.waitForFunction(() => document.querySelector('.reel')?.className.includes('is-playing') || [...window.__playing].length || !document.querySelector('.reel-big')?.hidden, null, { timeout: 40000 }); if (await s.page.locator('#watch .reel-big').isVisible()) await s.page.locator('#watch .reel-big').click(); await sleep(6000); return s.look(); });
    await s.step('Another tunnel in the middle of watching: eleven seconds', async () => { l.hole(); await sleep(11000); return s.look(); });
    await s.step('Back, on another network', async () => { l.network(); await sleep(6000); return s.look(); });
    s.end('look', 'judged from the film');
  });
  await l.stop();
}
await finish(out);
await here.stop();
process.exit(0);
