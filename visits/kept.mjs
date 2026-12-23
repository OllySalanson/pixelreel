// Presses things to try whose reels are kept ready, one visitor after another, and brings back what they were given:
// the reel, its recordings, and how long each took from the press of Make it to its voice being there.
import { writeFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const [site, out] = process.argv.slice(2);
const ASKED = {
  cats: 'Why do cats knead blankets?', songs: 'Why do songs get stuck in your head?', quiet: 'How does noise-cancelling work?',
  jams: 'Why do traffic jams come from nowhere?', moon: 'Why does the Moon follow your car?'
};
const browser = await chromium.launch();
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
