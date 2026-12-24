// Inside an older Playwright box: the bar across the top at a phone's widths, on a first visit and for somebody with a reel. Is the site's name printed over the links beside it?
/* global document, localStorage, getComputedStyle */
import { createRequire } from 'node:module';
const { webkit, devices } = createRequire('/work/visit.mjs')('playwright'), [site, tag] = process.argv.slice(2), nap = (ms) => new Promise((r) => setTimeout(r, ms));
const how = () => { const el = document.querySelector('.top .logo span'), s = getComputedStyle(el), r = el.getBoundingClientRect(); return `tight ${document.querySelector('.top-in').dataset.tight ?? 'none'}, name is ${s.position} ${Math.round(r.width)}x${Math.round(r.height)} clip ${s.clipPath}`; };
const browser = await webkit.launch();
for (const [width, mine] of [[375, false], [375, true], [360, false], [390, true], [414, true]]) {
  const context = await browser.newContext({ ...devices['iPhone SE'], locale: 'en-GB', viewport: { width, height: 553 } }), page = await context.newPage();
  await context.addInitScript((has) => { try { localStorage.setItem('pixelreel-count', 'off'); if (has) localStorage.setItem('pixelreel-mine', JSON.stringify([{ id: 'aaaaaaaaaaaaaaaaaaaaaa', key: 'k', title: 'Why the sky is blue', at: Date.now() }])); } catch { /* nowhere */ } }, mine);
  try {
    await page.goto(site, { timeout: 12000 }); await nap(1500); const name = `${tag.split('-')[0]}-${width}-${mine ? 'has-a-reel' : 'first-visit'}`, clip = { x: 0, y: 0, width, height: 64 }, said = [await page.evaluate(how)];
    await page.screenshot({ path: `/out/${name}-1.png`, clip });
    await page.evaluate(() => { const el = document.querySelector('.top .logo span'); el.style.display = 'none'; void el.offsetWidth; el.style.display = ''; }); await nap(400); await page.screenshot({ path: `/out/${name}-2-drawn-again.png`, clip });
    console.log(`[barold ${tag} ${browser.version()}] ${width} ${mine ? 'has a reel' : 'first visit'}: ${said.join(' | ')}`);
  } catch (e) { console.log(`[barold ${tag}] ${width}: ${e.message.split('\n')[0]}`); }
  await context.close();
}
await browser.close();
