// What a reel is called outside its page: in the message Send it writes, in its preview, and in the tab while it is made. Main beside the branch.
import { launch, open, wait } from './lib8.mjs';
const out = process.argv[2], browser = await launch();
const LETTER = 'Dear Sam Example,\nNotice seeking possession. You owe rent of £1,240 on 14 Example Street. If it is not paid within 14 days we will ask the court for an order to evict you.\nYours sincerely,\nExample Homes';
const asks = { ordinary: 'Why is the sky blue?', worry: 'he says it is our little game, claude is away', eviction: LETTER };
const see = async (which, port, kind, size) => {
  const at = `http://localhost:${port}`, { context, page } = await open(browser, size, { init: { fn: () => { window.shared = []; const share = async (what) => { window.shared.push({ title: what.title, text: what.text }); }; Object.defineProperty(navigator, 'share', { configurable: true, value: share }); Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => false }); } } });
  try {
    await page.goto(`${at}/`, { waitUntil: 'load' }); await wait(1500);
    await page.locator('#make textarea').first().fill(asks[kind]); await wait(1500);
    const key = page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first(); await key.scrollIntoViewIfNeeded(); await key.click();
    await page.waitForURL(/\/r\//, { timeout: 30000 });
    const path = new URL(page.url()).pathname, tabs = [];
    const other = await context.newPage(); await other.goto('about:blank'); await other.bringToFront();   // they read something else meanwhile
    for (let i = 0; i < 160; i++) { const now = await page.title(); if (tabs.at(-1) !== now) tabs.push(now); if (await page.evaluate(() => document.querySelector('#watch')?.dataset.state === 'ready')) break; await wait(500); }
    await wait(1500); const now = await page.title(); if (tabs.at(-1) !== now) tabs.push(now);
    await other.close(); await page.bringToFront(); await wait(6000);
    const head = await (await fetch(`${at}${path}`)).text();
    const preview = /og:title" content="([^"]*)"/.exec(head)?.[1];
    const send = page.locator('button[data-send-it]:visible').first(); await send.scrollIntoViewIfNeeded(); await send.click(); await wait(800);
    const said = await page.evaluate(() => ({ shared: window.shared.at(-1) ?? null, email: document.querySelector('[data-send-by="email"]')?.href ?? null, h1: document.querySelector('#watch-title')?.textContent }));
    const subject = said.email && said.email.startsWith('mailto') ? decodeURIComponent(/subject=([^&]*)/.exec(said.email)?.[1] ?? '') : null;
    console.log(`${which} ${size} ${kind}: ON ITS PAGE "${said.h1}" | PREVIEW "${preview}" | MESSAGE ${said.shared ? JSON.stringify(said.shared) : `subject "${subject}"`} | TAB ${tabs.join(' > ')}`);
    await page.screenshot({ path: `${out}/${which}-${size}-${kind}.png` });
  } catch (err) { console.log(which, size, kind, 'STOPPED', err.message.split('\n')[0]); await page.screenshot({ path: `${out}/stopped-${which}-${size}-${kind}.png` }).catch(() => {}); }
  await context.close();
};
for (const size of [1280, 390]) for (const kind of Object.keys(asks)) await Promise.all([see('main', 8794, kind, size), see('now', 8793, kind, size)]);
await browser.close();
