// "pixelreel.pro." with the full stop that ended the sentence, on the mended site. The host takes the stop off before the service hears it, so here a small go-between does the same.
import { ask, AS_LIVE, finish, IPHONE, LAPTOP, PHONE, madeReel, sleep, stand, story, together } from './kit.mjs';
import { createServer, request } from 'node:http';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url), path = new URL(made.url).pathname;
createServer((req, res) => { const u = new URL(req.url, 'http://localhost'); const far = request({ host: '127.0.0.1', port: u.port || 80, method: req.method, path: u.pathname + u.search, headers: { ...req.headers, host: req.headers.host.replace(/\.(?=:|$)/, '') } }, (got) => { res.writeHead(got.statusCode, got.headers); got.pipe(res); }); far.on('error', () => res.destroy()); req.pipe(far); }).listen(9200, '127.0.0.1');
const dot = 'http://localhost.:8800', context = { proxy: { server: 'http://127.0.0.1:9200', bypass: '<-loopback>' } };
const says = (s) => s.look().then((l) => `${s.page.url().replace(/[\w-]{22}/, '<id>')} ${l.says ?? ''} ${l.state ?? ''}`);
await together(...[['chrome', 'chromium', PHONE], ['firefox', 'firefox', LAPTOP], ['safari', 'webkit', IPHONE]].map(([name, browser, device]) => () => story(`dot-${name}`, { who: 'Nan typed the full stop too', out, url: here.url, device, browser, context, film: name === 'chrome' }, async (s) => {
  await s.step('Types it with the stop', async () => { await s.page.goto(dot).catch(() => {}); await sleep(2500); return says(s); });
  await s.step('Asks something', async () => { await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 15000 }); await sleep(1500); return says(s); });
  await s.step('A reel, with a question, a key and a stop', async () => { await s.page.goto(`${dot}${path}?from=a%20friend#key=abc`).catch(() => {}); await sleep(2500); return s.page.url().replace(/[\w-]{22}/, '<id>'); });
  await s.step('Prices', async () => { await s.page.goto(`${dot}/plans`).catch(() => {}); await sleep(2500); return says(s); });
  await s.step('Back', async () => { await s.page.goBack().catch(() => {}); await sleep(2000); return s.page.url().replace(/[\w-]{22}/, '<id>'); });
  s.end('look', 'whether each goes home');
})));
await finish(out); await here.stop(); process.exit(0);
