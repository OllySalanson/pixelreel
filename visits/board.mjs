// The teacher's board: a full screen at 1920 by 1080, how big the words are, the way out, and the pictures printed.
import { visitor } from './kit.mjs';
const [site, out] = process.argv.slice(2);
const v = await visitor(out, 'board', { look: { viewport: { width: 1920, height: 1080 } } });
await v.land(site); await v.page.waitForTimeout(1500);
await v.type('How does a heavy ship float?', { slow: 15 }); await v.press('#mynotes-make');
await v.page.waitForTimeout(5000); await v.see('on-the-page');
await v.press(/full screen|Fill the screen/i); await v.page.waitForTimeout(3500); await v.see('full-screen');
v.say(`sizes: ${JSON.stringify(await v.page.evaluate(() => { const box = (s) => { const e = [...document.querySelectorAll(s)].find((x) => x.offsetParent !== null || x.getClientRects().length); if (!e) return null; const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), letters: getComputedStyle(e).fontSize }; }; return { screen: [innerWidth, innerHeight], picture: box('canvas.reel-canvas, .reel canvas'), words: box('.reel-words p'), title: box('.reel-title'), key: box('.reel-play') }; }))}`);
await v.press(/leave|exit|small|full screen/i); await v.page.waitForTimeout(1200); await v.see('out-again');
await v.press('Print it'); await v.page.waitForTimeout(1200);
await v.page.emulateMedia({ media: 'print' }); await v.page.pdf({ path: `${out}/board/print.pdf`, format: 'A4', printBackground: false }); await v.page.emulateMedia({ media: null });
await v.leave();
