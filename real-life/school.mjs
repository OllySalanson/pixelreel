// The mend for a class behind one connection, tried: a second class the same day, thirty children asking the very same thing at once, a class signing in by email, and the teacher last.
import { ask, AS_LIVE, finish, LAPTOP, PHONE, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], TOKEN = 'XXXX.DUMMY.TOKEN.XXXX';
const { PIXELREEL_TRIES_PER_HOUR: hour, ...env } = AS_LIVE;
const stands = await Promise.all([8800, 8900, 9000, 9100].map((port) => stand(port, { ...env, PIXELREEL_TRIES_PER_HOUR: hour, PIXELREEL_TRUST_PROXY: '1', PIXELREEL_FLOW_PACE: '0.2' })));   // one each, so no crowd is in another's way
const child = (address, here) => { let cookie = ''; const go = async (path, init = {}) => { const at = Date.now(), res = await fetch(`${here.url}${path}`, { ...init, headers: { 'x-forwarded-for': address, cookie, origin: here.url, 'sec-fetch-site': 'same-origin', ...(init.headers ?? {}) } }); for (const c of res.headers.getSetCookie()) cookie = [...cookie.split('; ').filter((x) => x && !x.startsWith(c.split('=')[0])), c.split(';')[0]].join('; '); const body = await res.text(); let json = null; try { json = JSON.parse(body); } catch { /* a page */ } return { status: res.status, ms: Date.now() - at, json }; };
  const post = (path, body) => go(path, { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-check': TOKEN, 'x-reel-place': 'GB', 'x-reel-zone': 'Europe/London' }, body: JSON.stringify(body) }); return { go, post, ask: (words) => post('/try', { notes: [words] }) }; };
const tally = (all) => Object.entries(all.reduce((t, r) => { const k = r.json?.watch ? 'a reel' : `${r.status} ${r.json?.error ?? JSON.stringify(r.json)?.slice(0, 60) ?? ''}${r.json?.signup ? ' [sign in]' : ''}`; t[k] = (t[k] ?? 0) + 1; return t; }, {})).map(([k, n]) => `${n} x ${k}`).join('; ');
const slowest = (all) => `slowest ${Math.max(...all.map((r) => r.ms))} ms`, topics = ['my hamster will not come out of his house', 'my tooth is wobbly and it hurts', 'my nan says it was colder when she was small', 'my dog eats grass and is sick', 'my brother snores all night'];
const own = (kids, tag) => Promise.all(kids.map((c, n) => c.ask(`${topics[n % 5]}, and I am ${tag} ${n + 1}`)));
await together(
  async (here = stands[0]) => story('two-classes', { who: 'Miss Okoro\'s class of thirty at ten, Mr Shah\'s at two, one school connection', out, url: here.url, device: LAPTOP, film: false, context: { extraHTTPHeaders: { 'x-forwarded-for': '81.2.69.10' } } }, async (s) => {
    const [ten, two] = [0, 1].map(() => Array.from({ length: 30 }, () => child('81.2.69.10', here)));
    await s.step('Her class each ask something of their own', async () => { const all = await own(ten, 'number'); return `${tally(all)}; ${slowest(all)}`; }, { shot: false });
    await s.step('The first class watch theirs', () => sleep(35000), { shot: false });
    await s.step('His class do the same', async () => { const all = await own(two, 'letter'); return `${tally(all)}; ${slowest(all)}`; }, { shot: false });
    await s.step('Mr Shah himself, for the first time in his life', async () => { await s.page.goto(here.url); await sleep(1500); await ask(s.page, 'How do I explain a volcano to nine-year-olds'); await sleep(4000); const l = await s.look(); return `${l.path} ${l.panel ?? ''}`; });
    s.end('look', 'how many of sixty');
  }),
  async (here = stands[1]) => story('all-the-same', { who: '"Everybody, type: why do volcanoes erupt?"', out, url: here.url, film: false }, async (s) => {
    const kids = Array.from({ length: 30 }, () => child('81.2.69.20', here)), before = here.log.length;
    await s.step('All thirty press at once', async () => { const all = await Promise.all(kids.map((c) => c.ask('Why do volcanoes under the sea not go out'))); const ids = new Set(all.map((r) => r.json?.id ?? r.json?.watch)); return `${tally(all)}; ${ids.size} different reels; ${slowest(all)}`; }, { shot: false });
    await s.step('Twelve seconds on', async () => { await sleep(12000); return here.log.slice(before).filter((l) => /writ|join|same/i.test(l)).map((l) => l.replace(/[\w-]{22}/g, '<id>').slice(0, 140)).reduce((t, l) => { t[l] = (t[l] ?? 0) + 1; return t; }, {}); }, { shot: false });
    s.end('look', 'what it costs');
  }),
  async (here = stands[2]) => story('class-signs-in', { who: 'A class of forty-five, each signing in by email in the same minute', out, url: here.url, film: false }, async (s) => {
    const kids = Array.from({ length: 45 }, () => child('81.2.69.30', here));
    await s.step('All ask for a number', async () => { const all = await Promise.all(kids.map((c, n) => c.post('/account/email', { email: `pupil.made.up.${n}@gmail.com`, check: TOKEN }))); return `${tally(all)}; ${slowest(all)}`; }, { shot: false });
    await s.step('Then somebody at home, on a connection of their own', async () => tally([await child('90.1.2.3', here).post('/account/email', { email: 'home.made.up@gmail.com', check: TOKEN })]), { shot: false });
    s.end('look', 'who is left out');
  }),
  async (here = stands[3]) => story('one-family-many-goes', { who: 'Jaz clears the browser each time, for another free one: forty-five goes from home', out, url: here.url, film: false }, async (s) => {
    await s.step('Forty-five goes', async () => { const all = []; for (let i = 0; i < 9; i++) all.push(...await Promise.all(Array.from({ length: 5 }, (_, n) => child('90.9.9.9', here).ask(`${topics[n]}, go ${i * 5 + n}`)))); return tally(all); }, { shot: false });
    s.end('look', 'where it stops');
  })
);
await finish(out); await Promise.all(stands.map((one) => one.stop())); process.exit(0);
