// A visit on the branch's own site: a sent reel on phones, with the small laptop's rules and with them taken out of the stylesheet. Nothing may differ.
/* global document, scrollY */
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
const note = (...words) => console.log('NOTE', ...words);
const said = await (await fetch(`${site}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: site, 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: ['How do bees make honey?'] }) })).json();
for (let i = 0; i < 40 && (await (await fetch(`${site}${said.watch}/play.json`)).json()).state !== 'ready'; i++) await new Promise((done) => setTimeout(done, 500));
const browsers = { webkit: await webkit.launch(), chromium: await chromium.launch() };
await Promise.all([['iPhone 13', 'webkit'], ['iPhone SE', 'webkit'], ['iPhone 13 landscape', 'webkit'], ['Pixel 7', 'chromium']].map(async ([name, engine]) => {
  const seen = [];
  for (const without of [true, false]) {
    const context = await browsers[engine].newContext({ ...devices[name], locale: 'en-GB', serviceWorkers: 'block' });
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    let cut = 0;
    if (without) await context.route('**/*.css*', async (route) => { const res = await route.fetch(), css = await res.text(); const less = css.replace(/--snug: ?clamp\([^;]*;/, () => { cut += 1; return ''; }).replace(/--less: ?clamp\([^;]*;/, ''); await route.fulfill({ response: res, body: less }); });
    const page = await context.newPage();
    await page.goto(site + said.watch);
    await page.waitForSelector('#watch .reel-play:not([disabled])', { timeout: 20000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    const at = await page.evaluate(() => JSON.stringify(['.reel', '.reel-title', '.reel-words', '.reel-keys', '#mynotes-box'].map((part) => { const box = document.querySelector(part.startsWith('#') ? part : `#watch ${part}`).getBoundingClientRect(); return [part, Math.round(box.left), Math.round(box.top + scrollY), Math.round(box.width), Math.round(box.height)]; })));
    seen.push(at);
    if (without && !cut) note(`${name}: the rules were not found to take out`);
    if (!without) await page.screenshot({ path: `${out}/${name.replaceAll(' ', '-')}.png` });
    await context.close();
  }
  note(`${name}: ${seen[0] === seen[1] ? 'the same to the pixel' : 'DIFFERS'}`, seen[1], seen[0] === seen[1] ? '' : seen[0]);
}));
await Promise.all(Object.values(browsers).map((one) => one.close()));
