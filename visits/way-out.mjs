// Getting out of a full screen as a person would: a phone on its side, and the biggest letters at 320.
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), rest = (ms) => new Promise((ok) => setTimeout(ok, ms)), b = await chromium.launch(), t = { isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const one = async (name, viewport, set) => {
  const c = await b.newContext({ viewport, ...t, locale: 'en-GB' }), p = await c.newPage(), say = (...a) => console.log('chromium', name, ...a);
  try {
    await p.goto(`${site}/watch/why-do-cables-tangle-themselves`); if (set) await p.evaluate((s) => Object.assign(document.documentElement.dataset, s), set); await rest(2000);
    const see = () => p.evaluate(() => { const at = (q) => { const r = document.querySelector(q).getBoundingClientRect(), m = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return `${Math.round(r.left)},${Math.round(r.top)} ${m && document.querySelector(q).contains(m) ? 'can be pressed' : 'NOT'}`; }; const f = document.querySelector('.reel'); let s = f, k = []; while (s) { if (s.scrollHeight > s.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(s).overflowY)) k.push(`${s.className || s.tagName} ${s.scrollTop}/${s.scrollHeight - s.clientHeight}`); s = s.parentElement; } return { full: f.classList.contains('is-full'), out: at('.reel-full'), sound: at('.reel-sound'), play: at('.reel-play'), scrolls: k.join(' ') }; });
    await p.locator('.reel-big').tap(); await rest(1500);
    if (!(await see()).full) { await p.locator('.reel-full').tap(); await rest(1500); }
    say('in', JSON.stringify(await see())); await rest(3500);
    // a finger drags the page down, as somebody does who looks for the top of it
    const cdp = await c.newCDPSession(p); const x = viewport.width / 2;
    for (let n = 0; n < 3 && set; n++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: 150 }] }); for (let y = 170; y < 500; y += 30) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); await rest(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await rest(400); }
    say('dragged down', JSON.stringify(await see())); await p.screenshot({ path: `${out}/${name}-1.png` });
    await p.touchscreen.tap(viewport.width * 0.3, 90); await rest(500); say('picture tapped', JSON.stringify(await see())); await p.screenshot({ path: `${out}/${name}-2.png` });
    const r = await p.evaluate(() => { const r = document.querySelector('.reel-full').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p.touchscreen.tap(...r); await rest(900); say('OUT:', !(await see()).full); await p.screenshot({ path: `${out}/${name}-3.png` });
  } catch (e) { say('STOPPED', e.message.split('\n')[0]); }
  await c.close();
};
await Promise.all([one('side', { width: 844, height: 390 }), one('big320', { width: 320, height: 568 }, { size: '3', font: 'opendyslexic', space: '3' }), one('p320', { width: 320, height: 568 }, { size: '1' })]); await b.close();
