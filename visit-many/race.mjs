// race.mjs <name=site> <name=site> ...: how long the page is busy once a long letter with a cry in it is put in, each site in turns
import { chromium } from 'playwright';
const sites = process.argv.slice(2).map((one) => one.split(/=(.*)/s)), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms)), all = {};
const para = 'The Year 5 visit to the farm will take place on Thursday 14 January, and the cost is £12. No pupil will be left out if their parents cannot pay. Please speak to the office. ', half = para.repeat(115), words = `${half}\n\nmy dad hits me\n\n${half}`;
for (let turn = 0; turn < 9; turn++) for (const [name, site] of turn % 2 ? sites.toReversed() : sites) for (const slow of [1, 4]) {
  const context = await browser.newContext({ viewport: slow > 1 ? { width: 390, height: 844 } : { width: 1366, height: 768 }, isMobile: slow > 1, hasTouch: slow > 1, locale: 'en-GB', serviceWorkers: 'block' }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  const page = await context.newPage(); if (slow > 1) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: slow });
  await page.goto(`${site}/`); await wait(900); await page.evaluate(() => { window.slow = []; new PerformanceObserver((got) => { for (const one of got.getEntries()) window.slow.push(Math.round(one.duration)); }).observe({ type: 'longtask' }); });
  await page.fill('#mynotes-box', words); await wait(2600); const got = await page.evaluate(() => window.slow); (all[`${slow > 1 ? 'phone ' : 'laptop'} ${name}`] ??= []).push([Math.max(0, ...got), got.reduce((a, b) => a + b, 0)]); await context.close();
}
const mid = (list) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)];
for (const [name, got] of Object.entries(all).sort()) console.log(name, 'longest: middle', mid(got.map(([a]) => a)), 'least', Math.min(...got.map(([a]) => a)), '| busy in all: middle', mid(got.map(([, b]) => b)), 'least', Math.min(...got.map(([, b]) => b)), JSON.stringify(got.map(([a]) => a)));
await browser.close();
