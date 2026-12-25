// A reel written whose voice cannot be recorded, signed out and with a free account: what its page says, and whether the reel is given back
import { AS_LIVE, browserOf, closeAll, signIn, sleep, stand } from './kit.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[3], browser = await browserOf(), here = await stand(9750 + 3 * (Math.floor(Date.now() / 1000) % 40), { ...AS_LIVE, VOICE: 'never', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '50' }); mkdirSync(out, { recursive: true });
await Promise.all([['phone', false], ['laptop', true]].map(async ([size, inside]) => {
  const context = await browser.newContext({ viewport: size === 'phone' ? { width: 390, height: 844 } : { width: 1280, height: 800 }, isMobile: size === 'phone', hasTouch: size === 'phone', locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(), s = { url: here.url, page };
  await page.goto(here.url); await sleep(1200); if (inside) { await signIn(s, 'voice@example.org'); await sleep(1500); }
  const says = []; for (let n = 0; n < 2; n++) {
    await page.goto(here.url); await sleep(1300); await page.locator('#mynotes-box').fill(`why do ${n ? 'dogs' : 'cats'} purr when they sleep`); await sleep(300); await page.locator('#mynotes-make').click();
    let text = ''; for (let i = 0; i < 80 && !/did not use up|could not/i.test(text); i++) { await sleep(250); text = (await page.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' '); }
    await sleep(600); text = (await page.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' '); says.push(text.match(/Sorry, this reel.*?(?:one of your reels\.|$)/i)?.[0].slice(0, 170) ?? text.slice(0, 140)); await page.screenshot({ path: `${out}/lost-${size}-${n + 1}.png` });
  }
  await page.goto(here.url); await sleep(1500); const left = (await page.locator('main').innerText()).match(/\d+\sreels? left/)?.[0] ?? 'none said', asked = await page.locator('#account').evaluate((d) => d.open).catch(() => false);
  console.log(`LOST ${says.every((t) => /did not use up one of your reels/i.test(t)) && !asked && (!inside || /3\sreels/.test(left)) ? 'right' : 'WRONG'} ${size}, ${inside ? 'a free account' : 'no account, one reel a month'}: twice over "${says.join('" and "')}"; left ${left}; asked to sign in ${asked}`);
}));
await closeAll(); await here.stop(); process.exit(0);
