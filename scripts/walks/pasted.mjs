// Does a real paste always arrive in the box? A phone alone, many times over; then a phone and a laptop in step, which share one clipboard. Each says what the clipboard held as it was pasted.
import { AS_LIVE, browserOf, closeAll, sleep, stand } from './kit.mjs';
const here = await stand(9720, { ...AS_LIVE }), root = here.url.replace(/\/$/, ''), browser = await browserOf();
const letter = ['Dear parents and carers,', 'Year 4 will visit the Roman museum on Tuesday 12 January. The coach leaves at 9.15am and is back by 3pm.', 'Please send a packed lunch and a coat. The cost is £8, and it can be paid at the office.', 'Yours sincerely,', 'The school office'].join('\n\n');
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, LAPTOP = { viewport: { width: 1280, height: 800 } }, n = {};
const once = async (size, kind, wait) => { const context = await browser.newContext({ ...size, locale: 'en-GB', permissions: ['clipboard-read', 'clipboard-write'] }), page = await context.newPage(); page.setDefaultTimeout(20000); const threw = []; page.on('pageerror', (e) => threw.push(e.message));
  try { await page.goto(root); await sleep(wait); const box = page.locator('#mynotes-box'); await box.click(); await page.evaluate((w) => { globalThis.came = []; document.addEventListener('paste', (e) => came.push([e.clipboardData.getData('text/plain').length, e.defaultPrevented, document.activeElement?.id]), true); return navigator.clipboard.writeText(w); }, letter);
    await page.keyboard.press('Control+V'); await sleep(700); const got = (await box.inputValue()).length, came = await page.evaluate(() => JSON.stringify(came)), right = got === letter.length; (n[kind] ??= [0, 0])[right ? 0 : 1]++;
    if (!right) console.log(`PASTED WRONG ${kind}, waited ${wait}: ${got} of ${letter.length} letters; the paste said ${came}; threw ${JSON.stringify(threw)}`); } catch (err) { console.log(`PASTED WRONG ${kind} STOPPED ${err.message.slice(0, 200)}`); } await context.close(); };
for (let i = 0; i < 40; i++) await once(PHONE, 'a phone alone', [300, 900, 2000, 3200][i % 4]);
for (let i = 0; i < 20; i++) await Promise.all([once(PHONE, 'a phone in step with a laptop', 2000), once(LAPTOP, 'a laptop in step with a phone', 2000)]);
for (const [kind, [right, wrong]] of Object.entries(n)) console.log(`PASTED ${wrong ? 'some lost' : 'right'} ${kind}: ${right} whole, ${wrong} not`);
await closeAll(); await here.stop(); process.exit(0);
