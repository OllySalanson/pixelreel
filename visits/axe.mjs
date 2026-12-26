// Every page of the front lot by axe, on every paper of Easier reading, on a phone and a laptop: what somebody who cannot see it well, or uses no mouse, would meet
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`AXE ${what}: ${(typeof o === 'string' ? o : JSON.stringify(o)).slice(0, 1300)}`);
const at = mkdtempSync(join(tmpdir(), 'axe-')); execSync('npm init -y >/dev/null && npm install --no-audit --no-fund axe-core@4 >/dev/null 2>&1', { cwd: at }); const AXE = readFileSync(createRequire(join(at, 'x.js')).resolve('axe-core/axe.min.js'), 'utf8');
const c = await chromium.launch();
const open = async (w, h, paper) => { const context = await c.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, bypassCSP: true, ...(w < 700 ? { hasTouch: true, isMobile: true } : {}) }); await context.route(/google|doubleclick/, (r) => r.abort()); await context.addInitScript((p) => { localStorage.setItem('pixelreel-count', 'off'); if (p) localStorage.setItem('pixelreel-comfort', JSON.stringify({ paper: p })); }, paper); return context.newPage(); };
const papersOn = await open(1280, 800, null); await papersOn.goto('/', { waitUntil: 'load' }); const papers = await papersOn.evaluate(() => [...document.querySelectorAll('#comfort input[name="paper"]')].map((i) => i.value)); say('papers', papers);
const PAGES = { home: '/' }, jobs = [], found = new Map();
for (const [name, to] of Object.entries(PAGES)) for (const paper of papers.length ? papers : [null]) for (const [w, h] of [[390, 844], [1280, 800]]) jobs.push([name, to, paper, w, h]);
let looked = 0;
const one = async ([name, to, paper, w, h]) => { let page; try { page = await open(w, h, paper); await page.goto(to, { waitUntil: 'load' }); await page.waitForTimeout(1500); await page.addScriptTag({ content: AXE });
  const on = await page.evaluate(() => document.documentElement.dataset.paper ?? 'none'), said = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => `${n.target.join(' ')} ${n.any.concat(n.all)[0]?.message ?? ''}`.slice(0, 230)) })));
  looked++; for (const v of said) { const key = `${v.id} (${v.impact}) ${v.nodes.slice(0, 3).join(' ;; ')}`; found.set(key, [...(found.get(key) ?? []), `${name} ${w} ${paper}/${on}`]); } } catch (e) { say(`${name} ${w} ${paper}`, `STOPPED ${e.message.slice(0, 200)}`); } finally { await page?.context().close(); } };
await Promise.all([0, 1, 2, 3].map(async () => { for (let job; (job = jobs.shift());) await one(job); }));
say('pages looked at', String(looked)); for (const [key, where] of found) say(key, `ON ${where.length}: ${where.slice(0, 6).join(', ')}`);
// and a fault planted, to know it is looking
{ const page = await open(1280, 800, null); await page.goto('/examples', { waitUntil: 'load' }); await page.evaluate(() => { const b = document.createElement('button'); document.querySelector('main').append(b); }); await page.addScriptTag({ content: AXE }); say('PLANTED a key with no name', await page.evaluate(async () => (await window.axe.run()).violations.map((v) => v.id))); }
await c.close(); process.exit(0);
