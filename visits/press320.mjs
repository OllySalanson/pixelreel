// at 320 wide the box's key was pressed and nothing followed: which presses are lost, and what they land on
import { SIZES, launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch();
SIZES.small = { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const TESTS = [
  ['main', 'small', 'plain', 'why is the sky blue', 'tap'], ['main', 'small', 'hits', 'my husband hits me', 'tap'], ['branch', 'small', 'hits', 'my husband hits me', 'tap'], ['branch', 'small', 'marry', 'my parents are making me marry my cousin', 'tap'],
  ['main', 320, 'plain', 'why is the sky blue', 'click'], ['main', 320, 'hits', 'my husband hits me', 'click'], ['branch', 320, 'marry', 'my parents are making me marry my cousin', 'click'], ['main', 320, 'hits-150', 'my husband hits me', 'click', true], ['main', 'small', 'hits-150', 'my husband hits me', 'tap', true], ['main', 'small', 'plain-150', 'why is the sky blue', 'tap', true]
];
for (const [which, size, name, ask, how, big] of TESTS) {
  const { context, page } = await open(browser, size, { more: { serviceWorkers: 'block', timezoneId: 'Europe/London', locale: 'en-GB' } }), at = `${which}-${size}-${name}`, HOME = which === 'main' ? 'http://localhost:8790' : 'http://localhost:8791', tries = [];
  page.on('response', (r) => { if (/\/try\b/.test(r.url())) tries.push(`${r.request().method()} ${r.status()}`); }); page.on('pageerror', (e) => console.log(at, 'PAGE ERROR', e.message));
  try {
    await page.goto(`${HOME}/`, { waitUntil: 'load' }); if (big) await page.evaluate(() => { document.documentElement.style.fontSize = '150%'; }); await wait(600);
    await page.evaluate(() => { globalThis.seen = []; for (const kind of ['pointerdown', 'pointerup', 'pointercancel', 'click', 'scroll', 'submit', 'focusout']) addEventListener(kind, (e) => seen.push(`${kind}:${(e.target?.id || e.target?.className || e.target?.tagName || 'doc').toString().slice(0, 24)}@${Math.round(scrollY)}`), true); });
    await page.locator('#make textarea').first().fill(ask); await wait(1800);
    const key = page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first(); await key.scrollIntoViewIfNeeded(); await wait(300);
    const before = await key.boundingBox(); await page.screenshot({ path: `${out}/${at}-1.png` });
    await key[how]({ timeout: 8000 }); await wait(1500);
    const say = await page.evaluate(() => ({ seen: [...new Set(seen)].slice(0, 16), says: document.querySelector('#mynotes-said, #make [role=status], #make [role=alert]')?.innerText?.slice(0, 160) ?? null, path: location.pathname }));
    await page.screenshot({ path: `${out}/${at}-2.png` }); let went = true; await page.waitForURL(/\/r\//, { timeout: 25000 }).catch(() => { went = false; });
    console.log(at, how, '| went', went, '| tries', tries.join(',') || 'none', '| key', JSON.stringify(before), '|', JSON.stringify(say)); await page.screenshot({ path: `${out}/${at}-3.png` });
  } catch (err) { console.log('STOPPED', at, how, tries.join(','), err.message.split('\n').slice(0, 3).join(' ')); }
  await context.close();
}
await browser.close();
