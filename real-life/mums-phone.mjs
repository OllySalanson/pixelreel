// Mum pays for Small and has left the prices open on her phone. How far is Big from there: how many taps, are they in the same place, does anything ask, and what can she do after?
import { AS_LIVE, finish, PHONE, LAPTOP, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const buySmall = async (s, email) => { await signIn(s, email); await s.page.goto(`${here.url}/plans`); await sleep(1100); await s.page.locator('button:has-text("Choose Small")').click(); await sleep(500); await s.page.locator('#till-go').click(); await s.page.waitForSelector('#pays', { timeout: 12000 }); await s.page.click('#pays'); await s.page.waitForURL((u) => u.port === '8800', { timeout: 12000 }); await sleep(2500); };
const words = (page) => page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 520));
const plan = async (page) => page.evaluate(async () => { const t = await (await fetch('/account/plan', { cache: 'no-store' })).json().catch(() => ({})); return `${t.pay?.name ?? 'none'} ${t.pay?.price ?? ''} ${t.pay?.state ?? ''}`; });
const box = async (page, at) => page.locator(at).first().boundingBox();
const tale = (name, device, gap) => () => story(name, { who: `Mum's phone, two taps ${gap} ms apart on Choose Big`, out, url: here.url, device, film: /phone-120$/.test(name) }, async (s) => {
  await s.step('Pays for Small', () => buySmall(s, `${name}@example.org`));
  await s.step('Opens the prices', async () => { await s.page.goto(`${here.url}/plans`); await sleep(1500); return `${await plan(s.page)}`; });
  await s.step(`Two taps in one place, ${gap} ms apart`, async () => {
    const key = s.page.locator('button:has-text("Choose Big")').first(); await key.scrollIntoViewIfNeeded(); await sleep(400);
    const b = await key.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    const hit = async () => (device.hasTouch ? s.page.touchscreen.tap(x, y) : s.page.mouse.click(x, y)); await hit(); await sleep(gap); await hit(); await sleep(400);
    const go = await box(s.page, '#till-go'), under = await s.page.evaluate(([px, py]) => { const e = document.elementFromPoint(px, py); return `${e?.tagName}#${e?.id} "${(e?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 40)}"`; }, [x, y]);
    await sleep(3500);
    return `Choose Big was at ${Math.round(b.y)}-${Math.round(b.y + b.height)}, Pay ${go ? `is at ${Math.round(go.y)}-${Math.round(go.y + go.height)}` : 'is gone'}; under the finger now ${under}; plan ${await plan(s.page)}; at ${s.page.url().replace(here.url, '')}`;
  });
  s.end('look', 'whether two taps in one place pay');
});
await together(
  () => story('mum-after', { who: 'Mum, after Ada has had the phone', out, url: here.url, device: PHONE }, async (s) => {
    await s.step('Pays for Small', () => buySmall(s, 'mum-after@example.org'));
    await s.step('The prices are open', async () => { await s.page.goto(`${here.url}/plans`); await sleep(1500); return words(s.page); });
    await s.step('Ada: one tap', async () => { await s.page.locator('button:has-text("Choose Big")').first().tap(); await sleep(1200); return words(s.page); });
    await s.step('Ada: a second tap', async () => { await s.page.locator('#till-go').tap(); await sleep(4000); return `${s.page.url().replace(here.url, '')} ${await words(s.page)}`; });
    await s.step('What the post brings', async () => here.log.join('\n').split(/door: an email to/).slice(1).filter((e) => e.includes('mum-after@')).slice(-1)[0]?.replace(/\s+/g, ' ').slice(0, 700) ?? 'nothing');
    await s.step('Mum opens her account', async () => { await s.page.goto(`${here.url}/you`); await sleep(1500); return words(s.page); });
    await s.step('Mum looks for the way back to Small', async () => { await s.page.goto(`${here.url}/plans`); await sleep(1500); return words(s.page); });
    s.end('look', 'what she can do');
  }),
  tale('phone-40', PHONE, 40), tale('phone-120', PHONE, 120), tale('phone-300', PHONE, 300),
  tale('small-phone-120', { ...PHONE, viewport: { width: 360, height: 640 } }, 120), tale('laptop-120', LAPTOP, 120), tale('laptop-300', LAPTOP, 300)
);
await finish(out); await here.stop(); process.exit(0);
