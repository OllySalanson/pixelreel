// Somebody else answers. She presses Make it, and what comes back is not ours: a school filter's page, the host's own "Rate exceeded.", a bad gateway, nothing at all, half an answer. What does the page say to her, and are her words still there?
// The same for signing in by email, for the reel's own page as it waits, and for choosing a plan.
import { join } from 'node:path';
import { AS_LIVE, ask, browserOf, finish, LAPTOP, line, signIn, sleep, stand, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const HTML = '<!DOCTYPE html><html><head><title>Blocked</title></head><body><h1>This page is blocked</h1></body></html>', BLURBS = {
  'a filter\'s page, as good': [200, 'text/html', HTML], 'a filter\'s page, refused': [403, 'text/html', HTML], 'the host: Rate exceeded': [429, 'text/plain', 'Rate exceeded.'], 'the host: bad gateway': [502, 'text/html; charset=UTF-8', '<!DOCTYPE html><title>Error 502 (Server Error)!!1</title>'],
  'the host: no room': [503, 'text/plain', 'upstream connect error or disconnect/reset before headers'], 'nothing at all': [200, 'application/json', ''], 'half an answer': [200, 'application/json', '{"id":"abc","wat'], 'an answer of nothing': [200, 'application/json', 'null']
};
const seen = (page) => page.evaluate(() => { const at = [...document.querySelectorAll('[role=status], [role=alert], [aria-live], .mynotes-says, dialog[open] p')].filter((e) => e.offsetWidth && e.innerText.trim()).map((e) => e.innerText.trim().replace(/\s+/g, ' ').slice(0, 160)); return { says: [...new Set(at)].slice(0, 4).join(' / ') || 'nothing', box: document.querySelector('.mynotes textarea')?.value ?? 'no box', path: location.pathname.replace(/[\w-]{22}/, '<id>') }; });
const odd = (words) => (/JSON|token|undefined|null|TypeError|expected|parse|DOCTYPE|Unexpected/i.test(words) ? 'PROGRAMMER WORDS ' : '');
let port = 8860;
const each = (kind, tool, tell) => async () => {
  const l = await line(port++), names = Object.keys(BLURBS);
  for (const name of names) {
    const c = await (await browserOf(tool)).newContext({ ...LAPTOP, proxy: l.proxy, locale: 'en-GB' }), page = await c.newPage(); page.setDefaultTimeout(9000); l.state.instead = null;
    try { const r = await tell(page, (path) => { l.state.instead = (row, req) => (path.test(req.url.replace(/^http:\/\/[^/]+/, '')) ? BLURBS[name] : null); }, () => { l.state.instead = null; }); console.log(`[notours] ${kind}, ${name}: ${odd(r)}${r}`); await page.screenshot({ path: join(out, `${kind}-${name}`.replace(/\W+/g, '-') + '.jpg'), type: 'jpeg', quality: 55 }); } catch (e) { console.log(`[notours] ${kind}, ${name}: !! ${e.message.split('\n')[0]}`); }
    await c.close();
  }
};
const words = (s) => `says "${s.says}"; box "${s.box.slice(0, 40)}"; at ${s.path}`;
const make = async (page, filter, free) => { await page.goto(here.url); await sleep(900); filter(/^\/try/); await ask(page, 'How do I look after a tomato plant'); await sleep(5500); const first = await seen(page); free(); const k = page.locator('button:visible').filter({ hasText: /^Make it/ }).first(); let again = 'no Make it to press'; if (await k.count()) { await k.click({ timeout: 2500 }).catch(() => {}); await page.waitForURL(/\/r\//, { timeout: 5000 }).catch(() => {}); again = (await seen(page)).path; } return `${words(first)}; pressed again once it is well: ${again}`; };
const wait = async (page, filter, free) => { await page.goto(here.url); await sleep(700); await ask(page, 'How do I look after a tomato plant'); await page.waitForURL(/\/r\//, { timeout: 9000 }); await sleep(2500); filter(/play\.json|\/status|\/r\/[\w-]{22}($|\?|\/)/); await sleep(9000); const first = await seen(page); free(); await sleep(15000); const at = await page.evaluate(() => document.querySelector('#watch .reel')?.className); return `${words(first)}; fifteen seconds after it is well: ${at}`; };
const email = async (page, filter, free) => { await page.goto(here.url); await sleep(900); await page.locator('.top-account:visible').first().click(); await sleep(700); filter(/^\/account/); await page.locator('dialog[open] input[type=email]').fill('jo.not.ours@example.com'); await page.locator('dialog[open] input[type=email]').press('Enter'); await sleep(4000); const first = await seen(page); free(); return words(first); };
await together(each('make', 'chromium', make), each('make-firefox', 'firefox', make), each('wait', 'chromium', wait), each('email', 'chromium', email));
await finish(out); await here.stop(); process.exit(0);
