// The letter's own sentence shown whole beside a scene, as long as a solicitor writes it: that all of it is drawn, over nothing and under nothing, and the keys can still be reached
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const LONG = [
  'Our records show that you still owe £845.00 in rent for the flat at 14 Mill Lane for the months of October and November, although the service charge for the same period has been paid.',
  'We are writing to you about this because, as our records show, your rent of £640 for the flat, the garage and the shared garden at the back of the building in which you live, which we told you about in the letter that we sent to your old address before you moved, should have been paid by Friday 5 June.',
  'We are writing to you about this because, as our records show, your rent of £640 for the flat, the garage and the shared garden at the back of the building in which you live, which we told you about in the letter that we sent to your old address before you moved, as set out in the agreement that you signed on the day you were given your keys, and which our officer went through with you when they came to see you at home, should have been paid by Friday 5 June, so please ring us today if there is anything that you would like to talk over with one of our team.'
].map((said) => ({ said, marks: [/£[\d.]+/.exec(said)[0]], letter: true }));
const chrome = await chromium.launch(), safari = await webkit.launch(); let made;
{
  const page = await (await chrome.newContext({ serviceWorkers: 'block' })).newPage(); await page.route(/google-analytics|googletagmanager/, (route) => route.abort()); await page.goto(site + '/');
  made = await page.evaluate(async () => (await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' }, body: JSON.stringify({ notes: ['Why is the sky blue?'], first: true }) })).json());
  for (let i = 0; i < 120; i++) { if ((await (await fetch(`${site}/r/${made.id}/play.json`)).json()).state === 'ready') break; await wait(1000); }
}
const LOOK = () => {
  const slip = document.querySelector('.slips > .slip.on, .slips > .slip'), on = document.querySelector('.slips > .slip.on'), box = (el) => { const b = el?.getBoundingClientRect(); return b && b.height ? { left: b.left, top: b.top + scrollY, right: b.right, bottom: b.bottom + scrollY } : null; };
  if (!slip) return { none: true };
  const its = box(on ?? slip), over = [];
  for (const el of document.querySelectorAll('.reel-words > p.on, .reel-keys, .reel-seek, .reel-screen, .watch-share, .watch-next, #watch h1, #watch h2, #watch .btn, #watch p, #watch li, #watch form')) {
    if (el.closest('.slips') || el.contains(slip) || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; const b = box(el); if (!b) continue;
    const x = Math.min(b.right, its.right) - Math.max(b.left, its.left), y = Math.min(b.bottom, its.bottom) - Math.max(b.top, its.top); if (x > 3 && y > 3) over.push(`${el.tagName}.${String(el.className).split(' ')[0]} "${el.textContent.trim().slice(0, 24)}" ${Math.round(x)}x${Math.round(y)}`);
  }
  const holder = slip.parentElement, keys = box(document.querySelector('.reel-keys'));
  return { up: Boolean(on), at: holder.dataset.at, tall: Math.round(its.bottom - its.top), cut: slip.scrollHeight > slip.clientHeight + 2, side: document.documentElement.scrollWidth - document.documentElement.clientWidth, foot: Math.round(its.bottom), keys: keys && [Math.round(keys.top), Math.round(keys.bottom)], over: [...new Set(over)].slice(0, 5) };
};
const looks = [['320', 320, 568], ['360', 360, 640], ['375', 375, 667], ['390', 390, 664], ['412', 412, 760], ['390 biggest', 390, 664, { size: '3' }], ['360 widest', 360, 780, { size: '2', space: '3', font: 'opendyslexic' }], ['844 side', 844, 390], ['768', 768, 1024], ['1024', 1024, 768], ['1280', 1280, 720], ['1440', 1440, 900], ['1920', 1920, 1080], ['1280 biggest', 1280, 720, { size: '3' }]];
let bad = 0; const shots = [];
for (const [engine, browser] of [['chromium', chrome], ['webkit', safari]]) for (const [name, width, height, comfort] of looks) {
  if (engine === 'webkit' && !['375', '390', '768', '1440', '390 biggest'].includes(name)) continue;
  const phone = width < 900, context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...(phone ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', serviceWorkers: 'block' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  await context.route(/play\.json/, async (route) => { const got = await route.fetch(), play = await got.json(); if (play.reel) play.slips = play.reel.scenes.map((_, i) => LONG[Math.min(i, 2)]); await route.fulfill({ response: got, json: play }); });
  await context.addInitScript(([reel, kept]) => { localStorage.setItem('pixelreel-mine', JSON.stringify([{ id: reel.id, title: 'Sky', name: '', key: reel.key, made: Date.now(), seen: 0 }])); if (kept) localStorage.setItem('pixelreel-comfort', JSON.stringify(kept)); }, [made, comfort]);
  const page = await context.newPage(); page.setDefaultTimeout(15000); const errors = []; page.on('pageerror', (err) => errors.push(err.message.slice(0, 100)));
  try {
    await page.goto(`${site}/r/${made.id}`); await wait(1500); await page.locator('.slips').first().waitFor({ state: 'attached' });
    await page.getByRole('button', { name: /^Play/ }).first().click(); await wait(900);
    for (const scene of [1, 2, 3]) {
      for (let i = 0; i < 60; i++) { if (await page.evaluate((n) => [...document.querySelectorAll('.slips > *')].findIndex((one) => one.classList.contains('on')) === n - 1, scene)) break; if (scene > 1 && i === 2) await page.getByRole('button', { name: /^Next/ }).first().click().catch(() => {}); await wait(250); }
      await wait(500); const m = await page.evaluate(LOOK), wrong = m.none || !m.up || m.cut || m.side > 0 || m.over.length > 0; if (wrong) bad++;
      console.log(`${wrong ? 'BAD' : 'ok '} ${engine} ${name} scene ${scene} ${JSON.stringify(m)}${errors.length ? ' ' + errors.join('; ') : ''}`);
      if (scene === 3 && engine === 'chromium') { const full = await page.screenshot({ type: 'jpeg', quality: 60, fullPage: false }); shots.push([name, width, height, full.toString('base64')]); await page.evaluate(() => document.querySelector('.reel-keys').scrollIntoView({ block: 'end' })); await wait(300); const hit = await page.evaluate(() => { const b = document.querySelector('.reel-keys').getBoundingClientRect(), el = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return Boolean(el?.closest('.reel-keys')); }); if (!hit) { bad++; console.log('BAD', name, 'the keys are under something'); } }
    }
  } catch (err) { bad++; console.log('BROKE', engine, name, err.message.split('\n')[0]); }
  await context.close();
}
const board = await (await chrome.newContext({ viewport: { width: 1840, height: 900 } })).newPage();
await board.setContent(`<body style="margin:0;background:#888;font:700 13px sans-serif;display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start">${shots.map(([says, w, , data]) => `<div>${says}<img style="display:block;width:${w < 900 && w !== 844 ? 250 : 440}px" src="data:image/jpeg;base64,${data}"></div>`).join('')}</body>`); await wait(400);
await board.screenshot({ path: `${out}/slips.jpg`, type: 'jpeg', quality: 62, fullPage: true }); console.log(bad ? `${bad} wrong` : 'all right'); await chrome.close(); await safari.close();
