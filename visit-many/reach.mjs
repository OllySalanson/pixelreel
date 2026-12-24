// reach.mjs <site> <out>: every key of every page brought into sight, and whether a finger put on its middle would press it, or something else that lies over it
import { chromium } from 'playwright'; import { writeFileSync } from 'node:fs';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms)), all = [];
const head = { origin: site, 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' };
const made = await (await fetch(`${site}/try`, { method: 'POST', headers: head, body: JSON.stringify({ notes: ['volcano for the fingers'] }) })).json();
for (let i = 0; i < 200 && (await (await fetch(`${site}/r/${made.id}/play.json`)).json()).state !== 'ready'; i++) await wait(200);
const OUT = ['/', '/examples', '/how', '/plans', '/terms', '/privacy', '/credits', '/bank', '/claude', '/press', '/not-a-page', `/r/${made.id}`, '/app', '/account'], IN = ['/', '/examples', '/you', '/yours', '/plans', '/app', '/account/delete', '/account/stop'];
const PHONES = { iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1', android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', laptop: undefined };
const reach = async () => {
  const seen = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && [...el.getClientRects()].some((r) => r.width > 3 && r.height > 3), name = (el) => (el ? `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}` : ''}` : 'nothing'), bad = []; let tried = 0;
  for (const el of document.querySelectorAll('a[href], button:not(:disabled), input:not([type=hidden], :disabled), select, textarea, summary, [role=button]')) {
    if (!seen(el) || el.closest('[aria-hidden=true], [inert]') || getComputedStyle(el).pointerEvents === 'none') continue;
    const own = el.closest('label') ?? ((el.id && document.querySelector(`label[for="${el.id}"]`)) || null), on = own && !seen(el) ? own : el;
    on.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); await new Promise((r) => requestAnimationFrame(() => r()));
    const r = [...on.getClientRects()].sort((a, b) => b.width * b.height - a.width * a.height)[0]; if (!r) continue; const x = r.left + r.width / 2, y = r.top + r.height / 2; tried++;
    const hit = x < 0 || y < 0 || x >= innerWidth || y >= innerHeight ? null : document.elementFromPoint(x, y);
    if (!hit || !(on.contains(hit) || hit.contains(on) && hit.tagName === 'LABEL' || own?.contains(hit) || hit.closest('a, button, label') === on)) bad.push([(el.getAttribute('aria-label') ?? el.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 40) || name(el), hit ? `under ${name(hit)}` : `out of sight at ${Math.round(x)},${Math.round(y)}`]);
  }
  scrollTo({ top: 0, behavior: 'instant' }); return { tried, bad };
};
for (const [shape, width, height] of [['iphone', 390, 844], ['android', 412, 800], ['laptop', 1366, 768]]) {
  const mobile = width < 600, context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block', userAgent: PHONES[shape] });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  const page = await context.newPage(); page.setDefaultTimeout(20000);
  const visit = async (who, path) => { try { await page.goto(site + path); await wait(2200); const said = await page.evaluate(reach); all.push({ shape, who, path: path.replace(made.id, 'ID'), ...said }); if (path === '/app') await page.screenshot({ path: `${out}/${shape}-${who}-app.jpg`, type: 'jpeg', quality: 45 }); } catch (err) { all.push({ shape, who, path, failed: err.message.split('\n')[0].slice(0, 160) }); } };
  for (const path of OUT) await visit('out', path);
  try { await page.goto(`${site}/account/google?back=%2Fyou`); await page.fill('input[name=email]', `reach${shape}@gmail.com`); await page.keyboard.press('Enter'); await page.waitForURL((u) => u.pathname === '/you'); await page.waitForSelector('html[data-account=in]'); await wait(600); for (const path of IN) await visit('in', path); } catch (err) { all.push({ shape, who: 'in', failed: err.message.split('\n')[0] }); }
  await context.close();
}
writeFileSync(`${out}/reach.json`, JSON.stringify(all)); console.log(all.map((one) => `${one.shape} ${one.who} ${one.path ?? ''} ${one.failed ?? `${one.tried} keys, ${one.bad.length} out of reach ${one.bad.length ? JSON.stringify(one.bad.slice(0, 8)) : ''}`}`).join('\n')); await browser.close();
