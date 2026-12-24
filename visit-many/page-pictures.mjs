// the page's own faults, looked at on a phone, a small phone and a laptop: page-pictures.mjs <site> <site whose check is blocked> <out>
import { chromium } from 'playwright';
const [site, blocked, out] = process.argv.slice(2), browser = await chromium.launch();
const SHAPES = { phone: [390, 844], small: [320, 568], laptop: [1366, 650] }, wait = (ms) => new Promise((done) => setTimeout(done, ms));
const CHECK = `let o; window.turnstile = { render: (at, how) => { o = how; return 'one'; }, reset() {}, remove() {}, execute: () => setTimeout(() => o.callback('XXXX.DUMMY.TOKEN.XXXX'), 20) }; const f = new URL(document.currentScript.src).searchParams.get('onload'); if (f) window[f]?.();`;
const head = { origin: site, 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' };
const make = async (at, words) => (await fetch(`${at}/try`, { method: 'POST', headers: { ...head, origin: at }, body: JSON.stringify({ notes: [words] }) })).json();
const open = async (shape, { real = false } = {}) => {
  const [width, height] = SHAPES[shape], mobile = width < 600;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  if (!real) await context.route('**/turnstile/v0/api.js*', (route) => route.fulfill({ contentType: 'text/javascript', body: CHECK }));
  const page = await context.newPage(); page.setDefaultTimeout(25000);
  return { context, page };
};
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const tell = (name, what) => console.log(`${name}: ${JSON.stringify(what)}`);
const JOBS = {
  async tabs(shape) {
    const { context, page: a } = await open(shape), b = await context.newPage(); b.setDefaultTimeout(25000);
    await a.goto(`${site}/how`); await b.goto(`${site}/`);
    const set = async (page, picks) => { await page.bringToFront(); await page.locator('.foot-key[data-open="comfort"]').click(); for (const [name, value] of picks) await page.locator(`#comfort input[name=${name}][value="${value}"]`).check({ force: true }); await page.click('#comfort button[value=close]'); await wait(300); };
    const looks = (page) => page.evaluate(() => { const { size, font, paper } = document.documentElement.dataset; return { size, font, paper }; });
    await set(a, [['size', '3'], ['font', 'opendyslexic']]); const heard = await looks(b);
    await set(b, [['paper', 'blue']]); const followed = await looks(a);
    await a.goto(`${site}/how`); await wait(1200); await a.screenshot({ path: `${out}/tabs-${shape}.png` });
    tell(`tabs ${shape}`, { otherTabHeard: heard, firstTabHeard: followed, next: await looks(a), sideways: await wide(a) });
  },
  async bar(shape) {
    const { page } = await open(shape), made = await make(site, `volcano for the bar ${shape}`);
    for (let i = 0; i < 200 && (await (await fetch(`${site}/r/${made.id}/play.json`)).json()).state !== 'ready'; i++) await wait(200);
    await page.goto(`${site}/r/${made.id}`); const key = page.locator('#watch .reel-play'); await key.waitFor(); await wait(800);
    if ((await key.innerText()) !== 'Pause') await key.click(); await wait(800);
    const bar = await page.locator('#watch .reel-seek').boundingBox(); await page.mouse.click(bar.x + bar.width * 0.4, bar.y + bar.height / 2); await wait(500);
    const at = () => page.evaluate(() => ({ key: document.querySelector('#watch .reel-play').innerText, down: Math.round(scrollY) }));
    const before = await at(); await page.keyboard.press('Space'); await wait(700); const after = await at(); await page.screenshot({ path: `${out}/bar-${shape}.png` }); tell(`bar ${shape}`, { before, after });
  },
  async gone(shape) {
    const { page } = await open(shape), made = await make(site, `volcano for a friend ${shape}`), now = async () => (await fetch(`${site}/r/${made.id}/play.json`)).json(); let early = null;
    for (const t = Date.now(); !early && Date.now() - t < 45000;) { const p = await now(); if (p.reel && p.playable && p.state === 'recording') early = p; else if (p.state === 'ready') break; else await wait(120); }
    if (!early) return tell(`gone ${shape}`, 'never seen while it was recorded');
    let hold = true; await page.route('**/play.json*', (route) => (hold ? route.fulfill({ json: early }) : route.continue()));
    await page.goto(`${site}/r/${made.id}`); await page.waitForFunction(() => document.querySelector('#watch .reel').pixelreel?.player);
    await fetch(`${site}/r/${made.id}`, { method: 'DELETE', headers: { origin: site, 'x-reel-key': made.key } }); hold = false;
    await page.waitForFunction(() => document.querySelector('#watch .reel').classList.contains('is-sorry')); await wait(1500); await page.screenshot({ path: `${out}/gone-${shape}.png` });
    tell(`gone ${shape}`, { under: await page.evaluate(() => [...document.querySelectorAll('#watch .reel-words p.on')].filter((p) => p.checkVisibility()).map((p) => p.innerText.trim()).join(' | ')), sideways: await wide(page) });
  },
  async check(shape) {
    const { page } = await open(shape, { real: true }), made = await (await fetch(`${blocked}/try`, { method: 'POST', headers: { ...head, origin: blocked, 'x-reel-check': '' }, body: JSON.stringify({ notes: ['Why does popcorn pop?'] }) })).json();
    await page.goto(`${blocked}/r/${made.id}#key=${made.key}`); await page.waitForFunction(() => document.getElementById('mynotes')?.classList.contains('is-followable'), null, { timeout: 45000 });
    await page.fill('#mynotes-box', 'and why does it matter'); await page.click('#mynotes-make'); const link = page.locator('#mynotes-says a').first(); await link.waitFor({ timeout: 45000 });
    const beside = await page.innerText('#mynotes-says'); await link.click(); await page.waitForURL((u) => u.pathname === '/'); await wait(2000); await page.screenshot({ path: `${out}/check-${shape}.png` });
    tell(`check ${shape}`, { beside, home: await page.innerText('#mynotes-says'), ready: await page.locator('#mynotes button[data-try-note]:visible').count(), title: await page.innerText('#mynotes-try-title').catch(() => ''), sideways: await wide(page) });
  },
  async plan(shape) {
    const { page } = await open(shape);
    await page.goto(`${site}/account/google?back=%2Fyou`); await page.fill('input[name=email]', `sam${shape}${Date.now().toString(36)}@gmail.com`); await page.keyboard.press('Enter'); await page.waitForURL((u) => u.pathname === '/you');
    for (const id of ['small', 'big']) {
      await page.goto(`${site}/plans`); await page.waitForSelector('html[data-account=in]'); await wait(800); await page.click(`[data-plan=${id}] [data-choose]`); await page.waitForSelector('#till-pay:not([hidden])'); await wait(600);
      if (await page.locator('#till-move').isVisible()) { await page.locator('#till-sure').check({ force: true }); await wait(400); }
      await page.click('#till-go'); await page.waitForURL(/\/pay\/|#paid|\/$/); if (/\/pay\//.test(page.url())) { await page.click('#pays'); await page.waitForURL((u) => u.href.startsWith(site) && u.pathname === '/'); } await wait(700);
    }
    const last = await page.evaluate(async () => { for (let i = 0; i < 24; i++) { const res = await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX', 'x-reel-place': 'GB' }, body: JSON.stringify({ about: `How does part ${i} of a bike work?` }) }); if (!res.ok) return `${i}: ${(await res.json()).error}`; } return 'none refused'; });
    console.log(shape, last); await page.goto(`${site}/`); await page.waitForSelector('html[data-account=in][data-left=none]'); await wait(900); await page.screenshot({ path: `${out}/plan-${shape}.png` });
    tell(`plan ${shape}`, { last, more: await page.locator('main a:visible', { hasText: 'Get more now' }).count(), sideways: await wide(page) });
  },
  async ticks(shape) {
    const mail = `kim${shape}${Date.now().toString(36)}@gmail.com`, one = await open(shape), two = await open('phone');
    for (const { page } of [one, two]) { await page.goto(`${site}/account/google?back=%2Fyou`); await page.fill('input[name=email]', mail); await page.keyboard.press('Enter'); await page.waitForURL((u) => u.pathname === '/you'); await page.waitForSelector('#you-out'); }
    await wait(1200); await two.page.click('#you-out'); await two.page.waitForFunction(() => document.documentElement.dataset.account === 'out');
    await one.page.locator('#mail-news').click({ force: true }); await wait(2500); await one.page.screenshot({ path: `${out}/ticks-${shape}.png` });
    tell(`ticks ${shape}`, await one.page.evaluate(() => ({ account: document.documentElement.dataset.account, beside: document.getElementById('mail-says').innerText, wayIn: document.getElementById('you-out-says').innerText, list: Object.keys(localStorage) })));
  },
  async link(shape) {
    const { page } = await open(shape), made = await make(site, `my first morning at the cafe ${shape}`);
    await page.goto(`${site}/r/${made.id}#key=${made.key}`); await page.waitForFunction(() => document.getElementById('mynotes')?.classList.contains('is-followable'), null, { timeout: 45000 });
    await page.evaluate((l) => { const d = new DataTransfer(); d.setData('text/plain', l); document.getElementById('mynotes-box').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }, `https://shop.example/offers/spring-sale-guide?utm_content=${'a1B2'.repeat(150)}`);
    const was = page.url().split('#')[0]; await page.click('#mynotes-make');
    const how = await Promise.any([page.waitForURL((u) => u.href.split('#')[0] !== was).then(() => 'taken: its reel is being made'), page.waitForFunction(() => /letters/.test(document.getElementById('mynotes-says')?.textContent ?? '')).then(() => 'refused'), page.waitForSelector('#account[open]').then(() => 'asked to sign in')]).catch(() => 'nothing'); await wait(900);
    await page.screenshot({ path: `${out}/link-${shape}.png` }); tell(`link ${shape}`, { how, says: await page.innerText('#mynotes-says').catch(() => '') });
  },
  async boiler(shape) {
    const { page } = await open(shape); await page.goto(`${site}/`);
    await page.evaluate(async () => { await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' }, body: JSON.stringify({ notes: ['how do kettles work'] }) }); });
    // with none left: an ordinary question is turned away, and a frightened one is made all the same and says who to ring
    const lines = () => page.evaluate(() => [...document.querySelectorAll('.urgent')].filter((one) => one.checkVisibility()).map((one) => one.innerText.replace(/\s+/g, ' ').trim()));
    const ask = async (words) => {
      await page.goto(`${site}/how`); await page.goto(`${site}/`); await page.fill('#mynotes-box', words); const was = page.url(); await page.click('#mynotes-make');
      for (let i = 0; i < 80; i++) { await wait(250); const at = page.url(); if (at !== was && /\/r\//.test(at)) { await wait(2500); return { went: 'its reel is being made', says: await lines() }; } const said = await page.evaluate(() => document.getElementById('mynotes-says')?.textContent ?? '').catch(() => ''); if (/Sign in|all your/.test(said)) { await wait(600); return { went: 'turned away', says: await lines() }; } }
      return { went: 'nowhere' };
    };
    const calm = await ask('why does my boiler bang when it starts up'); await page.keyboard.press('Escape'); await wait(400); await page.screenshot({ path: `${out}/boiler-${shape}.png` });
    const real = await ask('my head is banging and im dizzy'); await page.screenshot({ path: `${out}/dizzy-${shape}.png` });
    const fire = await ask('my boiler is on fire'); await page.screenshot({ path: `${out}/fire-${shape}.png` });
    tell(`boiler ${shape}`, { boiler: calm, dizzy: real, fire });
  },
  // the second batch: the pages where its changes meet
  // Add to Claude: the chat as it opens, at three and a half seconds, and after each question is pressed; its height must not move
  async chat(shape) {
    const { page } = await open(shape), heard = []; page.on('pageerror', (err) => heard.push(err.message)); await page.goto(`${site}/claude`); await wait(200); await page.screenshot({ path: `${out}/chat-0-${shape}.png` });
    const tall = () => page.evaluate(() => Math.round(document.querySelector('[data-chat]').getBoundingClientRect().height)), talls = [await tall()]; await page.locator('[data-chat]').scrollIntoViewIfNeeded(); await wait(3500); await page.screenshot({ path: `${out}/chat-1-${shape}.png` });
    let presses = 0; for (; presses < 8; presses++) { const next = page.locator('[data-chat-next]'); if (!(await next.isVisible())) break; await next.click(); await wait(3000); talls.push(await tall()); if (!presses) await page.screenshot({ path: `${out}/chat-2-${shape}.png` }); }
    await page.screenshot({ path: `${out}/chat-3-${shape}.png` }); const yours = await page.locator('[data-chat-yours]').isVisible();
    await page.goto(`${site}/how`); await page.goto(`${site}/claude#at-work`); await wait(900); const opens = await page.evaluate(() => document.getElementById('at-work').open); await page.screenshot({ path: `${out}/chat-work-${shape}.png` });
    await page.goto(`${site}/how`); await page.goto(`${site}/claude`); await wait(500); await page.screenshot({ path: `${out}/chat-all-${shape}.png`, fullPage: true });
    tell(`chat ${shape}`, { talls, presses, yours, opens, sideways: await wide(page), errors: heard });
  },
  // a cry over, under and in the middle of a very long letter that promises nobody is left out, in a real browser (a phone four times slower): who to ring, and how long the page is busy
  async longcry(shape) {
    const { page } = await open(shape), said = {}, cdp = await page.context().newCDPSession(page); if (shape !== 'laptop') await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const para = 'The Year 5 visit to the farm will take place on Thursday 14 January, and the cost is £12. No pupil will be left out if their parents cannot pay. Please speak to the office. ', letter = para.repeat(230), half = para.repeat(115);
    const lines = () => page.evaluate(() => [...document.querySelectorAll('.urgent')].filter((one) => one.checkVisibility()).map((one) => one.innerText.replace(/\s+/g, ' ').trim().slice(0, 120)));
    for (const [name, words] of [['alone', letter], ['over', `my dad hits me\n\n${letter}`], ['under', `${letter}\n\nmy dad hits me`], ['middle', `${half}\n\nmy dad hits me\n\n${half}`]]) {
      await page.goto(`${site}/`); await wait(600); await page.evaluate(() => { window.slow = []; new PerformanceObserver((all) => { for (const one of all.getEntries()) window.slow.push(Math.round(one.duration)); }).observe({ type: 'longtask' }); });
      await page.fill('#mynotes-box', words); await wait(3500); said[name] = { letters: words.length, shows: await lines(), longest: await page.evaluate(() => Math.max(0, ...window.slow)) }; await page.screenshot({ path: `${out}/longcry-${name}-${shape}.png` });
    }
    tell(`longcry ${shape}`, said);
  },
  // the first example reel, told as a story: moments of it
  async pension(shape) {
    const { page } = await open(shape); await page.goto(`${site}/watch/pension-letter`); await wait(1500); await page.screenshot({ path: `${out}/pension-0-${shape}.png` });
    await page.keyboard.press('Space'); for (const n of [1, 2, 3, 4]) { await wait(8000); await page.screenshot({ path: `${out}/pension-${n}-${shape}.png` }); }
    tell(`pension ${shape}`, { sideways: await wide(page) });
  },
  async front(shape) {
    const { page } = await open(shape); await page.goto(`${site}/`); await wait(1500); await page.screenshot({ path: `${out}/front-${shape}.png` });
    const poster = page.locator('.poster-spare'), shown = await poster.isVisible().catch(() => false);
    if (shown) { await poster.scrollIntoViewIfNeeded(); await wait(700); await page.screenshot({ path: `${out}/posters-${shape}.png` }); }
    tell(`front ${shape}`, { heads: await page.locator('h1:visible').count(), feed: await page.locator('.munch-yours:visible').allInnerTexts(), poster: shown ? (await poster.innerText()).replace(/\s+/g, ' ') : 'not shown', aa: await page.evaluate(() => [...document.querySelectorAll('.foot-key[data-open="comfort"], [data-open="comfort"]')].map((key) => key.outerHTML.slice(0, 160))), sideways: await wide(page) });
  },
  async eats(shape) {
    const { page } = await open(shape), paper = await page.context().newPage(), heard = []; page.on('pageerror', (err) => heard.push(err.message));
    await paper.setViewportSize({ width: 700, height: 980 });
    await paper.setContent('<body style="font:26px/1.5 Arial;padding:50px;background:#fff"><b style="font-size:34px">Overdue library books</b><p>Dear Reader,<p>Three books are late. Please bring them back by Monday 12 January.<p>There is &pound;2.40 to pay at the desk.<p>Thank you,<br>The Library</body>');
    await paper.screenshot({ path: `/tmp/letter-${shape}.png` }); await paper.close();
    await page.goto(`${site}/`); await wait(1200); if (await page.locator('#munch-ask:visible').count()) { await page.click('#munch-ask'); await page.waitForSelector('.munch[data-fed]'); await wait(1200); }   // on a phone he eats Dracula's first
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('.munch-yours')]); await chooser.setFiles(`/tmp/letter-${shape}.png`); await page.waitForSelector('[data-own=held]'); await wait(900);
    await page.screenshot({ path: `${out}/held-${shape}.png` }); const held = await page.innerText('#munch-bubble'), wideHeld = await wide(page);
    const was = page.url(); await page.click('.munch-go'); const steps = [];
    for (let i = 0; i < 160; i++) { await wait(250); if (page.url() !== was) { steps.push(`left for ${new URL(page.url()).pathname.slice(0, 3)}`); break; } const at = await page.evaluate(() => document.querySelector('[data-own]')?.dataset.own ?? 'none').catch(() => 'moving'); if (steps.at(-1) !== at) { steps.push(at); if (at === 'chewing') { await wait(1500); await page.screenshot({ path: `${out}/chews-${shape}.png` }); } } if (at === 'out') { await wait(2500); break; } }
    await page.screenshot({ path: `${out}/out-${shape}.png` });
    const see = page.locator('.munch-see:visible'), then = await see.count() ? (await see.click(), await page.waitForURL((u) => u.pathname.startsWith('/r/')).then(() => 'its page'), 'its page') : 'no Watch it';
    tell(`eats ${shape}`, { held, wideHeld, steps, then, kept: await page.evaluate(() => Object.keys(localStorage).filter((key) => /notes|asked|said|file/.test(key))), errors: heard });
  },
  async pen(shape) {
    const { page } = await open(shape), paper = await page.context().newPage(), heard = []; page.on('pageerror', (err) => heard.push(err.message));
    await paper.setViewportSize({ width: 700, height: 980 });
    await paper.setContent('<meta name="viewport" content="width=device-width"><body style="font:26px/1.5 Arial;padding:50px;background:#fff"><b style="font-size:34px">Overdue library books</b><p>Dear Rowan Example,<p>Three books are late. Please bring them back by Monday 12 January.<p>There is &pound;2.40 to pay at the desk.<p>Thank you,<br>The Library</body>');
    await paper.screenshot({ path: `/tmp/pen-${shape}.png` }); await paper.close();
    await page.goto(`${site}/`); await wait(1200); await page.setInputFiles('#mynotes input[type=file]', `/tmp/pen-${shape}.png`).catch(() => page.setInputFiles('input[type=file]', `/tmp/pen-${shape}.png`));
    await page.waitForSelector('.mynotes-pen'); await wait(500); await page.screenshot({ path: `${out}/penkey-${shape}.png` }); await page.click('.mynotes-pen'); await page.waitForSelector('.pen[open] .pen-photo'); await wait(500);
    const box = await page.locator('.pen-photo').boundingBox(), at = (x, y) => [box.x + (box.width * x) / 700, box.y + (box.height * y) / 980];   // the name is on the letter at y about 155
    for (const y of [140, 158, 176]) { await page.mouse.move(...at(45, y)); await page.mouse.down(); await page.mouse.move(...at(200, y), { steps: 6 }); await page.mouse.move(...at(420, y), { steps: 6 }); await page.mouse.up(); }
    await page.screenshot({ path: `${out}/pen-${shape}.png` }); await page.locator('.pen .btn-gold').click(); await wait(900);
    const told = (await page.innerText('.mynotes-note.is-file')).replace(/\s+/g, ' '); await page.screenshot({ path: `${out}/penned-${shape}.png` });
    const sent = page.waitForRequest((r) => r.url().endsWith('/try') && r.method() === 'POST'); await page.locator('#mynotes button[type=submit], .mynotes button[type=submit]').first().click();
    const body = (await sent).postDataJSON(), file = body.file ?? body.files?.[0]; const looker = await page.context().newPage();
    const dark = file ? await looker.evaluate(async ({ type, data }) => { const bits = await createImageBitmap(await (await fetch(`data:${type};base64,${data}`)).blob()), c = new OffscreenCanvas(700, 980), g = c.getContext('2d'); g.drawImage(bits, 0, 0, 700, 980); const share = (x, y, w, h, is) => { const d = g.getImageData(x, y, w, h).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (is(d[i])) n++; return Math.round((100 * n) / (w * h)); }; return { size: [bits.width, bits.height], overTheName: share(60, 142, 340, 34, (v) => v < 60), theRest: share(50, 230, 500, 200, (v) => v < 60) }; }, file) : 'no file';
    tell(`pen ${shape}`, { told, dark, elsewhere: Object.keys(body), name: file?.name, errors: heard, sideways: await wide(page).catch(() => null) });
  },
  async app(shape) {
    const UA = { iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1', android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36' };
    for (const [who, userAgent] of shape === 'laptop' ? [['computer', undefined]] : Object.entries(UA)) {
      const [width, height] = SHAPES[shape], context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: width < 600, hasTouch: width < 600, locale: 'en-GB', serviceWorkers: 'block', ...(userAgent ? { userAgent } : {}) }), page = await context.newPage(); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
      await page.goto(`${site}/app`); await wait(1200); await page.screenshot({ path: `${out}/app-${who}-${shape}.png` });
      tell(`app ${who} ${shape}`, { phone: await page.evaluate(() => ({ ...document.documentElement.dataset })), presses: (await page.locator('.taps > li:visible').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ')), sideways: await wide(page) }); await context.close();
    }
  },
  async rows(shape) {
    const { page } = await open(shape), at = {};
    for (const reel of ['gas-meter', 'pixel-reel']) {
      const went = await page.goto(`${site}/watch/${reel}`); if (went.status() !== 200) { at[reel] = went.status(); continue; }
      for (const [w, h] of shape === 'laptop' ? [[1366, 650], [820, 1100]] : [SHAPES[shape]]) {
        await page.setViewportSize({ width: w, height: h }); await wait(900);
        const posters = page.locator('main a[href^="/watch/"]:visible'), tops = await posters.evaluateAll((all) => all.filter((a) => a.querySelector('img, canvas, picture, svg')).map((a) => { const b = a.getBoundingClientRect(); return [Math.round(b.top + scrollY), Math.round(b.width), a.getAttribute('href')]; }));
        const rows = {}; for (const [top] of tops) rows[top] = (rows[top] ?? 0) + 1; at[`${reel} ${w}`] = { rows: Object.values(rows), wide: [...new Set(tops.map((t) => t[1]))], different: new Set(tops.map((t) => t[2])).size, sideways: await wide(page) };
        if (tops.length) { await page.evaluate((y) => scrollTo(0, y - 120), tops[0][0]); await wait(500); await page.screenshot({ path: `${out}/rows-${reel}-${w}.png` }); }
      }
    }
    tell(`rows ${shape}`, at);
  },
  async penfast(shape) {
    // what is still red on the pen's own canvas as Done is pressed, against what is red in the picture that was sent; with the place of the canvas before, during and after
    for (const [turn, cover] of [[1, true], [2, true], [3, true], [4, false]]) {
      const { page, context } = await open(shape), paper = await context.newPage();
      await paper.setViewportSize({ width: 700, height: 980 }); await paper.setContent('<meta name="viewport" content="width=700"><body style="margin:0;background:#fff"><div style="position:absolute;left:60px;top:142px;width:340px;height:34px;background:#c00"></div><p style="position:absolute;top:300px;left:60px;font:26px Arial">Three books are late. Please bring them back by Monday 12 January.</p></body>');
      await paper.screenshot({ path: `/tmp/fast-${shape}-${turn}.png` }); await paper.close();
      await page.goto(`${site}/`); await wait(1200); await page.setInputFiles('#mynotes-files', `/tmp/fast-${shape}-${turn}.png`); await page.waitForSelector('.mynotes-pen'); await wait(400); await page.click('.mynotes-pen'); await page.waitForSelector('.pen[open] canvas'); await wait(500);
      const canvas = page.locator('.pen canvas').first(), boxes = [await canvas.boundingBox()];
      for (const y of cover ? [140, 158, 178] : [140]) { const box = await canvas.boundingBox(), at = (x, y) => [box.x + (box.width * x) / 700, box.y + (box.height * y) / 980]; await page.mouse.move(...at(40, y)); await page.mouse.down(); await page.mouse.move(...at(200, y), { steps: 5 }); await page.mouse.move(...at(430, y), { steps: 5 }); await page.mouse.up(); boxes.push(await canvas.boundingBox()); }
      await page.screenshot({ path: `${out}/penfast-${turn}-${shape}.png` });
      const sent = []; page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/try')) sent.push(r.postDataJSON()); });
      const seen = await page.evaluate(() => { const c = document.querySelector('.pen canvas'), t = Object.assign(document.createElement('canvas'), { width: 700, height: 980 }), g = t.getContext('2d'); g.drawImage(c, 0, 0, 700, 980); const n = ((d) => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 120 && d[i + 1] < 70 && d[i + 2] < 70) n++; return n; })(g.getImageData(0, 0, 700, 400).data); document.querySelector('.pen .btn-gold').click(); document.querySelector('.mynotes .btn-gold, #mynotes button[type=submit]').click(); document.querySelector('form.mynotes, .mynotes form')?.requestSubmit?.(); return n; });
      for (let i = 0; i < 40 && !sent.length; i++) await wait(200); await wait(600);
      const file = sent[0]?.file ?? null, looker = await context.newPage();
      const red = file ? await looker.evaluate(async ({ type, data }) => { const bits = await createImageBitmap(await (await fetch(`data:${type || 'image/jpeg'};base64,${data}`)).blob()), c = Object.assign(document.createElement('canvas'), { width: 700, height: 980 }), g = c.getContext('2d'); g.drawImage(bits, 0, 0, 700, 980); return ((d) => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 120 && d[i + 1] < 70 && d[i + 2] < 70) n++; return n; })(g.getImageData(0, 0, 700, 400).data); }, { type: file.type, data: file.data ?? file }) : 'nothing sent';
      tell(`penfast ${shape} ${turn}${cover ? '' : ' (one stroke of three, on purpose)'}`, { redOnScreenAtDone: seen, redSent: red, sent: sent.length, canvasTop: boxes.map((b) => Math.round(b.y * 10) / 10), canvasHigh: [...new Set(boxes.map((b) => Math.round(b.height)))] }); await context.close();
    }
  },
  async outprices(shape) {
    const { page } = await open(shape); await page.goto(`${site}/prices`); await wait(1500); await page.screenshot({ path: `${out}/outprices-${shape}.png` });
    const at = await page.evaluate(() => { const place = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.height)]; }, seen = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
      return { heads: [...document.querySelectorAll('main h1, main h2')].filter(seen).map((el) => [el.innerText.replace(/\s+/g, ' '), ...place(el)]), keys: [...document.querySelectorAll('main .btn')].filter(seen).map((el) => [el.innerText.replace(/\s+/g, ' '), el.className.includes('gold') ? 'gold' : 'pale', ...place(el)]), foldAt: innerHeight, sideways: document.documentElement.scrollWidth - innerWidth }; });
    await page.screenshot({ path: `${out}/outprices-whole-${shape}.png`, fullPage: true }); await page.locator('main .plans-free .btn').click().catch(() => {}); await wait(1200); at.startFree = new URL(page.url()).pathname + new URL(page.url()).hash; tell(`outprices ${shape}`, at);
  },
  // the page of a reel that has gone, opened afresh: its telly, and what its key does
  async telly(shape) {
    const { page } = await open(shape), errors = []; page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
    const made = await make(site, `a kettle for a friend ${shape}`); await fetch(`${site}/r/${made.id}`, { method: 'DELETE', headers: { origin: site, 'x-reel-key': made.key } });
    const res = await page.goto(`${site}/r/${made.id}`); await wait(5000); await page.screenshot({ path: `${out}/telly-${shape}.png` });
    const at = await page.evaluate(() => { const r = document.querySelector('canvas[data-signal]')?.getBoundingClientRect(); return { telly: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : null, says: document.querySelector('main')?.innerText.replace(/\s+/g, ' ').slice(0, 260), keys: [...document.querySelectorAll('main a, main button')].filter((el) => el.checkVisibility()).map((el) => [el.innerText.trim().slice(0, 40), el.getAttribute('href'), Math.round(el.getBoundingClientRect().top)]) }; });
    tell(`telly ${shape}`, { status: res.status(), high: page.viewportSize().height, ...at, sideways: await wide(page), errors });
  },
  // "Watch it", pressed on a letter just eaten whose reel is ready already: does it start by itself? In a browser that lets a page make a sound
  async starts(shape) {
    const loud = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), went = [];
    for (let turn = 1; turn <= 3; turn++) {
      const { context: first, page: quiet } = await open(shape); await quiet.setContent('<body style="font:26px/1.5 Arial;padding:50px;background:#fff"><b>Overdue library books</b><p>Dear Reader,<p>Three books are late. Please bring them back by Monday 12 January.</body>'); await quiet.screenshot({ path: `/tmp/starts-${shape}.png` }); await first.close();
      const context = await loud.newContext(shape === 'laptop' ? { viewport: { width: 1366, height: 768 } } : { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), page = await context.newPage(); page.setDefaultTimeout(30000); await context.route(/google-analytics|googletagmanager/, (r) => r.abort()); await context.route('**/turnstile/v0/api.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: CHECK }));
      await page.goto(`${site}/`); await wait(1200); if (await page.locator('#munch-ask:visible').count()) { await page.click('#munch-ask'); await page.waitForSelector('.munch[data-fed]'); await wait(1200); }
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('.munch-yours')]); await chooser.setFiles(`/tmp/starts-${shape}.png`); await page.waitForSelector('[data-own=held]'); await wait(700); await page.click('.munch-go');
      const see = page.locator('.munch-see:visible'); await see.waitFor({ timeout: 60000 }); await wait(9000);   // its reel is ready by now
      await see.click(); await page.waitForURL((u) => u.pathname.startsWith('/r/')); await wait(3500);
      went.push(await page.evaluate(() => { const reel = document.querySelector('#watch .reel'), big = reel?.querySelector('.reel-big'); return { playing: reel?.pixelreel?.player?.playing ?? null, secondPlay: big ? big.checkVisibility({ visibilityProperty: true }) : null, clock: reel?.innerText.match(/\d+:\d\d \/ \d+:\d\d/)?.[0] ?? null }; }));
      await page.screenshot({ path: `${out}/starts-${turn}-${shape}.png` }); await context.close();
    }
    await loud.close(); tell(`starts ${shape}`, went);
  },
  // a letter shared from a phone's Share menu while a question waits in the box, by somebody with no reel left: both are to be there still
  async sharedover(shape) {
    const [width, height] = SHAPES[shape], mobile = width < 600, context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, locale: 'en-GB', timezoneId: 'Europe/London' });
    await context.route(/google-analytics|googletagmanager/, (r) => r.abort()); await context.route('**/turnstile/v0/api.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: CHECK }));
    const page = await context.newPage(), errors = []; page.setDefaultTimeout(25000); page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
    await page.goto(`${site}/`); await page.evaluate(async () => { for (const one of ['how do kettles work', 'how do clocks work', 'how do locks work', 'how do zips work']) await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' }, body: JSON.stringify({ notes: [one] }) }); });
    const awake = await page.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(() => 'awake'), new Promise((go) => setTimeout(() => go('no worker'), 9000))])).catch((e) => e.message.slice(0, 60)); await page.reload(); await wait(1200);
    await page.fill('#mynotes-box', 'why do lighthouses flash'); await wait(1200);
    const look = () => page.evaluate(() => ({ box: document.getElementById('mynotes-box').value.replace(/\s+/g, ' ').slice(0, 90), says: document.getElementById('mynotes-says').innerText.replace(/\s+/g, ' ').trim().slice(0, 220), urgent: [...document.querySelectorAll('.urgent')].filter((one) => one.checkVisibility()).map((one) => one.innerText.replace(/\s+/g, ' ').trim().slice(0, 90)) }));
    await page.evaluate(() => { const form = Object.assign(document.createElement('form'), { method: 'POST', action: '/share', enctype: 'multipart/form-data' }); for (const [name, value] of [['title', ''], ['text', 'Dear Resident, your bins will now be emptied on Thursdays. Please put them out by 7am. The Council']]) form.append(Object.assign(document.createElement('input'), { type: 'hidden', name, value })); document.body.append(form); form.submit(); });
    await page.waitForURL((u) => u.search.includes('shared') || u.pathname !== '/', { timeout: 15000 }).catch(() => {}); await wait(6000); const shared = await look(), at = page.url().replace(site, ''); await page.screenshot({ path: `${out}/sharedover-${shape}.png` });
    await page.getByRole('button', { name: 'Close', exact: true }).first().click({ timeout: 4000 }).catch(() => {}); await wait(700); await page.screenshot({ path: `${out}/sharedover-closed-${shape}.png` }); const key = page.locator('.mynotes-aside button:visible'), back = await key.count() ? (await key.click(), await wait(900), await page.screenshot({ path: `${out}/sharedover-back-${shape}.png` }), await look()) : 'no key';
    tell(`sharedover ${shape}`, { awake, at, shared, back, sideways: await wide(page), errors }); await context.close();
  },
  // a promise in a school's letter, food left out, and beside each a real cry: what is said as it is typed
  // the end of an account, all the way, by somebody who pays and has made a reel: on their account, on the page that deletes it, asked, and gone
  async ending(shape) {
    const { page } = await open(shape), errors = [], shot = async (name) => { await wait(500); await page.screenshot({ path: `${out}/ending-${name}-${shape}.png` }); }; page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
    await page.goto(`${site}/account/google?back=%2Fyou`); await page.fill('input[name=email]', `end${shape}${Date.now().toString(36)}@gmail.com`); await page.keyboard.press('Enter'); await page.waitForURL((u) => u.pathname === '/you');
    await page.goto(`${site}/plans`); await page.waitForSelector('html[data-account=in]'); await wait(800); await page.click('[data-plan=small] [data-choose]'); await page.waitForSelector('#till-pay:not([hidden])'); await wait(600); await shot('pay');
    await page.click('#till-go'); await page.waitForURL(/\/pay\/|#paid|\/$/); if (/\/pay\//.test(page.url())) { await page.click('#pays'); await page.waitForURL((u) => u.href.startsWith(site) && u.pathname === '/'); } await wait(1500); const paid = page.url().replace(site, ''); await shot('paid');
    await page.goto(`${site}/you`); await page.waitForSelector('html[data-account=in]'); await wait(1500); await shot('you'); const link = page.locator('a[href="/account/delete"]:visible').first(), says = await link.innerText().catch(() => null); await link.scrollIntoViewIfNeeded(); await shot('you-foot');
    await link.click(); await page.waitForURL((u) => u.pathname === '/account/delete'); await wait(1500); await shot('page'); const words = async () => (await page.innerText('main')).replace(/\s+/g, ' ').trim().slice(0, 700), before = await words();
    await page.click('#leave-go'); await wait(700); await shot('asked'); const asked = await words(); await page.click('#leave-yes'); await page.waitForFunction(() => /gone/i.test(document.getElementById('leave-title')?.textContent ?? '')); await shot('gone');
    tell(`ending ${shape}`, { paid, says, before, asked, gone: await words(), sideways: await wide(page), errors });
  },
  async promise(shape) {
    const { page } = await open(shape), said = {}; await page.goto(`${site}/`);
    for (const [name, words] of [['promise', 'Dear Parent, the Year 5 trip to the farm costs £12. No pupil will be left out if their parents cannot pay.'], ['cry', 'my daughter is left out by everybody at school and she cries every night'], ['rice', 'how long can cooked rice be left out'], ['bread', 'how long can i eat bread left out it is all we have'], ['hit', 'my dad hits me'], ['followed', 'im being followed what should i do'], ['carer', 'the carer hits my nan'], ['son82', 'I am 82 and my son hits me'], ['locks', 'my husband locks me in the flat'], ['looks', 'the lady who looks after me pinches me'], ['lovely', 'my carer is lovely what can i get her for christmas'], ['told', 'a child in my class told me her uncle touches her'], ['auntie', 'my auntie wont let me eat'], ['foster', 'my foster carer comes in my room at night'], ['thirteen', 'I am pregnant. I am 13.'], ['happy', 'I am pregnant with my second what size is the baby at 14 weeks'], ['bycar', 'being followed by a car what do i do'], ['nextdoor', 'next doors child is being hit'], ['doorbell', 'next doors child is learning the drums how do i block noise'], ['jammed', 'the car behind me keeps flashing its lights'], ['chased', 'how do i follow up an unpaid invoice that keeps being chased']]) {
      await page.goto(`${site}/`); await page.fill('#mynotes-box', words); await wait(1100); said[name] = await page.evaluate(() => [...document.querySelectorAll('.urgent')].filter((one) => one.checkVisibility()).map((one) => one.innerText.replace(/\s+/g, ' ').trim().slice(0, 160))); await page.screenshot({ path: `${out}/promise-${name}-${shape}.png` });
    }
    tell(`promise ${shape}`, said);
  },
  // the home page's hills: Reelie found by the hand the pointer turns into, seen whole or not, then pressed
  async hills(shape) {
    const { page } = await open(shape), errors = []; page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
    await page.goto(`${site}/`); await wait(2500); await page.screenshot({ path: `${out}/hills-top-${shape}.png` });
    const { bottom, width } = await page.evaluate(() => { const r = document.querySelector('canvas.scene').getBoundingClientRect(); return { bottom: r.bottom + scrollY, width: innerWidth }; }), high = page.viewportSize().height;
    const down = Math.max(0, Math.round(bottom - high)); await page.evaluate((y) => scrollTo(0, y), down); await wait(2500); await page.screenshot({ path: `${out}/hills-${shape}.png` });
    let at = null; for (let y = high - 14; y > high * 0.25 && !at; y -= 14) for (let x = 6; x < width && !at; x += 14) { await page.mouse.move(x, y); if (await page.evaluate(() => document.documentElement.classList.contains('on-reelie'))) at = [x, y]; }
    if (at) { if (width < 600) await page.touchscreen.tap(at[0], at[1] - 10); else await page.mouse.click(at[0], at[1] - 10); await wait(500); await page.screenshot({ path: `${out}/hills-pressed-${shape}.png` }); }
    tell(`hills ${shape}`, { scrolledTo: down, reelieAt: at, sideways: await wide(page), errors });
  },
  // the prices, signed out and in, and the step before Pay
  async prices(shape) {
    const { page } = await open(shape), errors = []; page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
    await page.goto(`${site}/plans`); await wait(1800); await page.screenshot({ path: `${out}/prices-${shape}.png` }); const words = (await page.innerText('main')).replace(/\s+/g, ' ').trim().slice(0, 700), side = await wide(page);
    await page.locator('[data-plan] button:visible').first().click(); await wait(900); await page.screenshot({ path: `${out}/prices-pressed-${shape}.png` });
    tell(`prices ${shape}`, { words, side, asked: await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((one) => one.innerText.replace(/\s+/g, ' ').trim().slice(0, 300))), sideways: await wide(page), errors });
  },
  // the credits page: the crowd, one of them pressed, and what stands under it
  async crowd(shape) {
    const { page } = await open(shape), errors = []; page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
    await page.goto(`${site}/credits`); await wait(1800); await page.screenshot({ path: `${out}/crowd-${shape}.png` });
    const keys = page.locator('[data-crowd] button'), many = await keys.count(), some = [];
    for (const i of [0, Math.floor(many / 2), many - 1]) { await keys.nth(i).scrollIntoViewIfNeeded(); await keys.nth(i).click(); await wait(900); some.push(await page.evaluate(() => { const says = document.querySelector('[data-crowd-says]'), r = says.getBoundingClientRect(); return [says.hidden ? null : says.innerText.replace(/\s+/g, ' '), r.left >= 0 && r.right <= innerWidth]; })); if (i === 0) await page.screenshot({ path: `${out}/crowdsays-${shape}.png` }); }
    await page.evaluate(() => document.getElementById('real-title').scrollIntoView()); await wait(800); await page.screenshot({ path: `${out}/makers-${shape}.png` });
    tell(`crowd ${shape}`, { many, some, reads: await page.locator('[data-crowd-reads]').innerText().catch(() => null), sideways: await wide(page), errors });
  },
  // the app page as somebody meets it inside Facebook on Android, and in plain Chrome
  async inside(shape) {
    for (const [who, more] of [['chrome', ''], ['facebook', ' [FB_IAB/FB4A;FBAV/480.0.0.0;]']]) {
      const [width, height] = SHAPES[shape], context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-GB', serviceWorkers: 'block', userAgent: `Mozilla/5.0 (Linux; Android 15; Pixel 9${more ? '; wv' : ''}) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36${more}` }), page = await context.newPage();
      await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
      await page.goto(`${site}/app`); await wait(1200); await page.screenshot({ path: `${out}/inside-${who}-${shape}.png` }); tell(`inside ${who} ${shape}`, { inside: await page.evaluate(() => document.documentElement.dataset.inside ?? null), sees: (await page.innerText('main')).replace(/\s+/g, ' ').slice(0, 260), sideways: await wide(page) }); await context.close();
    }
  },
  // the privacy page: each thing handed to the shredder, what it says of it, and the whole page down to its foot
  async shred(shape) {
    const { page } = await open(shape), errors = []; page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
    await page.goto(`${site}/privacy`); await wait(1500); await page.screenshot({ path: `${out}/shred-${shape}.png` });
    const says = {}; for (const what of ['photo', 'file', 'voice', 'reel']) { await page.click(`[data-feed=${what}]`); await wait(2600); says[what] = (await page.innerText('[data-shred-says]')).replace(/\s+/g, ' '); if (what === 'reel') await page.screenshot({ path: `${out}/shredreel-${shape}.png` }); }
    await page.evaluate(() => document.getElementById('keeps').scrollIntoView()); await wait(800); await page.screenshot({ path: `${out}/shelves-${shape}.png` });
    const small = await page.evaluate(() => [...document.querySelectorAll('main button, main a, .shred button')].map((el) => [el.innerText.trim().slice(0, 30), el.getBoundingClientRect()]).filter(([, r]) => r.height && r.height < 24).map(([t, r]) => `${t} ${Math.round(r.height)}`).slice(0, 8));
    tell(`shred ${shape}`, { says, full: await page.evaluate(() => document.getElementById('all')?.innerText.length ?? 0), sideways: await wide(page), small, errors });
  },
  // the page of a reel that failed in its first second, whose maker's words are read a second later: the answers are acted, the page is the real one
  async failed(shape) {
    const { page } = await open(shape), words = 'what happens to a boy whose stepdad comes in at night'; let asks = 0, since = 0, made = null;
    await page.goto(`${site}/`); await page.fill('#mynotes-box', 'how does a tent zip close so tightly'); await wait(500); await page.click('#mynotes-make');
    for (let i = 0; i < 60 && !made; i++) { await wait(250); if (/\/r\//.test(page.url())) made = page.url().split(/[?#]/)[0]; }
    if (!made) { tell(`failed ${shape}`, 'no reel to act on'); return; }
    await page.addInitScript(([own, said]) => { try { sessionStorage.setItem('pixelreel-said', JSON.stringify({ id: own, notes: [said] })); } catch { /* none */ } }, [made.split('/r/')[1], words]);
    await page.route('**/play.json*', (route) => { asks++; since ||= Date.now(); return route.fulfill({ json: { state: 'failed', title: 'Your reel', error: 'It did not work this time. Try again.', ...(Date.now() - since > 900 ? { moment: 'child' } : {}) } }); });
    await page.goto(made); const over = () => page.evaluate(() => { const one = document.getElementById('watch-urgent'); return one && !one.hidden ? [one.dataset.kind, one.innerText.replace(/\s+/g, ' ')] : null; });
    const first = await over(); await wait(6000); const after = await over(); await page.screenshot({ path: `${out}/failed-${shape}.png` }); await wait(15000); tell(`failed ${shape}`, { first, after, asks });
  },
  async empty(shape) {
    const { page } = await open(shape); await page.goto(`${site}/yours`); await wait(1500); await page.screenshot({ path: `${out}/empty-${shape}.png` });
    tell(`empty ${shape}`, { at: new URL(page.url()).pathname, says: (await page.innerText('main')).replace(/\s+/g, ' ').slice(0, 200), sideways: await wide(page) });
  },
  async paying(shape) {
    const { page } = await open(shape);
    await page.goto(`${site}/account/google?back=%2Fyou`); await page.fill('input[name=email]', `pat${shape}${Date.now().toString(36)}@gmail.com`); await page.keyboard.press('Enter'); await page.waitForURL((u) => u.pathname === '/you');
    const heads = () => page.evaluate(() => [...document.querySelectorAll('h1')].filter((one) => one.checkVisibility()).map((one) => one.innerText.replace(/\s+/g, ' ').trim()));
    await page.goto(`${site}/plans`); const first = await page.evaluate(() => ({ priced: document.documentElement.dataset.priced ?? 'known', prices: [...document.querySelectorAll('[data-price]')].slice(0, 3).map((one) => one.textContent) }));
    await page.waitForSelector('html[data-account=in]'); await wait(900); const plans = await heads(); await page.screenshot({ path: `${out}/plans-${shape}.png` });
    await page.click('[data-plan=small] [data-choose]'); await page.waitForSelector('#till-pay:not([hidden])'); await wait(700); const step = await heads(); await page.screenshot({ path: `${out}/step-${shape}.png` });
    // the line dies as they press Pay: it is said, and the keys come back
    await page.route('**/account/plan/**', (route) => route.abort()); await page.click('#till-go'); await wait(1800); await page.screenshot({ path: `${out}/dies-${shape}.png` });
    const died = await page.evaluate(() => ({ says: [...document.querySelectorAll('[role=status], [role=alert]')].filter((one) => one.checkVisibility() && one.textContent.trim()).map((one) => one.textContent.trim()), pay: !document.getElementById('till-go').disabled }));
    await page.unroute('**/account/plan/**'); await page.click('#till-go'); const after = await page.waitForURL((u) => !u.pathname.startsWith('/plans')).then(() => 'goes on to pay', () => 'stays');
    tell(`paying ${shape}`, { first, plans, step, died, after });
    // the price is in the money of whoever looks from the first: by the time where they are, before the service has said anything
    const there = {};
    for (const [zone, name] of [['America/New_York', 'us'], ['Europe/Paris', 'fr']]) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: zone, serviceWorkers: 'block' }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
      const away = await context.newPage(); let let_go = null; await away.route('**/account/plans*', async (route) => { await new Promise((ok) => { let_go = ok; setTimeout(ok, 6000); }); await route.continue(); });
      await away.goto(`${site}/plans`); await wait(900); const see = () => away.evaluate(() => ({ priced: document.documentElement.dataset.priced ?? 'known', prices: [...document.querySelectorAll('[data-price]')].slice(0, 2).map((one) => `${one.textContent}${getComputedStyle(one.closest('strong') ?? one).visibility === 'hidden' ? ' (hidden)' : ''}`) }));
      const before = await see(); if (shape === 'phone') await away.screenshot({ path: `${out}/price-${name}.png` }); let_go?.(); await wait(1500); there[name] = [before, await see()]; await context.close();
    }
    tell(`prices ${shape}`, there);
  },
  // fire and gas (1259): what is said as it is typed, and that its reel is made, with reels left and with none
  async danger(shape) {
    const { page } = await open(shape), said = {}; await page.goto(`${site}/`);
    const lines = () => page.evaluate(() => [...document.querySelectorAll('.urgent')].filter((one) => one.checkVisibility()).map((one) => one.innerText.replace(/\s+/g, ' ').trim()));
    const ask = async (words, shot) => {
      await page.goto(`${site}/`); await page.fill('#mynotes-box', words); await wait(700); const typed = await lines(); if (shot) await page.screenshot({ path: `${out}/danger-${shot}-${shape}.png` });
      const was = page.url(); await page.click('#mynotes-make'); let went = 'nowhere';
      for (let i = 0; i < 60; i++) { await wait(250); if (page.url() !== was && /\/r\//.test(page.url())) { await wait(1800); went = 'its reel is being made'; break; } const at = await page.evaluate(() => document.getElementById('mynotes-says')?.textContent ?? '').catch(() => ''); if (/Sign in|all your/.test(at)) { await wait(500); went = 'turned away'; break; } }
      const after = await lines(), sideways = await wide(page); if (shot) await page.screenshot({ path: `${out}/danger-${shot}-after-${shape}.png` }); await page.keyboard.press('Escape'); return { typed, went, after, sideways };
    };
    said.left = { car: await ask('my car is on fire', 'car') };
    await page.evaluate(async () => { for (const one of ['how do kettles work', 'how do clocks work', 'how do locks work']) await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' }, body: JSON.stringify({ notes: [one] }) }); });
    said.none = { engines: await ask('how do fire engines work'), boiler: await ask('my boiler is on fire', 'boiler'), gas: await ask('I can smell gas', 'gas'), dizzy: await ask('our boiler is banging and we all feel dizzy'), smoke: await ask('theres smoke coming under my bedroom door', 'smoke'), sinking: await ask('my mate fell in the canal and cant swim'), wire: await ask('a power line has come down on our car', 'wire'), exploded: await ask('the boiler exploded'), broken: await ask('my gas pipe is broken') };
    said.calm = {}; for (const words of ['why does my boiler bang when it starts up', 'how do gas meters work', 'what is a fire door for']) said.calm[words] = (await ask(words)).after;
    tell(`danger ${shape}`, said);
  },
  // a photographed letter about a gas leak, given to Reelie: he opens its own page and acts out none of it (the third stand, whose film says so)
  async leak(shape) {
    const { page } = await open(shape), at = site.replace('9500', '9700'), paper = await page.context().newPage(); await paper.setViewportSize({ width: 700, height: 980 });
    await paper.setContent('<body style="font:26px/1.5 Arial;padding:50px;background:#fff"><b style="font-size:34px">Gas leak in Mill Lane</b><p>There is a gas leak in your street.<p>You must leave your home now.</body>'); await paper.screenshot({ path: `/tmp/leak-${shape}.png` }); await paper.close();
    await page.goto(`${at}/`); await wait(1200); if (await page.locator('#munch-ask:visible').count()) { await page.click('#munch-ask'); await page.waitForSelector('.munch[data-fed]'); await wait(1200); }
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('.munch-yours')]); await chooser.setFiles(`/tmp/leak-${shape}.png`); await page.waitForSelector('[data-own=held]'); await wait(700);
    await page.click('.munch-go'); const steps = []; let went = 'stayed';
    for (let i = 0; i < 180; i++) { await wait(250); if (/\/r\//.test(page.url())) { went = 'its own page'; break; } const now = await page.evaluate(() => document.querySelector('[data-own]')?.dataset.own ?? 'none').catch(() => 'moving'); if (steps.at(-1) !== now) steps.push(now); if (now === 'out') { await wait(1500); break; } }
    await wait(2500); await page.screenshot({ path: `${out}/leak-${shape}.png` }); tell(`leak ${shape}`, { steps, went, says: await page.evaluate(() => [...document.querySelectorAll('.urgent')].filter((one) => one.checkVisibility()).map((one) => one.innerText.replace(/\s+/g, ' ').trim())) });
  },
  // the whole of a photo is seen before he asks "Name covered?": a square of its own colour in each corner, counted on the screen
  async corners(shape) {
    const seen = {}, INKS = { topLeft: [255, 0, 0], topRight: [0, 200, 0], bottomLeft: [0, 0, 255], bottomRight: [255, 0, 255] };
    for (const [kind, w, h] of [['wide', 1600, 700], ['tall', 700, 2200], ['page', 1000, 1414], ['three', 1000, 1414]]) {
      const { page, context } = await open(shape), paper = await context.newPage(); await paper.setViewportSize({ width: w, height: h });
      const size = Math.round(Math.min(w, h) / 12), box = (name, at) => `<div style="position:absolute;${at};width:${size}px;height:${size}px;background:rgb(${INKS[name]})"></div>`;
      await paper.setContent(`<body style="margin:0;background:#fff;font:${size}px Arial"><p style="margin:${size * 2}px">Dear Reader, three books are late.</p>${box('topLeft', 'left:0;top:0')}${box('topRight', 'right:0;top:0')}${box('bottomLeft', 'left:0;bottom:0')}${box('bottomRight', 'right:0;bottom:0')}</body>`);
      await paper.screenshot({ path: `/tmp/corner-${kind}-${shape}.png` });
      await page.goto(`${site}/`); await wait(1200); if (await page.locator('#munch-ask:visible').count()) { await page.click('#munch-ask'); await page.waitForSelector('.munch[data-fed]'); await wait(1200); }
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('.munch-yours')]); await chooser.setFiles(kind === 'three' ? ['wide', 'tall', 'page'].map((one) => `/tmp/corner-${one}-${shape}.png`) : `/tmp/corner-${kind}-${shape}.png`); await page.waitForSelector('[data-own=held]'); await wait(1200);
      const shot = await page.screenshot({ path: `${out}/corner-${kind}-${shape}.png` });
      seen[kind] = await paper.evaluate(async ([data, inks]) => { const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode(); const c = document.createElement('canvas'); c.width = image.width; c.height = image.height; const x = c.getContext('2d'); x.drawImage(image, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, many = Object.fromEntries(Object.keys(inks).map((one) => [one, 0]));
        for (let i = 0; i < d.length; i += 4) for (const [one, ink] of Object.entries(inks)) if (Math.abs(d[i] - ink[0]) + Math.abs(d[i + 1] - ink[1]) + Math.abs(d[i + 2] - ink[2]) < 60) many[one]++; return many; }, [shot.toString('base64'), INKS]);
      seen[kind].asks = (await page.innerText('#munch-bubble').catch(() => '')).split('\n')[0]; await context.close();
    }
    tell(`corners ${shape}`, seen);
  },
  // buying signed out, moving up, stopping, the account's own page, and deleting it: the pages of batch fourteen, joined
  async whole(shape) {
    const { page } = await open(shape), broke = [], shots = [], shot = async (name) => { await page.screenshot({ path: `${out}/whole-${shape}-${name}.png` }); shots.push([name, await wide(page)]); };
    page.on('pageerror', (e) => broke.push(e.message.slice(0, 120)));
    const seen = () => page.evaluate(() => ({ focus: document.activeElement?.id || document.activeElement?.innerText?.slice(0, 40), says: [...document.querySelectorAll('[role=status], [role=alert]')].filter((one) => one.checkVisibility() && one.textContent.trim()).map((one) => one.textContent.trim()) }));
    await page.goto(`${site}/plans`); await page.waitForSelector('html[data-account=out]'); await wait(900); await shot('prices');
    await page.click('[data-plan=small] [data-choose]'); await wait(1200); await shot('signin'); const panel = await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((one) => one.innerText.replace(/\s+/g, ' ').slice(0, 400)));
    await page.goto(`${site}/account/google?back=%2Fyou`); await page.fill('input[name=email]', `ada${shape}${Date.now().toString(36)}@gmail.com`); await page.keyboard.press('Enter'); await page.waitForURL((u) => u.pathname === '/you');
    const buy = async (id, name) => {
      await page.goto(`${site}/plans`); await page.waitForSelector('html[data-account=in]'); await wait(1500); const kept = await page.locator('#till-pay').isVisible(); if (!kept) await page.click(`[data-plan=${id}] [data-choose]`); await page.waitForSelector('#till-pay:not([hidden])'); await wait(700); await shot(name);
      const words = await page.evaluate(() => document.getElementById('till-pay').innerText.replace(/\s+/g, ' ').slice(0, 500)) + (kept ? ' [already open: it was remembered]' : '');
      if (await page.locator('#till-move').isVisible()) { await page.locator('#till-sure').check({ force: true }); await wait(400); }
      await page.click('#till-go'); await page.waitForURL(/\/pay\/|#paid|\/$/); if (/\/pay\//.test(page.url())) { await page.click('#pays'); await page.waitForURL((u) => u.href.startsWith(site) && u.pathname === '/'); } await wait(900); return words;
    };
    const first = await buy('small', 'step'), up = await buy('big', 'moving');
    await page.evaluate(async () => { await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX', 'x-reel-place': 'GB' }, body: JSON.stringify({ about: 'How does a bike work?' }) }); });
    await page.goto(`${site}/you`); await page.waitForSelector('#you-out'); await wait(1500); await shot('account');
    await page.click('#you-close'); await wait(1200); await page.evaluate(() => document.getElementById('you-closing').scrollIntoView({ block: 'center', behavior: 'instant' })); await wait(300); await shot('closing'); const closing = await page.evaluate(() => document.getElementById('you-closing').innerText.replace(/\s+/g, ' ').slice(0, 500)); await page.click('#you-keep'); await wait(600);
    const stop = page.locator('button:visible', { hasText: 'Stop paying' }).first(); let stopped = 'no such key'; if (await stop.count()) { await stop.focus(); await page.keyboard.press('Enter'); await wait(1400); await page.keyboard.press('Enter'); await wait(900); stopped = await page.evaluate(() => document.getElementById('you-plan')?.innerText.replace(/\s+/g, ' ').slice(0, 200)); await shot('stopped'); }
    const at = await seen();
    await page.goto(`${site}/account/delete`); await page.waitForSelector('#leave-in:not([hidden])'); await wait(1200); await shot('delete'); await page.click('#leave-go'); await wait(1000); await shot('sure'); const ask = await page.evaluate(() => document.getElementById('leave-ask').innerText.replace(/\s+/g, ' '));
    await page.click('#leave-yes'); await wait(6500); await shot('gone'); const gone = await seen();
    await page.goto(`${site}/you`); await wait(1500); const after = await page.evaluate(() => document.documentElement.dataset.account);
    tell(`whole ${shape}`, { panel, first, up, closing, stopped, at, ask, gone, after, broke, sideways: shots.filter(([, w]) => w > 0) });
  },
  async words(shape) {
    const { page } = await open(shape); await page.goto(`${site}/app`); await wait(500); await page.screenshot({ path: `${out}/app-${shape}.png` });
    const lead = await page.evaluate(() => /No app shop[^<]*?\./.exec(document.body.innerText)?.[0]), res = await page.goto(`${site}//how`); await wait(300); await page.screenshot({ path: `${out}/slashes-${shape}.png` });
    tell(`words ${shape}`, { lead, slashes: [res.status(), page.url(), await page.title()], none: (await page.goto(`${site}//`)).status() });
    await page.goto(`${site}/terms`); tell(`terms ${shape}`, await page.evaluate(() => [...document.querySelectorAll('main li > strong, main li > p > strong')].map((one) => one.textContent)));
  }
};
const all = [], only = process.env.ONLY?.split(',');
for (const [job, shapes] of [['prices', ['small', 'phone', 'laptop']], ['ending', ['phone', 'laptop']], ['chat', ['small', 'phone', 'laptop']], ['longcry', ['phone', 'laptop']], ['pension', ['phone', 'laptop']], ['tabs', ['phone', 'small', 'laptop']], ['bar', ['laptop']], ['gone', ['phone', 'laptop']], ['check', ['phone', 'small', 'laptop']], ['plan', ['laptop', 'phone']], ['ticks', ['laptop', 'phone']], ['link', ['phone', 'laptop']], ['boiler', ['phone', 'laptop']], ['whole', ['phone', 'small', 'laptop']], ['words', ['phone']], ['front', ['phone', 'small', 'laptop']], ['eats', ['phone', 'laptop']], ['pen', ['small', 'phone', 'laptop']], ['app', ['small', 'phone', 'laptop']], ['rows', ['phone', 'laptop']], ['outprices', ['small', 'phone', 'laptop']], ['failed', ['phone', 'laptop']], ['shred', ['small', 'phone', 'laptop']], ['crowd', ['small', 'phone', 'laptop']], ['hills', ['small', 'phone', 'laptop']], ['sharedover', ['small', 'phone', 'laptop']], ['promise', ['phone', 'laptop']], ['telly', ['small', 'phone', 'laptop']], ['starts', ['phone', 'laptop']], ['inside', ['phone', 'small']], ['penfast', ['phone', 'small', 'laptop']], ['empty', ['phone', 'small', 'laptop']], ['paying', ['phone', 'laptop']], ['danger', ['phone', 'laptop']], ['leak', ['phone', 'laptop']], ['corners', ['small', 'phone', 'laptop']]]) for (const shape of shapes) if (!only || only.includes(job) || only.includes(`${job}-${shape}`)) all.push([job, shape]);
await Promise.all([0, 1, 2].map(async () => { for (let next = all.shift(); next; next = all.shift()) { const t = Date.now(); try { await JOBS[next[0]](next[1]); } catch (err) { console.log(`${next.join(' ')} did not get there: ${err.message.split('\n')[0]}`); } console.log(`  (${next.join(' ')} ${Math.round((Date.now() - t) / 1000)} s)`); } }));
await browser.close();
