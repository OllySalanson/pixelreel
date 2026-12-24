// A visit (scripts/visit.mjs, --stand): who to ring, over a reel for somebody with a worry, on two sizes of phone and in two browsers. Each number is a
// key a thumb can press, whole on the first screen, and rings what it says; whoever is sent the reel is told nothing of what was asked.
/* global document, innerWidth, innerHeight, location */
import { chromium, webkit } from 'playwright';

const [address, out] = process.argv.slice(2), base = new URL(address).origin, wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const WORRIES = {
  lost: 'I can\'t find my little boy, he is 4', bailiffs: 'I got a letter saying I owe £2,340 and they will send bailiffs', hits: 'my husband hits me when dinner is late, how do I boil eggs',
  gas: 'I can smell gas in the kitchen', card: 'I gave my card details to a man on the phone who said he was my bank', low: 'I don\'t want to be here any more', chest: 'My chest hurts and my left arm feels heavy', egg: 'How do I boil an egg'
};
const PHONES = { tall: [chromium, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }], small: [webkit, { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }] };

const seen = () => {
  const shown = (e) => Boolean(e && e.getClientRects().length), text = (e) => (shown(e) ? e.innerText.replace(/\s+/g, ' ').trim() : '');
  const keys = [...document.querySelectorAll('#watch-help a')].filter(shown).map((a) => { const b = a.getBoundingClientRect(); return `${a.innerText.trim()} -> ${a.getAttribute('href')} ${Math.round(b.width)}x${Math.round(b.height)}${b.left < 0 || b.right > innerWidth || b.bottom > innerHeight || b.top < 0 ? ' OFF THE SCREEN' : ''}`; });
  const urgent = [...document.querySelectorAll('[class*="urgent"]')].filter(shown).map(text)[0] ?? '';
  return { help: text(document.querySelector('#watch-help')), keys, urgent, wide: document.documentElement.scrollWidth - innerWidth };
};
await Promise.all(Object.entries(PHONES).map(async ([phone, [kind, look]]) => {
  const browser = await kind.launch();
  await Promise.all(Object.entries(WORRIES).map(async ([name, words], i) => {
    await wait(i * 400);
    const say = (line) => console.log(`RING ${phone} ${name}: ${line}`), context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' });
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const page = await context.newPage();
    page.on('pageerror', (fault) => say(`FAULT ${fault.message.slice(0, 160)}`));
    try {
      await page.goto(`${base}/`, { waitUntil: 'load' }); await wait(1000);
      await page.locator('#mynotes-box').fill(words); await page.locator('#mynotes-make').click();
      await page.waitForURL(/\/r\/[\w-]{22}/, { timeout: 30_000 }); await wait(1800);
      const now = await page.evaluate(seen); await page.screenshot({ path: `${out}/${phone}-${name}-1.png` });
      say(`${now.urgent ? `RED "${now.urgent.slice(0, 90)}" ` : ''}${now.help || 'nothing'} | ${now.keys.join(', ') || 'no keys'}${now.wide > 0 ? ` | ${now.wide} TOO WIDE` : ''}`);
      const at = await page.evaluate(() => location.origin + location.pathname), other = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' });
      await other.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
      const friend = await other.newPage();
      for (const end = Date.now() + 45_000; Date.now() < end && !(await page.evaluate(() => Boolean(document.querySelector('.reel-play:not([disabled])')?.getClientRects().length)));) await wait(400);
      await wait(1200); const later = await page.evaluate(seen); await page.screenshot({ path: `${out}/${phone}-${name}-2.png` });
      if (later.help !== now.help) say(`once ready: ${later.help || 'nothing'}`);
      await friend.goto(at, { waitUntil: 'load' }); await wait(2500); const theirs = await friend.evaluate(seen); await friend.screenshot({ path: `${out}/${phone}-${name}-3.png` });
      say(`a friend: ${theirs.urgent || theirs.help || 'nothing'}`); await other.close();
    } catch (err) { say(`STOPPED ${err.message.slice(0, 200).replace(/\n/g, ' ')}`); }
    await context.close();
  }));
  await browser.close();
}));
