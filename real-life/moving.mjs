// Everything she sends comes from a different place: a phone on a train with a private relay on, whose address changes with every single request. Does making, waiting, watching, signing in by number and paying all still hold together? And a headset whose battery dies in the middle of a sentence.
import { join } from 'node:path';
import { AS_LIVE, ask, chromium, finish, LAPTOP, line, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_TRUST_PROXY: '1' });
let n = 0; const places = new Set(), next = () => { const a = `${11 + (n % 80)}.${(n * 37) % 250}.${(n * 91) % 250}.${1 + (n++ % 250)}`; places.add(a); return a; };
const moving = (context) => context.route((url) => url.port === '8800', (route) => route.continue({ headers: { ...route.request().headers(), 'x-forwarded-for': next() } }));
const loud = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
await together(
  () => story('a-new-address-every-time', { who: 'Tia, on a train, with a private relay on', out, url: here.url, device: PHONE, setup: moving }, async (s) => {
    const at = () => s.page.evaluate(() => `${location.pathname.replace(/[\w-]{22}/, '<id>')} ${document.querySelector('#watch .reel')?.className ?? ''} ${document.querySelector('#watch .reel-words')?.innerText.slice(0, 60) ?? ''} | bar: ${document.querySelector('.top-account')?.innerText ?? document.querySelector('.top-account')?.ariaLabel}`);
    await s.step('Makes a reel', async () => { await s.page.goto(here.url); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 12000 }); await sleep(17000); return at(); });
    await s.step('Watches it', async () => { const big = s.page.locator('#watch .reel-big:visible'); if (await big.count()) await big.click(); await sleep(6000); return at(); });
    await s.step('Signs in, the number asked for from one place and typed from another', async () => { await s.page.goto(here.url); await signIn(s, 'tia.on.a.train@gmail.com'); await sleep(2500); return at(); });
    await s.step('Still signed in, five pages on', async () => { const saw = []; for (const p of ['/yours', '/you', '/plans', '/how', '/you']) { await s.page.goto(here.url + p); await sleep(900); saw.push(await s.page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 70))); } return saw.join(' || '); });
    await s.step('Makes another', async () => { await s.page.goto(here.url); await ask(s.page, 'How do tides work'); await s.page.waitForURL(/\/r\//, { timeout: 12000 }).catch(() => {}); await sleep(2500); return `${await at()} | from ${places.size} places in all`; });
    s.end('look', 'whether it holds together');
  }),
  async () => {
    const l = await line(8811); let k = 0; l.state.instead = (row, req) => { if (!/\/hear$/.test(req.url)) return null; req.resume(); return [200, 'application/json', JSON.stringify({ text: 'How do I look after a tomato plant'.split(' ').slice(0, 2 + k++).join(' ') })]; };
    const heard = await stand(8820, { ...AS_LIVE, PIXELREEL_FLOW_HEAR: '1' }), context = await loud.newContext({ ...LAPTOP, permissions: ['microphone'], proxy: l.proxy });
    await context.addInitScript(() => { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__mics = []; navigator.mediaDevices.getUserMedia = async (o) => { const s = await get(o); window.__mics.push(...s.getTracks()); return s; }; });
    const page = await context.newPage(), say = async (what) => console.log(`[headset] ${what}: ${await page.evaluate(() => `microphone ${window.__mics.map((t) => t.readyState).join()}; the key says ${document.querySelector('.mynotes [aria-pressed]')?.title}; box "${document.querySelector('.mynotes textarea').value.slice(0, 60)}"; under it "${document.querySelector('.mynotes [role=status]')?.innerText ?? ''}"`)}`);
    await page.goto(heard.url); await sleep(1500); await page.locator('.mynotes button[aria-pressed]:visible').first().click(); await sleep(5000); await say('speaking');
    await page.evaluate(() => { for (const t of window.__mics) { t.stop(); t.dispatchEvent(new Event('ended')); } }); await sleep(5000); await say('the headset died 5 s ago'); await sleep(15000); await say('20 s ago'); await page.screenshot({ path: join(out, 'headset.jpg'), type: 'jpeg', quality: 60 });
    await context.close(); await heard.stop();
  }
);
await loud.close(); await finish(out); await here.stop(); process.exit(0);
