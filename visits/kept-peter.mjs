// Brings back five of the reels kept ready, in Peter's voice, which they are kept in: nothing new is ever made or read out.
import { writeFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const [site, out] = process.argv.slice(2);
const ASKED = { shop: 'How do supermarkets get you to buy more?' };
const browser = await chromium.launch();
const first = await browser.newPage();
await first.goto(site);
const { ready } = await first.evaluate(async () => (await fetch('/try?ready', { cache: 'no-store' })).json());
await first.close();
console.log('kept ready:', ready.length);
for (const [name, words] of Object.entries(ASKED)) {
  if (!ready.includes(words)) { console.log(name, 'is not kept ready'); continue; }
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); localStorage.setItem('pixelreel-voice', '{"narrator":"peter"}'); });
  const page = await context.newPage();
  // a press that is not for this kept reel in Peter's voice never leaves the page
  await page.route((url) => url.pathname === '/try', (route) => {
    const asked = route.request();
    if (asked.method() !== 'POST') return route.continue();
    const body = asked.postData() ?? '';
    const good = body.includes(words) && /"narrator":"peter"/.test(body);
    if (!good) console.log(name, 'STOPPED', body.slice(0, 200));
    return good ? route.continue() : route.abort();
  });
  try {
    await page.goto(site, { waitUntil: 'load' });
    // the page only plays one that is on show: the arrow brings the others round, a few at a time
    const one = page.locator('button[data-try-note]').filter({ hasText: words });
    for (let go = 0; go < 30 && !(await one.isVisible()); go++) { await page.click('#mynotes-turn'); await page.waitForTimeout(250); }
    await one.click({ timeout: 5000 });
    await page.waitForURL(/\/r\//, { timeout: 25000 });
    const id = new URL(page.url()).pathname.split('/')[2];
    const play = await page.evaluate(async (one) => (await fetch(`/r/${one}/play.json`, { cache: 'no-store' })).json(), id);
    console.log(name, play.state, play.reel?.title, play.reel?.scenes?.length, 'scenes', play.clips?.length, 'clips');
    if (play.state !== 'ready') continue;
    await mkdir(`${out}/${name}/audio`, { recursive: true });
    const clips = [];
    for (const clip of play.clips) {
      const url = new URL(clip.url ?? clip.file, site), file = url.pathname.split('/').pop();
      const bytes = await page.evaluate(async (at) => { const all = new Uint8Array(await (await fetch(at)).arrayBuffer()); let said = ''; for (const one of all) said += String.fromCharCode(one); return btoa(said); }, url.pathname);
      await writeFile(`${out}/${name}/audio/${file}`, Buffer.from(bytes, 'base64'));
      clips.push({ ...clip, file, url: undefined });
    }
    await writeFile(`${out}/${name}/play.json`, JSON.stringify(play, null, 1));
    await writeFile(`${out}/${name}/clips.json`, JSON.stringify(clips, null, 1));
  } catch (fault) {
    console.log(name, 'failed:', fault.message.split('\n')[0]);
    await page.screenshot({ path: `${out}/${name}-failed.png` }).catch(() => {});
  }
  await context.close();
}
await browser.close();
