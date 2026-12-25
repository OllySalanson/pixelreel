import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms)), axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const pages = [['home', '/'], ['wall', '/examples'], ['how', '/how'], ['prices', '/plans'], ['answer', '/watch/why-does-popcorn-pop'], ['playing', '/watch/why-does-popcorn-pop', async (page) => { await page.locator('.reel').getByRole('button', { name: /^Play/ }).filter({ visible: true }).first().click(); await wait(6500); }],
  ['claude', '/claude'], ['press', '/press'], ['privacy', '/privacy'], ['terms', '/terms'], ['bank', '/bank'], ['credits', '/credits'], ['yours', '/yours'], ['you', '/you'], ['app', '/app'], ['lost', '/not-a-page'],
  ['easier', '/terms', (page) => page.locator('.foot-key[data-open="comfort"]').click()], ['country', '/terms', (page) => page.locator('.foot-key[data-open="place"]').click()], ['voices', '/', (page) => page.locator('[data-open="voicing"]').filter({ visible: true }).first().click()],
  ['making', '/', async (page) => { await page.locator('textarea, [contenteditable="true"]').first().fill('Why do cats purr when they are happy?'); await page.keyboard.press('Enter'); await wait(2500); }]];
if (process.env.ONLY) for (let i = pages.length - 1; i >= 0; i--) if (!process.env.ONLY.split(' ').includes(pages[i][0])) pages.splice(i, 1);
const all = new Map(), maybe = new Map(); let looked = 0;
for (const paper of ['day', 'night']) for (const [shape, width, height] of [['phone', 390, 844], ['laptop', 1280, 800]]) for (const [name, path, act] of pages) {
  const context = await browser.newContext({ viewport: { width, height }, bypassCSP: true, colorScheme: paper === 'night' ? 'dark' : 'light', locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block', reducedMotion: 'reduce' }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  const page = await context.newPage(); page.setDefaultTimeout(9000);
  try {
    await page.goto(site + path); await page.evaluate(() => document.fonts.ready); await wait(500); if (act) { await act(page); await wait(600); }
    await page.evaluate(axe); const said = await page.evaluate(() => axe.run(document, { resultTypes: ['violations', 'incomplete'], runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } })); looked += 1;
    for (const [into, list] of [[all, said.violations], [maybe, said.incomplete]]) for (const rule of list) for (const node of rule.nodes) { const key = `${rule.impact} ${rule.id} | ${String(node.target).slice(0, 90)} | ${(node.any[0]?.message ?? node.all[0]?.message ?? node.none[0]?.message ?? '').replace(/\s+/g, ' ').slice(0, 170)}`; into.set(key, [...(into.get(key) ?? []), `${paper[0]}-${shape[0]}-${name}`]); }
    if (name === 'making' || name === 'voices') await page.screenshot({ path: `${out}/${paper}-${shape}-${name}.jpg`, type: 'jpeg', quality: 45 });
  } catch (error) { console.log('MISSED', paper, shape, name, error.message.split('\n')[0]); }
  await context.close();
}
console.log(looked, 'looks,', all.size, 'faults,', maybe.size, 'it could not tell'); for (const [key, at] of [...all].sort()) console.log('FAULT', key, '|', at.length, at.slice(0, 5).join(' '));
const kinds = new Map(); for (const [key, at] of maybe) { const rule = key.split(' | ')[0]; kinds.set(rule, [...(kinds.get(rule) ?? []), `${key.split(' | ')[1]} (${at[0]})`]); } for (const [rule, list] of kinds) console.log('maybe', rule, list.length, list.slice(0, 5).join('; '));
await browser.close();
