// At many sizes: who asks as the page opens and from where, whether the keys are on the first screen, and whether every picture somebody asks for plays when pressed.
const { chromium } = await import('playwright'); const site = process.argv[2], browser = await chromium.launch(), rest = (ms) => new Promise((ok) => setTimeout(ok, ms));
const SIZES = [[320, 568], [344, 700], [353, 700], [360, 640], [368, 700], [375, 553], [384, 700], [390, 664], [412, 732], [480, 800], [600, 900], [768, 1024], [844, 390], [1024, 768], [1280, 640], [1440, 800], [1920, 960]];
const one = async ([w, h], easy, still) => {
  const context = await browser.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London', reducedMotion: still ? 'reduce' : 'no-preference' }), page = await context.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
  try {
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off')); await page.goto(`${site}/plans`); await rest(3500);
    if (easy) { await page.evaluate(() => [...document.querySelectorAll('button, a')].find((el) => /Easier reading/i.test(el.textContent))?.click()); await rest(700); }
    const look = () => page.evaluate(() => { const b = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, asks = document.querySelector('.sofa-asks'), seats = [...document.querySelectorAll('.seat')].filter((el) => el.offsetWidth).map((el) => [el.dataset.seat, ...b(el)]); return { asks: asks.hidden ? null : b(asks), words: asks.textContent.trim(), seats, title: b(document.querySelector('#plans-title')), keys: Math.max(...[...document.querySelectorAll('.seat .btn')].filter((el) => el.offsetWidth).map((el) => b(el)[3])), wide: document.documentElement.scrollWidth - innerWidth }; });
    const f = await look(), said = [];
    for (const [who, left, top, right] of f.seats) {
      const x = (left + right) / 2, y = top - 30, ask = async () => { await page.mouse.move(x, top + 90); await rest(400); await page.mouse.move(x, y); await rest(still ? 3200 : 4200); };
      await ask(); let since = Date.now(); const found = [];
      for (let gy = f.title[1]; gy < top - 6; gy += 14) for (let gx = Math.max(6, w < 640 ? 6 : x - 330); gx < Math.min(w, w < 640 ? w : x + 330); gx += w < 640 ? 16 : 32) { if (Date.now() - since > 3500) { await page.mouse.move(x, top + 90); await rest(500); await ask(); since = Date.now(); } if (found.some(([a, b, c, d]) => gx >= a && gx <= c && gy >= b && gy <= d)) continue; await page.mouse.move(gx, gy); if (await page.evaluate(() => document.querySelector('.sofa').style.cursor === 'pointer')) { const k = w < 640 || h < 480 ? 2 : 3; found.push([gx - 6, gy - 4, gx + 54 * k - 8, gy + 31 * k - 8, gx, gy]); } }
      let plays = 0; const bad = [];
      for (const [, , , , gx, gy] of found) { await ask(); await page.mouse.move(gx, gy); await page.mouse.down(); await page.mouse.up(); await rest(350); const after = await look(); if (after.asks) { plays++; if (after.asks[0] < 0 || after.asks[2] > w || after.asks[1] < after.title[1] - 40 || after.asks[3] > top) bad.push(after.asks.join()); } else bad.push(`nothing at ${gx},${gy}`); }
      said.push(`${who} ${plays}/${found.length}${bad.length ? ` BAD ${bad.join(' ')}` : ''}`);
    }
    console.log(`${w}x${h}${easy ? ' easier' : ''}${still ? ' still' : ''}`, f.asks ? `asks ${f.asks} "${f.words}"` : 'NOTHING ASKED', `| prices from ${f.seats[0]?.[2]} | keys end ${f.keys} of ${h}${f.keys > h ? ' BELOW' : ''} | sideways ${f.wide} | pressed: ${said.join(', ')}`, errors.join(' '));
  } catch (e) { console.log(`${w}x${h}`, 'STOPPED', e.message.split('\n')[0]); }
  await context.close();
};
const jobs = [...SIZES.map((s) => [s]), [[360, 640], true], [[390, 844], true], [[1280, 640], true], [[390, 844], false, true], [[1440, 800], false, true]]; let at = 0;
await Promise.all([1, 2, 3, 4, 5].map(async () => { while (at < jobs.length) await one(...jobs[at++]); }));
await browser.close();
