// visit-howhears.mjs: How it works, with somebody who wants to hear who will read theirs, and what more reels cost. Pictures and a line for each.
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
const say = (what, words) => console.log(`HOWHEARS ${what}: ${words}`), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
for (const [name, engine] of [['chromium', chromium], ['webkit', webkit]]) { const c = await engine.launch(name === 'chromium' ? { args: ['--autoplay-policy=no-user-gesture-required'] } : {});
  for (const [w, h] of [[390, 664], [320, 568], [1280, 800], [844, 390]]) for (const country of w === 390 ? ['GB', 'US', 'BR'] : ['GB']) {
    const context = await c.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', baseURL: site, serviceWorkers: 'block', hasTouch: w < 900 }); await context.route(/google|doubleclick/, (r) => r.abort());
    await context.addInitScript((country) => { localStorage.setItem('pixelreel-count', 'off'); localStorage.setItem('pixelreel-place', country); }, country);
    const page = await context.newPage(), asked = []; page.on('request', (r) => { if (/voice-|site-peter|pension-letter/.test(r.url())) asked.push(new URL(r.url()).pathname); }); page.on('pageerror', (e) => say(`${name} ${w} error`, e.message));
    await page.goto('/how', { waitUntil: 'load' }); await wait(900); const at = `${name} ${w}x${h} ${country}`;
    say(`${at} cost`, await page.evaluate(() => { const room = document.getElementById('cost') ?? document.querySelector('[id="cost-title"]').closest('section'); return room.innerText.replace(/\s+/g, ' '); }));
    say(`${at} sideways`, await page.evaluate(() => document.documentElement.scrollWidth - innerWidth));
    if (country !== 'GB') { await page.locator('#cost').scrollIntoViewIfNeeded().catch(() => {}); await page.screenshot({ path: `${out}/${name}-${w}-${country}-cost.jpg`, type: 'jpeg', quality: 60, scale: 'css' }); await context.close(); continue; }
    await page.goto('/how#questions', { waitUntil: 'load' }); await wait(900); await page.evaluate(() => { location.hash = '#cost'; }); await wait(500); await page.evaluate(() => { location.hash = '#questions'; }); await wait(700);
    say(`${at} board`, await page.evaluate(() => { const b = document.getElementById('questions'), r = b.getBoundingClientRect(), last = [...b.querySelectorAll('li')].at(-1).getBoundingClientRect(), bar = document.querySelector('header')?.getBoundingClientRect(); return `top ${Math.round(r.top)}, last row ends ${Math.round(last.bottom)} of ${innerHeight}, bar to ${Math.round(bar?.bottom ?? 0)}`; }));
    const key = page.locator('[data-hear-mine]'); if (!await key.count()) { say(`${at} key`, await page.locator('#peter-title').locator('xpath=ancestor::section').innerText()); await context.close(); continue; }
    await key.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${out}/${name}-${w}-voice.jpg`, type: 'jpeg', quality: 60, scale: 'css' }); asked.length = 0;
    say(`${at} key`, `"${(await key.innerText()).trim()}" ${await key.getAttribute('data-hear')} ${JSON.stringify(await key.boundingBox())}`); await key.click(); await wait(1500);
    say(`${at} pressed`, `"${(await key.innerText()).trim()}" pressed ${await key.getAttribute('aria-pressed')} asked ${[...new Set(asked)].join(' ')}`); await key.click(); await wait(300);
    await page.locator('.floor-voices summary').click(); await wait(400); const other = page.locator('#voices li.voice:not(:has(input:checked)):visible').first(), who = await other.locator('.voice-name').innerText(); await other.locator('label, input').last().click({ force: true }); await wait(400); asked.length = 0;
    say(`${at} chose ${who}`, `key "${(await key.innerText()).trim()}" ${await key.getAttribute('data-hear')} | the card's ${await other.locator('[data-hear]').getAttribute('data-hear')}`); await key.click(); await wait(1500); say(`${at} then`, `asked ${[...new Set(asked)].join(' ')}`);
    await page.locator('#cost').scrollIntoViewIfNeeded().catch(() => {}); await page.screenshot({ path: `${out}/${name}-${w}-cost.jpg`, type: 'jpeg', quality: 60, scale: 'css' }); await context.close(); }
  await c.close(); }
process.exit(0);
