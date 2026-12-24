// Ways of being nobody plans for: the page translated by the browser, a phone with no room left, eleven tabs, a borrowed library computer.
import { ask, AS_LIVE, finish, LAPTOP, madeReel, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500', PIXELREEL_FLOW_READY: '30' });
// what Chrome's Translate does to a page: every piece of text goes inside two <font> elements with other words in it, now and as the page changes
const translate = (page) => page.evaluate(() => {
  const words = (t) => t.replace(/[A-Za-z']+/g, (w) => `${w}en`), skip = 'script,style,textarea,input,svg,canvas,[translate=no],.notranslate,font';
  const one = (node) => { if (!node.nodeValue.trim() || node.parentElement?.closest(skip)) return; const f = document.createElement('font'), g = document.createElement('font'); f.style.verticalAlign = g.style.verticalAlign = 'inherit'; g.textContent = words(node.nodeValue); f.append(g); node.replaceWith(f); };
  const all = (root) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), found = []; while (w.nextNode()) found.push(w.currentNode); found.forEach(one); };
  all(document.body);
  document.documentElement.classList.add('translated-ltr'); document.documentElement.lang = 'de';
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.isConnected) { if (n.nodeType === 3) one(n); else if (n.nodeType === 1 && n.tagName !== 'FONT') all(n); } }).observe(document.body, { childList: true, subtree: true, characterData: true });
});
const sent = (s) => { const got = []; s.page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/try')) got.push(r.postData()?.slice(0, 160)); }); return got; };
await together(
  async () => story('translated-ready', { who: 'Lucia, who reads the site through her browser\'s Translate, taps a question that is ready', out, url: here.url, device: LAPTOP }, async (s) => {
    const got = sent(s);
    await s.step('Opens the front page, and it is translated', async () => { await s.page.goto(here.url); await sleep(1500); await translate(s.page); await sleep(500); return (await s.page.locator('#mynotes-try').innerText().catch(() => s.page.locator('.mynotes-try-list').innerText())).slice(0, 160); });
    await s.step('Taps the first question', async () => { await s.page.locator('button[data-try-note]:visible').first().click(); await sleep(6000); return s.look(); });
    if (!(await s.look()).path.startsWith('/r/')) await s.step('Nothing plays, so she presses Make it', async () => { await s.page.locator('#mynotes-make').click().catch(() => {}); await sleep(6000); return s.look(); });
    await s.step('What was sent', async () => got.join(' | ') || 'nothing', { shot: false });
    const l = await s.look();
    s.end(/en\b.*en\b/.test(got[0] ?? '') || !l.path.startsWith('/r/') ? 'annoying' : 'fine', `sent ${got[0]}; ${l.path}`);
  }),
  async () => story('translated-watching', { who: 'Lucia again: a reel she was sent, translated', out, url: here.url, device: LAPTOP }, async (s) => {
    const made = await madeReel(here.url).catch(async () => null);
    await s.step('Opens it, and it is translated', async () => { await s.page.goto(made?.url ?? here.url); await sleep(1500); await translate(s.page); await sleep(300); });
    await s.step('Plays it', async () => { await s.page.locator('#watch .reel-big').click(); await sleep(6000); return s.look(); });
    for (const n of [1, 2, 3]) await s.step(`Next, ${n}`, async () => { await s.page.keyboard.press('ArrowRight'); await sleep(2500); return (await s.look()).words; });
    await s.step('Pause, and what its buttons say', async () => { await s.page.keyboard.press('Space'); await sleep(500); return s.page.locator('#watch .reel-keys').innerText(); });
    s.end(s.faults.length ? 'annoying' : 'look', `${s.faults.length} faults`);
  }),
  async () => story('no-room-left', { who: 'Kev, whose phone has 11 MB left and will keep nothing', out, url: here.url, setup: (c) => c.addInitScript(() => { Storage.prototype.setItem = function () { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); }; if (window.CacheStorage) CacheStorage.prototype.open = () => Promise.reject(new DOMException('Quota exceeded.', 'QuotaExceededError')); }) }, async (s) => {
    await s.step('Asks', async () => { await s.page.goto(here.url); await sleep(1200); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); await sleep(3000); return s.look(); });
    await s.step('It is ready', async () => { await s.until(() => document.querySelector('#watch .reel')?.classList.contains('big-shown') || document.querySelector('#watch .reel')?.classList.contains('is-playing'), null, 60000); await sleep(1500); return s.look(); });
    await s.step('Is anything said about not being able to keep it', async () => (await s.page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 700), { shot: false });
    await s.step('Closes it, and comes back for it', async () => { await s.page.goto(here.url); await sleep(1200); await s.page.goto(`${here.url}/yours`); await sleep(1500); return (await s.page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 300); });
    s.end('look', 'was he told his reel would not be kept');
  }),
  async () => story('eleven-tabs', { who: 'Priya, who never closes a tab: eleven of this site', out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    const made = []; for (let i = 0; i < 4; i++) made.push(await madeReel(here.url, 'My first morning at the cafe').catch(() => null));
    const where = ['/', '/', '/', '/yours', '/plans', '/you', '/how', ...made.filter(Boolean).map((m) => m.watch)];
    const tabs = [s.page];
    await s.step('Opens eleven', async () => { await s.page.goto(here.url); for (const w of where.slice(1)) { const p = await s.context.newPage(); s.watch(p, `${w}: `); tabs.push(p); await p.goto(here.url + w); } await sleep(1500); return `${tabs.length} tabs`; });
    await s.step('Plays two reels in two tabs', async () => { const reels = tabs.filter((t) => t.url().includes('/r/')); for (const t of reels.slice(0, 2)) await t.locator('#watch .reel-big').click(); await sleep(4000); const loud = await Promise.all(reels.map((t) => t.evaluate(() => `${[...window.__playing].filter((a) => !a.paused).length} ${document.querySelector('#watch .reel').className} ${document.querySelector('#watch .reel-time')?.innerText}`))); return `talking at once: ${loud.join(' | ')}`; });
    await s.step('Signs in, in the first', async () => { await tabs[0].bringToFront(); await signIn(s, 'priya@example.org'); await sleep(2500); return s.look(); });
    await s.step('What the other ten say about being signed in', async () => (await Promise.all(tabs.slice(1).map((t) => t.evaluate(() => `${location.pathname.replace(/[A-Za-z0-9_-]{22}/, '<id>')}:${document.documentElement.dataset.account ?? 'out'}`)))).join(' '));
    await s.step('Asks in the first, the same words half typed in the second', async () => { await tabs[1].locator('#mynotes-box').fill('My first morning at the cafe'); await sleep(400); await ask(s.page, 'My first morning at the cafe'); await sleep(2500); return `second tab's box: "${await tabs[1].locator('#mynotes-box').inputValue()}"`; });
    await s.step('Signs out in the last', async () => { const t = tabs[5]; await t.reload(); await sleep(1500); await t.locator('button:has-text("Sign out"):visible').first().click(); await sleep(4000); return (await Promise.all(tabs.map((p) => p.evaluate(() => `${location.pathname.replace(/[A-Za-z0-9_-]{22}/, '<id>')}:${document.documentElement.dataset.account ?? 'out'}`)))).join(' '); }, { on: tabs[5] });
    s.end('look', 'see the steps');
  })
);
await finish(out); await here.stop(); process.exit(0);
