// Bea asks something delicate, and sends the reel it made to the very man it is about. Is what she typed anywhere in what he is sent: the page, its files, the preview a chat makes, the video, the frame for a website?
// Then she asks for a change to it ("kinder, he will be upset"), and sends him the second. Is the first question, or the change she asked for, in that?
import { AS_LIVE, browserOf, finish, LAPTOP, madeReel, PHONE, sleep, stand } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const say = (w) => console.log(`[asked] ${w}`), SECRETS = ['ZEBRAFISH', 'MARMALADE'];
const post = async (body) => (await fetch(`${here.url}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: here.url, 'sec-fetch-site': 'same-origin', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX', 'x-reel-place': 'england', 'x-reel-zone': 'Europe/London' }, body: JSON.stringify(body) })).json();
const first = await post({ notes: ['How do I tell my dad he is losing his memory ZEBRAFISH'] }); await sleep(15000);
const look = async (id, what) => {
  const at = `${here.url}/r/${id}`, found = [], ways = [at, `${at}/play.json`, `${at}/embed`, `${at}/card.png`, `${at}/audio/manifest.json`, `${at}/reel.json`, `${at}/status.json`, `${at}/status`, `${at}/notes`, `${at}?pressed=1`, `${at}/video.mp4`, `${here.url}/try?ready`, `${here.url}/try/${id}`];
  const codes = []; for (const w of ways) { const r = await fetch(w), t = Buffer.from(await r.arrayBuffer()).toString('latin1'); codes.push(`${w.replace(at, '').replace(here.url, '') || '/r/'} ${r.status}`); for (const s of SECRETS) if (t.includes(s)) found.push(`${s} at ${w.replace(at, '/r/<id>').replace(here.url, '')}: ...${t.slice(Math.max(0, t.indexOf(s) - 90), t.indexOf(s) + 20).replace(/\s+/g, ' ')}...`); }
  const page = await (await (await browserOf()).newContext({ ...PHONE })).newPage(), got = []; page.on('response', async (r) => { const t = await r.text().catch(() => ''); for (const s of SECRETS) if (t.includes(s)) got.push(`${s} in ${new URL(r.url()).pathname.replace(id, '<id>')}`); });
  await page.goto(at); await sleep(2500); const html = await page.content(), kept = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })); for (const s of SECRETS) { if (html.includes(s)) got.push(`${s} in the page as he sees it`); if (kept.includes(s)) got.push(`${s} in his browser's drawers`); }
  say(`${what}: ${found.length || got.length ? `FOUND ${[...found, ...got].join(' ; ')}` : 'nothing she typed is in anything he is sent'} (looked at ${codes.join(', ')})`); await page.close();
};
say(`first: ${JSON.stringify(first).replace(/[\w-]{22,}/g, '<...>')}`); await look(first.id, 'the first reel');
const second = await post({ next: first.id, key: first.key, notes: ['Make it kinder, he will be upset MARMALADE'] }); say(`second: ${JSON.stringify(second).replace(/[\w-]{22,}/g, '<...>')}`);
if (second.id) { await look(second.id, 'the second, while it is being made'); await sleep(15000); await look(second.id, 'the second, made'); }
await finish(out); await here.stop(); process.exit(0);
