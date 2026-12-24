// What a teacher really gets when she copies the words of a film into her worksheet, and what a browser's own reading view makes of each page. Live, looked at only.
import { execFileSync } from 'node:child_process';
process.env.KIT_BRAKE_MS = '240000';
const { chromium, sleep } = await import('./kit.mjs');
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const site = 'https://pixelreel.pro', out = `${process.argv[3]}/copy`, say = (w) => console.log(`[copy] ${w}`); mkdirSync(out, { recursive: true });
try { execFileSync('npm', ['install', '--prefix', '/tmp/reading', '--no-audit', '--no-fund', '@mozilla/readability@0.6.0'], { timeout: 60000 }); } catch (e) { say(`no reading view: ${e.message.slice(0, 100)}`); }
let reading = ''; try { reading = readFileSync('/tmp/reading/node_modules/@mozilla/readability/Readability.js', 'utf8'); } catch { /* not there */ }
const b = await chromium.launch({ channel: 'chromium', headless: true });
const c = await b.newContext({ viewport: { width: 1280, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'], locale: 'en-GB', timezoneId: 'Europe/London', bypassCSP: true });
await c.route(/google-analytics|googletagmanager/, (r) => r.abort()); await c.route((u) => u.hostname === 'pixelreel.pro', (r) => (['GET', 'HEAD'].includes(r.request().method()) ? r.continue() : r.abort()));
const p = await c.newPage(), clip = async () => { await p.keyboard.press('Control+c'); await sleep(300); return p.evaluate(async () => { const i = (await navigator.clipboard.read())[0]; const t = async (k) => (i.types.includes(k) ? (await i.getType(k)).text() : ''); return { plain: await t('text/plain'), html: await t('text/html') }; }).catch((e) => ({ plain: `!! ${e.message.slice(0, 100)}`, html: '' })); };
const shown = (t, n = 700) => JSON.stringify(t.slice(0, n));
for (const path of ['/watch/offside-rule', '/watch/pension-letter', '/how', '/plans', '/terms', '/privacy', '/']) {
  await p.goto(site + path, { waitUntil: 'load' }); await sleep(2500);
  if (/watch/.test(path)) {
    const which = await p.evaluate(() => { const w = [...document.querySelectorAll('main section, main ol, main article')].filter((e) => /last defender|pension/i.test(e.innerText) && e.querySelectorAll('h3').length > 3).sort((x, y) => x.innerText.length - y.innerText.length)[0]; if (!w) return 'NO WORDS FOUND'; getSelection().selectAllChildren(w); return `${w.localName}.${w.className}`; });
    const got = await clip(); say(`${path}, the words of the film (${which}): ${shown(got.plain, 900)}`); say(`   into Word: ${got.html.length} letters of markup, ${(got.html.match(/background-color/g) ?? []).length} colours behind, ${(got.html.match(/<svg|<canvas|<img/g) ?? []).length} pictures, letters called ${[...new Set([...got.html.matchAll(/font-family:\s*([^;"]+)/g)].map((m) => m[1].slice(0, 30)))].slice(0, 3).join(' / ')}`); writeFileSync(`${out}/${path.replace(/\W+/g, '-')}.html`, got.html);
  }
  await p.evaluate(() => getSelection().removeAllRanges()); await p.locator('h1').first().click({ clickCount: 3 }).catch(() => {}); const line = await clip(); say(`${path}, three clicks on the title: ${shown(line.plain, 160)}`);
  await p.evaluate(() => getSelection().removeAllRanges()); await p.locator('main').first().focus().catch(() => {}); await p.keyboard.press('Control+a'); const all = await clip(); say(`${path}, everything: ${all.plain.length} letters: ${shown(all.plain.replace(/\n{2,}/g, '\n'), 600)}`);
  if (reading) { const r = await p.evaluate((code) => { const R = new Function(`${code}; return Readability;`)(), a = new R(document.cloneNode(true)).parse(); return a ? { title: a.title, by: a.byline, n: a.length, text: a.textContent.replace(/\s+/g, ' ').trim() } : null; }, reading).catch((e) => ({ title: `!! ${e.message.slice(0, 120)}` })); say(`${path}, the browser's own reading view: ${r ? `"${r.title}"${r.by ? ` by ${r.by}` : ''}, ${r.n} letters: ${shown(r.text ?? '', 420)}` : 'NONE: no reading view is offered'}`); }
}
await b.close(); process.exit(0);
