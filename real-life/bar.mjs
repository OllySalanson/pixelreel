// The top bar, for somebody who has made a reel: does the site's name run over the links beside it? Today's Safari, Chrome and Firefox, at every width a phone comes in.
import { AS_LIVE, chromium, devices, firefox, madeReel, sleep, stand, webkit } from './kit.mjs'; import { mkdirSync } from 'node:fs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '90/month', PIXELREEL_REELS_PER_CONNECTION: '500' }), sent = await madeReel(here.url, 'Why is the sky blue'); mkdirSync(out, { recursive: true });
const over = () => { const box = (el) => { const r = document.createRange(); r.selectNodeContents(el); return el && getComputedStyle(el).visibility !== 'hidden' && el.getClientRects().length ? r.getBoundingClientRect() : null; }, name = document.querySelector('.top .logo span'), n = name && box(name), links = [...document.querySelectorAll('.top a:not(.logo)')].filter((e) => e.getClientRects().length); const hit = n && n.width > 2 && links.find((l) => box(l) && box(l).left < n.right - 1 && box(l).right > n.left); return `${hit ? `OVER "${hit.innerText.trim()}" by ${Math.round(n.right - box(hit).left)}` : 'clear'}, tight ${document.querySelector('.top-in').dataset.tight ?? 'none'}`; };
await Promise.all([['safari', webkit, devices['iPhone 13']], ['chrome', chromium, devices['Pixel 5']], ['firefox', firefox, {}]].map(async ([name, engine, device]) => {
  const browser = await engine.launch(); const { defaultBrowserType, ...d } = device;
  for (const width of [320, 344, 360, 375, 384, 390, 393, 402, 412, 430, 440]) {
    const context = await browser.newContext({ ...d, viewport: { width, height: 667 }, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(), said = []; await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* nowhere */ } });
    await page.goto(here.url); await sleep(900); said.push(`first visit ${await page.evaluate(over)}`);
    await page.goto(sent.url); await sleep(1300); said.push(`sent reel ${await page.evaluate(over)}`); await page.evaluate(() => scrollTo(0, 600)); await sleep(900); said.push(`lower down ${await page.evaluate(over)}`);
    await page.evaluate(([id, key]) => localStorage.setItem('pixelreel-mine', JSON.stringify([{ id, key, title: 'Why the sky is blue', at: Date.now() }])), [sent.id, sent.key]); await page.goto(`${here.url}/?a`); await sleep(1300); said.push(`has a reel ${await page.evaluate(over)}`);
    if (said.some((x) => /OVER/.test(x)) || width === 375) await page.screenshot({ path: `${out}/${name}-${width}.png`, clip: { x: 0, y: 0, width, height: 120 } });
    console.log(`[bar ${name}] ${width}: ${said.join(' | ')}`); await context.close();
  }
  await browser.close();
}));
await here.stop(); process.exit(0);
