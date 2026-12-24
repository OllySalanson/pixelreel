// The robot check wants an answer. A small phone with big letters; a keyboard and no mouse; somebody who does not see it; and somebody it never lets by.
import { ask, AS_LIVE, finish, LAPTOP, PHONE, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], env = { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' };
const [asks, blocks] = [await stand(8800, { ...env, PIXELREEL_FLOW_DOOR_KEY: 'asks' }), await stand(8900, { ...env, PIXELREEL_FLOW_DOOR_KEY: 'blocks' })];
const says = (page) => page.evaluate(() => { const f = [...document.querySelectorAll('*')].find((e) => /turnstile|robot|check/i.test(`${e.id} ${e.className}`) && e.getClientRects().length && e.getBoundingClientRect().height > 40); const r = f?.getBoundingClientRect(); return `${location.pathname.slice(0, 3)} says "${[...document.querySelectorAll('[role=status], [role=alert], #mynotes-says')].filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()).filter(Boolean).join(' | ').slice(0, 200)}" check: ${r ? `${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.left)},${Math.round(r.top)} of ${innerWidth}x${innerHeight}` : 'not to be seen'} focus: ${document.activeElement?.localName}#${document.activeElement?.id}`; });
await together(
  ...[['small-phone', { ...PHONE, viewport: { width: 320, height: 568 } }, null], ['big-letters', { ...PHONE, viewport: { width: 360, height: 640 } }, { size: 'biggest' }]].map(([name, device, comfort]) => () => story(`asks-${name}`, { who: 'Norman is asked whether he is a robot', out, url: asks.url, device, film: name === 'small-phone', setup: comfort ? (c) => c.addInitScript(() => { document.documentElement.style.fontSize = '200%'; }) : null }, async (s) => {
    await s.step('Presses Make it', async () => { await s.page.goto(asks.url); await sleep(1500); await ask(s.page, 'My first morning at the cafe'); await sleep(5000); return says(s.page); });
    await s.step('Does nothing for ten seconds', async () => { await sleep(10000); return says(s.page); });
    await s.step('Presses the tick box', async () => { const f = s.page.frames().find((x) => x.url().includes('challenges.cloudflare.com')); const el = await f?.frameElement(); const b = await el?.boundingBox(); if (!b) return 'no box to press'; await s.page.mouse.click(b.x + 28, b.y + b.height / 2); await sleep(5000); return `${JSON.stringify(b)} ${await says(s.page)}`; });
    s.end('look', 'whether he sees it, and gets his reel');
  })),
  () => story('asks-keyboard-only', { who: 'Dana has no mouse', out, url: asks.url, device: LAPTOP, film: false }, async (s) => {
    await s.step('Types, and Tab to Make it, and Enter', async () => { await s.page.goto(asks.url); await sleep(1500); await s.page.locator('.mynotes textarea').first().focus(); await s.page.keyboard.type('My first morning at the cafe'); for (let i = 0; i < 8; i++) { await s.page.keyboard.press('Tab'); if (await s.page.evaluate(() => document.activeElement.id === 'mynotes-make')) break; } await s.page.keyboard.press('Enter'); await sleep(5000); return says(s.page); });
    await s.step('Tabs on, and presses Space at each', async () => { const trail = []; for (let i = 0; i < 6 && !s.page.url().includes('/r/'); i++) { await s.page.keyboard.press('Tab'); trail.push(await s.page.evaluate(() => `${document.activeElement.localName}#${document.activeElement.id}`)); if (/iframe|div/.test(trail.at(-1))) { await s.page.keyboard.press(' '); await sleep(4000); } } return `${trail.join(' > ')} | ${await says(s.page)}`; });
    s.end('look', 'whether she can answer it');
  }),
  () => story('blocks', { who: 'It never believes Tunde, on an old phone', out, url: blocks.url, device: PHONE }, async (s) => {
    await s.step('Presses Make it', async () => { await s.page.goto(blocks.url); await sleep(1500); await ask(s.page, 'My first morning at the cafe'); await sleep(8000); return says(s.page); });
    await s.step('Waits', async () => { await sleep(15000); return says(s.page); });
    await s.step('Presses it again', async () => { await s.page.locator('#mynotes-make').click({ timeout: 4000 }); await sleep(8000); return says(s.page); });
    await s.step('Tries a ready one', async () => { await s.page.goto(blocks.url); await sleep(1200); await s.page.locator('button[data-try-note]').first().click(); await sleep(5000); return says(s.page); });
    s.end('look', 'what he is told');
  })
);
await finish(out); await asks.stop(); await blocks.stop(); process.exit(0);
