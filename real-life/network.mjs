// Thirty tablets behind one connection, and strangers on one phone network. Every visitor here has a cookie jar of their own.
import { AS_LIVE, finish, madeReel, PHONE, sleep, stand, story, together, ask } from './kit.mjs';
const out = process.argv[3], TOKEN = 'XXXX.DUMMY.TOKEN.XXXX';
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_FLOW_READY: '20', PIXELREEL_TRUST_PROXY: '1', PIXELREEL_FLOW_PACE: '0.2' });
const from = (address) => ({ 'x-forwarded-for': address });
const child = (address) => {
  let cookie = '';
  const go = async (path, init = {}) => {
    const at = Date.now(), res = await fetch(`${here.url}${path}`, { ...init, headers: { ...from(address), cookie, origin: here.url, 'sec-fetch-site': 'same-origin', ...(init.headers ?? {}) } });
    for (const c of res.headers.getSetCookie()) cookie = [...cookie.split('; ').filter((x) => x && !x.startsWith(c.split('=')[0])), c.split(';')[0]].join('; ');
    const body = await res.text();
    let json = null; try { json = JSON.parse(body); } catch { /* a page */ }
    return { status: res.status, ms: Date.now() - at, json, bytes: body.length };
  };
  return { go, ask: (words) => go('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-check': TOKEN, 'x-reel-place': 'GB', 'x-reel-zone': 'Europe/London' }, body: JSON.stringify({ notes: [words] }) }) };
};
const tally = (all) => Object.entries(all.reduce((t, r) => { const k = r.json?.watch ? 'a reel' : `${r.status} ${r.json?.error ?? ''}${r.json?.signup ? ' [sign in]' : ''}`; t[k] = (t[k] ?? 0) + 1; return t; }, {})).map(([k, n]) => `${n} x ${k}`).join('; ');
const slowest = (all) => `slowest ${Math.max(...all.map((r) => r.ms))} ms, middle ${all.map((r) => r.ms).sort((a, b) => a - b)[Math.floor(all.length / 2)]} ms`;
const topics = ['my hamster will not come out of his house', 'my tooth is wobbly and it hurts', 'my nan says it was colder when she was small', 'my dog eats grass and is sick', 'my brother snores all night'];
await together(
  async () => story('classroom', { who: 'Miss Okoro, thirty tablets, one school connection, ten minutes', out, url: here.url, device: { viewport: { width: 820, height: 1180 }, hasTouch: true }, context: { extraHTTPHeaders: from('81.2.69.10') } }, async (s) => {
    const made = await madeReel(here.url).catch(() => null);
    const class30 = Array.from({ length: 30 }, () => child('81.2.69.10'));
    const ready = (await class30[0].go('/try?ready')).json?.ready ?? [];
    await s.step('All thirty open the front page in the same second', async () => { const all = await Promise.all(class30.map((c) => c.go('/'))); return `${tally(all)} ${slowest(all)}`; }, { shot: false });
    if (made) await s.step('All thirty open the reel she sent', async () => { const all = await Promise.all(class30.map((c) => c.go(`${made.watch}/play.json`))); return `${all.filter((r) => r.json?.state === 'ready').length} play; ${slowest(all)}`; }, { shot: false });
    await s.step('Each taps a question that is ready, three times over', async () => { const all = []; for (let i = 0; i < 3; i++) all.push(...await Promise.all(class30.map((c, n) => c.ask(ready[(n + i) % ready.length])))); return `${ready.length} ready; ${tally(all)}; ${slowest(all)}`; }, { shot: false });
    await s.step('Each asks something of their own', async () => { const all = await Promise.all(class30.map((c, n) => c.ask(`${topics[n % 5]}, and I am number ${n + 1}`))); return tally(all); }, { shot: false });
    await s.step('Child 31, late, on the class tablet: opens the page', async () => { await s.page.goto(here.url); await sleep(1500); });
    await s.step('and asks about her hamster', async () => { await ask(s.page, 'Why will my hamster not come out of his house'); await sleep(4000); return s.look(); });
    const l = await s.look();
    s.end(l.path === '/r/<id>' ? 'fine' : 'annoying', JSON.stringify(l).slice(0, 260));
  }),
  async () => story('one-phone-network', { who: 'Six strangers on one phone network on the same day, who have never met', out, url: here.url, device: PHONE, context: { extraHTTPHeaders: from('92.40.1.7') } }, async (s) => {
    const strangers = Array.from({ length: 5 }, () => child('92.40.1.7'));
    await s.step('Five strangers, in five towns, each make their one free reel', async () => tally(await Promise.all(strangers.map((c, n) => c.ask(`My landlord wrote to me about the boiler, letter ${n}`)))), { shot: false });
    await s.step('Then Aisha opens the front page for the first time in her life', async () => { await s.page.goto(here.url); await sleep(1500); return s.page.evaluate(() => [...document.querySelectorAll('.promise, .mynotes-promise, .mynotes-foot, .mynotes li')].filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()).filter(Boolean).slice(0, 8).join(' | ')); });
    await s.step('Types her question and presses Make it', async () => { await ask(s.page, 'My landlord says I must pay for the broken boiler, is that right'); await sleep(4000); return s.look(); });
    const l = await s.look();
    s.end(l.path === '/r/<id>' ? 'fine' : 'annoying', `her first press ever: ${l.panel ?? l.path}`);
  })
);
await finish(out); await here.stop(); process.exit(0);
