// Somebody who opens everything in a new tab: Ctrl and a click, or the wheel pressed, on every link of every page.
// Does a new tab open, at the right place, and does this page stay just as it was?
// sheet: 300 wide, 6 of them, /x-/
process.env.KIT_BRAKE_MS = '420000';
process.env.STAND_FILE = 'real-life/stand-now.mjs';
const { chromium, sleep, stand } = await import('./kit.mjs');
const say = (w) => console.log(`[ctrl] ${w}`);
const here = await stand(8800, { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1' });
const PAGES = ['/', '/how', '/watch/pension-letter', '/plans', '/bank', '/app', '/claude', '/privacy', '/terms', '/press', '/you', '/yours', '/credits', '/nowhere'];
let next = 0;
let n = 0;
let bad = 0;
const jobs = [];
for (const path of PAGES) for (const way of ['ctrl', 'wheel']) jobs.push({ path, way });
const b = await chromium.launch();
const done = new Set();
const panels = (p) => p.evaluate(() => document.querySelectorAll('dialog[open]').length).catch(() => -1);
const plain = (u) => u.replace(here.url, '');
const one = async ({ path, way }) => {
  const c = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  await c.route((u) => u.hostname !== 'localhost', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'elsewhere' }));
  const p = await c.newPage();
  p.setDefaultTimeout(5000);
  const faults = [];
  try {
    await p.goto(here.url + path, { waitUntil: 'load' });
    await sleep(1300);
    let k = 0;
    for (const a of await p.$$('a[href]')) {
      const i = await a.evaluate((x) => ({
        href: x.href, words: (x.getAttribute('aria-label') || x.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 34), dl: x.hasAttribute('download'),
        seen: x.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && x.getBoundingClientRect().width > 3 && !x.closest('[inert]')
      })).catch(() => null);
      if (!i?.seen || i.dl || /^(mailto|tel|sms|javascript):/.test(i.href)) continue;
      const id = `${way} ${i.href} ${i.words}`;
      if (done.has(id)) continue;
      done.add(id);
      if (++k > 45) break;
      n++;
      const was = p.url();
      const before = await panels(p);
      const popup = c.waitForEvent('page', { timeout: 1800 }).catch(() => null);
      const how = way === 'ctrl' ? { modifiers: ['Control'] } : { button: 'middle' };
      const did = await a.click({ ...how, timeout: 2500, noWaitAfter: true }).then(() => '', (e) => e.message.split('\n')[0].slice(0, 70));
      if (did) { faults.push(`"${i.words}" could not be pressed: ${did}`); continue; }
      const q = await popup;
      await sleep(120);
      if (!q) faults.push(`"${i.words}" opened no new tab (${plain(i.href)})`);
      else {
        await q.waitForLoadState('commit').catch(() => {});
        const at = q.url();
        if (at.split('#')[0] !== i.href.split('#')[0] && at !== 'about:blank') faults.push(`"${i.words}" went to ${plain(at)} not ${plain(i.href)}`);
        await q.close();
      }
      if (p.url() !== was) { faults.push(`"${i.words}" took THIS page away, to ${plain(p.url())}`); break; }
      if (await panels(p) !== before) { faults.push(`"${i.words}" opened a panel here too`); await p.keyboard.press('Escape'); await sleep(300); }
    }
  } catch (e) { faults.push(`?? ${e.message.split('\n')[0].slice(0, 120)}`); }
  if (faults.length) bad++;
  say(`${faults.length ? '!!' : 'ok'} ${way} ${path}: ${faults.slice(0, 8).join(' | ') || 'every one in a tab of its own'}`);
  await c.close();
};
await Promise.all([0, 1, 2, 3].map(async () => { while (next < jobs.length) await one(jobs[next++]); }));
say(`== ${n} links pressed; ${bad} pages of ${jobs.length} have something`);
await b.close();
await here.stop();
process.exit(0);
