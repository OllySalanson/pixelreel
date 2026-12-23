// Presses things to try whose reels are kept ready, one visitor after another, and brings back what they were given:
// the reel, its recordings, and how long each took from the press of Make it to its voice being there.
import { writeFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const [site, out] = process.argv.slice(2);
const ASKED = {
  queue: 'Why is the other queue always faster?', prices: 'Why do prices end in 99?', jams: 'Why do traffic jams come from nowhere?', forget: 'Why do you walk in and forget why?',
  alarm: 'How did people wake before alarm clocks?', brainfreeze: 'Why does ice cream give you brain freeze?', plane: 'How does a plane stay up?', toast: 'Why does toast land butter side down?',
  yawn: 'Why is yawning catching?', offon: 'Why does turning it off and on again work?', goose: 'Why does music give you goosebumps?', shop: 'How do supermarkets get you to buy more?'
};
const browser = await chromium.launch();
// only those the site says are kept ready, so nothing new is ever made
{
  const page = await browser.newPage();
  await page.goto(site);
  const { ready } = await page.evaluate(async () => (await fetch('/try?ready', { cache: 'no-store' })).json());
  console.log('kept ready:', ready?.length);
  for (const [name, words] of Object.entries(ASKED)) if (!ready?.includes(words)) { console.log(name, 'is not kept'); delete ASKED[name]; }
  await page.close();
}
await Promise.all(Object.entries(ASKED).map(async ([name, words]) => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  try {
    await page.goto(site, { waitUntil: 'load' });
    await page.evaluate((said) => [...document.querySelectorAll('[data-try-note]')].find((one) => one.textContent.trim() === said).click(), words);
    await page.waitForTimeout(600);
    const from = Date.now();
    await page.click('#mynotes-make');
    await page.waitForURL(/\/r\//, { timeout: 20000 });
    const id = new URL(page.url()).pathname.split('/')[2];
    const play = await page.evaluate(async (one) => (await fetch(`/r/${one}/play.json`, { cache: 'no-store' })).json(), id);
    console.log(name, play.state, `${Date.now() - from} ms`, play.reel?.title, play.reel?.scenes?.length, 'scenes', play.clips?.length, 'clips');
    if (play.state !== 'ready') return;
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
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${out}/${name}/page.png` });
  } catch (fault) {
    console.log(name, 'failed:', fault.message.split('\n')[0]);
    await page.screenshot({ path: `${out}/${name}-failed.png` }).catch(() => {});
  }
}));
await browser.close();
