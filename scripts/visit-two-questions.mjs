// A visit on the branch's own site: a friend is sent a reel, watches it to the end and taps a question, on phones and laptops; then the
// same where no new reel can be made (PIXELREEL_FLOW_AWAY), and where the front door is on (PIXELREEL_FLOW_DOOR). Nothing on live is touched.
/* global document, innerHeight, scrollY, location */
import { spawn } from 'node:child_process';
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
const note = (...words) => console.log('NOTE', ...words);
const british = { locale: 'en-GB', timezoneId: 'Europe/London' };
const quiet = () => localStorage.setItem('pixelreel-count', 'off');
const until = async (what, most = 60) => { for (let i = 0; i < most * 2; i++) { try { const got = await what(); if (got) return got; } catch { /* not yet */ } await new Promise((done) => setTimeout(done, 500)); } return null; };
const askOf = async (at, words) => {
  const said = await (await fetch(`${at}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: at, 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: [words] }) })).json();
  if (!said.watch) { note(`${words}: not made`, said.error); return null; }
  await until(async () => (await (await fetch(`${at}${said.watch}/play.json`)).json()).state === 'ready');
  return said.watch;
};
const stands = [['away', 8791, { PIXELREEL_FLOW_AWAY: '1' }], ['door', 8794, { PIXELREEL_FLOW_DOOR: '1' }]].map(([name, port, env]) => {
  const child = spawn('node', ['scripts/flow-stand.mjs', String(port)], { env: { ...process.env, ...env, PIXELREEL_FLOW_PACE: '0.2' }, stdio: 'ignore' });
  return { name, at: `http://localhost:${port}`, child };
});
const browsers = { webkit: await webkit.launch(), chromium: await chromium.launch() };
const toEnd = async (page) => {
  await page.locator('#watch .reel-big').click({ timeout: 20000 });
  await page.waitForTimeout(1500);
  for (let i = 0; i < 20 && !(await page.locator('#watch .reel-end').isVisible()); i++) { await page.locator('#watch .reel-next').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(350); }
  await page.waitForTimeout(600);
};
const endSays = (page) => page.evaluate(() => {
  const end = document.querySelector('#watch .reel-end'), screen = document.querySelector('#watch .reel-screen').getBoundingClientRect(), box = end.getBoundingClientRect();
  return { says: end.innerText.replaceAll('\n', ' / '), end: [Math.round(box.top), Math.round(box.bottom)], picture: [Math.round(screen.top), Math.round(screen.bottom)], over: document.querySelector('#watch .reel').classList.contains('end-over'), foot: innerHeight, down: Math.round(scrollY) };
});
const friend = async ({ name, engine, look, at = site, reel, comfort = null, tap = 0 }) => {
  const context = await browsers[engine].newContext({ ...look, ...british });
  await context.addInitScript(quiet);
  if (comfort) await context.addInitScript((said) => localStorage.setItem('pixelreel-comfort', JSON.stringify(said)), comfort);
  const page = await context.newPage(), wrong = [], asks = [];
  page.on('pageerror', (err) => wrong.push(err.message));
  page.on('console', (line) => { if (line.type() === 'error') wrong.push(line.text()); });
  page.on('request', (one) => { if (/next\.json|\/try/.test(one.url())) asks.push(`${one.method()} ${new URL(one.url()).pathname}`); });
  const file = `${out}/${name.replaceAll(' ', '-')}`;
  await page.goto(at + reel);
  await page.waitForTimeout(700);
  const before = asks.length;
  await toEnd(page);
  await page.screenshot({ path: `${file}-1-end.png` });
  note(`${name}: asked before Play ${before}, by the end ${asks.join(', ')} |`, JSON.stringify(await endSays(page)));
  const question = page.locator('#watch-next button').nth(tap);
  if (await question.count()) {
    const words = await question.locator('span').first().innerText(), pressed = Date.now();
    await question.click();
    await page.waitForURL((url) => url.pathname.startsWith('/r/') && !url.pathname.endsWith(reel.slice(3)), { timeout: 15000 }).catch(() => {});
    const opened = Date.now() - pressed;
    await until(() => page.evaluate(() => document.querySelector('#watch .reel')?.classList.contains('is-playing') || document.querySelector('#watch .reel-play')?.innerText.includes('Pause')), 6);
    await page.screenshot({ path: `${file}-2-tapped.png` });
    note(`${name}: tapped "${words}", its page in ${opened} ms, ${await page.evaluate(() => `${location.pathname.slice(0, 5)}... Play key says ${document.querySelector('#watch .reel-play')?.innerText.trim()}, called ${document.title}`)}, playing ${Date.now() - pressed} ms after the tap`);
    // back again: a question once more, and another reel's end does not offer the one just had
    await page.goBack();
    await page.waitForTimeout(500);
    note(`${name}: come back,`, JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('#watch-next .on')].map((one) => one.textContent))));
  }
  if (wrong.length) note(`${name}: WRONG`, JSON.stringify(wrong.slice(0, 5)));
  await context.close();
};
const laptop = (width, height) => ({ viewport: { width, height } });
const cat = await askOf(site, 'Why do cats knead blankets?'), money = await askOf(site, 'How does insurance make any money?'), typed = await askOf(site, 'how does the offside rule work');
const jobs = [
  { name: 'iPhone 13', engine: 'webkit', look: devices['iPhone 13'], reel: cat }, { name: 'iPhone SE 1st', engine: 'webkit', look: devices['iPhone SE'], reel: money, tap: 1 },
  { name: 'Pixel 7', engine: 'chromium', look: devices['Pixel 7'], reel: money }, { name: 'laptop 1366x768', engine: 'chromium', look: laptop(1366, 768), reel: cat },
  { name: 'laptop 1366x650', engine: 'chromium', look: laptop(1366, 650), reel: money }, { name: 'laptop 1366x600', engine: 'chromium', look: laptop(1366, 600), reel: cat }, { name: 'Safari 1440x900', engine: 'webkit', look: laptop(1440, 900), reel: typed },
  { name: 'iPhone 13 biggest letters', engine: 'webkit', look: devices['iPhone 13'], reel: money, comfort: { size: '3', space: '3', font: 'opendyslexic' } }, { name: 'iPhone 13 on its side', engine: 'webkit', look: devices['iPhone 13 landscape'], reel: money }
];
await Promise.all(Array.from({ length: 4 }, async () => { for (let job; (job = jobs.shift());) await friend(job).catch((err) => note(`${job.name}: STOPPED`, err.message.slice(0, 300))); }));
for (const { name, at, child } of stands) {
  await until(async () => (await fetch(`${at}/`)).ok, 60);
  const reel = await askOf(at, 'Why do cats knead blankets?').catch(() => null);
  if (reel) await friend({ name: `${name} iPhone 13`, engine: 'webkit', look: devices['iPhone 13'], at, reel }).catch((err) => note(`${name}: STOPPED`, err.message.slice(0, 300)));
  if (name === 'away') note('away: a typed question there', (await fetch(`${at}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: at }, body: JSON.stringify({ notes: ['how do trams work'] }) }).then(async (res) => `${res.status} ${(await res.text()).slice(0, 120)}`)));
  child.kill();
}
await Promise.all(Object.values(browsers).map((one) => one.close()));
