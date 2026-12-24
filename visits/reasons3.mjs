// Every reason Make it can be refused, at the windows people have: how much of the line is on the screen, half a second after
import { launch, wait } from './lib.mjs'; import { writeFileSync } from 'node:fs';
const out = process.argv[2], browser = await launch(), NAMES = { 8793: 'before', 8803: 'now' };
const SIZES = [[320, 568], [390, 664], [412, 732], [820, 1180], [1093, 520], [1280, 580], [1366, 650], [1440, 790], [1920, 1080], [390, 664, 'big'], [1280, 800, 'big']];
const LONG = 'My landlord wrote to say that the rent goes up in March and that I have to answer by the end of the week, but the letter does not say how to. '.repeat(18).trim();
const PIC = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kAAAAABJRU5ErkJggg==', 'base64');
const no = (status, body) => (page) => page.route('**/try', (r) => (r.request().method() === 'POST' ? r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) }) : r.fallback()));
const WAYS = {
  offline: (page) => page.context().setOffline(true),
  busy: no(503, { error: 'Pixel Reel is busy. Try again in a minute.', busy: true }),
  broken: no(500, {}),
  full: async (page) => no(429, { error: "Today's new reels are all made.", full: true, back: Date.now() + 6 * 3600_000, ready: await page.evaluate(() => [...document.querySelectorAll('#mynotes-try [data-try-note]')].map((b) => b.dataset.tryNote)) })(page),
  fullnone: no(429, { error: "Today's new reels are all made.", full: true, back: Date.now() + 6 * 3600_000, ready: [] }),
  closed: null, marks: null
};
const jobs = [], tally = {};
for (const port of [8793, 8803]) for (const [w, h, big] of SIZES) for (const way of ['full', 'fullnone', 'offline']) for (const what of way === 'closed' || way === 'marks' ? ['few'] : ['few', 'photo', 'many']) jobs.push(async () => {
  const name = `${NAMES[port]}-${w}x${h}${big ? '-big' : ''}-${way}-${what}`, phone = w < 900 && h < 800;
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
  await context.addInitScript((b) => { localStorage.setItem('pixelreel-count', 'off'); if (b) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: '3', space: '3', font: 'opendyslexic' })); }, big ?? null);
  const page = await context.newPage(); page.on('pageerror', (e) => console.log(name, 'FAULT', e.message));
  try {
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(800);
    const box = page.locator('#make textarea').first(), make = page.locator('#mynotes-make');
    await (phone ? box.tap() : box.click());
    await box.fill(way === 'closed' ? 'https://www.tiktok.com/@somebody/video/7212345678901234567' : way === 'marks' ? '???' : what === 'many' ? LONG : 'why do boats float');
    if (what === 'photo') { await page.locator('#make input[type=file]').first().setInputFiles({ name: 'letter.png', mimeType: 'image/png', buffer: PIC }); await wait(500); }
    await WAYS[way]?.(page);
    await wait(200);
    await (phone ? make.tap({ force: true }) : make.click({ force: true }));
    await wait(1400);
    const seen = await page.evaluate(() => {
      const says = document.getElementById('mynotes-says'), b = says.getBoundingClientRect(), bar = document.querySelector('.bar, header')?.getBoundingClientRect(), top = getComputedStyle(document.querySelector('header')).position === 'sticky' ? bar.bottom : 0;
      const m = document.getElementById('mynotes-make').getBoundingClientRect();
      return { shown: b.height ? Math.round(100 * Math.max(0, Math.min(b.bottom, innerHeight) - Math.max(b.top, top)) / b.height) : 0, said: says.textContent.trim(), under: Math.round(innerHeight - b.bottom), make: m.top >= top && m.bottom <= innerHeight, at: document.activeElement?.id || document.activeElement?.tagName };
    });
    const key = `${NAMES[port]} ${way}`; (tally[key] ??= []).push(seen.shown);
    if (seen.shown < 100 || port === 8803) console.log(name, `${seen.shown}% "${seen.said.slice(0, 90)}" room under ${seen.under}, Make it in sight ${seen.make}, keyboard at ${seen.at}`);
    if ((what === 'many' && way === 'offline') || way.startsWith('full') || way === 'closed' || seen.shown < 100) await page.screenshot({ path: `${out}/${name}.png` });
  } catch (err) { console.log(name, 'STOPPED', err.message.split('\n')[0]); }
  await context.close();
});
await Promise.all(Array.from({ length: 5 }, async () => { while (jobs.length) await jobs.shift()(); }));
for (const [key, all] of Object.entries(tally)) console.log('TALLY', key, `whole on ${all.filter((x) => x === 100).length} of ${all.length}, none on ${all.filter((x) => !x).length}`);
await browser.close();
