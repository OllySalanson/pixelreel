// Inside an older Playwright box: each kind of page opened, then opened again at the same address.
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const { webkit, devices } = createRequire('/work/visit.mjs')('playwright'), tag = process.argv[2], nap = (ms) => new Promise((r) => setTimeout(r, ms)), names = JSON.parse(readFileSync('/work/names.json', 'utf8'));
const PATHS = ['/', '/plans', '/how', '/yours'];
async function once(k, path) {
  const browser = await webkit.launch(), context = await browser.newContext({ ...devices['iPhone SE'], locale: 'en-GB', viewport: { width: 375, height: 553 } }), page = await context.newPage(), url = `http://localhost:${8920 + k}${path}`; let crash = '', first = 'first opened', second = '';
  page.on('crash', () => { crash = ' CRASHED'; });
  await page.goto(url, { timeout: 6000 }).catch(() => { first = 'FIRST HUNG'; }); await nap(1200);
  if (first === 'first opened') { const t = Date.now(); second = await page.goto(url, { timeout: 4000 }).then(() => `, second opened ${Date.now() - t} ms`, (e) => `, SECOND ${/crash/i.test(e.message) ? 'CRASHED' : 'HUNG'}`); }
  await Promise.race([browser.close(), nap(3000)]); return `${path} ${/HUNG|CRASH/.test(first + second) ? `${first}${second}` : 'fine'}`;
}
const said = names.map(() => []); let next = 0; const jobs = ['/', '/', '/plans', '/how', '/yours'].flatMap((p) => names.map((n, k) => [k, p]));
await Promise.all([0, 1, 2].map(async () => { while (next < jobs.length) { const [k, p] = jobs[next++]; said[k].push(await once(k, p).catch((e) => e.message.slice(0, 60))); if (said[k].length === 5) console.log(`[box ${tag}] ${names[k]}: ${said[k].join(' | ')}`); } }));
names.forEach((n, k) => { if (said[k].length < 5) console.log(`[box ${tag}] ${n}: ${said[k].join(' | ')}`); }); process.exit(0);
