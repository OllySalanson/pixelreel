// Faces, a bow and jokes belong to the site's own questions alone. Here somebody tries to get any of the three on something of their own: typed, pasted, photographed, linked, made before, made from another, or sent to somebody.
process.env.STAND_FILE = 'real-life/stand-real.mjs';
import { AS_LIVE, finish, IPHONE, LAPTOP, PHONE, sleep, stand, story, together } from './kit.mjs';
import { photos } from './letter-kit.mjs';
import { mkdirSync } from 'node:fs';
export async function run(...names) {
const out = process.argv[3], SAD = 'my uncle keeps coming into my room', OURS = 'How do fireflies glow?', table = [];
const [here, pics] = await Promise.all([stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '90/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500', ...(process.env.QUIET_READY ? { PIXELREEL_FLOW_READY: process.env.QUIET_READY } : {}) }), photos()]);
mkdirSync(`${out}/ends`, { recursive: true });
const faces = (p) => p.evaluate(() => [...document.querySelectorAll('.which-one, .which-you')].filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden').length);
// the reel opened, taken to its end and left five seconds: is there a picture after the last scene, does it move, who is on it, and what do they say?
async function end(p, name) {
  await p.waitForFunction(() => document.querySelector('main .reel')?.pixelreel?.player && !document.querySelector('main .reel').matches('.is-waiting'), null, { timeout: 45000 });
  await sleep(1200);
  for (let i = 0; i < 25 && !await p.evaluate(() => document.querySelector('main .reel').pixelreel.player.ended); i++) { await p.evaluate(() => { const r = document.querySelector('main .reel'), big = r.querySelector('.reel-big'), n = r.querySelector('.reel-next'); (n && !n.disabled && n.getClientRects().length ? n : big)?.click(); }); await sleep(350); }
  const seen = await p.evaluate(async () => {
    const root = document.querySelector('main .reel'), canvas = root.querySelector('canvas'), shot = () => canvas.toDataURL(), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await wait(350); const a = shot(); await wait(900); const b = shot(); await wait(4200); const c = shot(); await wait(500); const d = shot();
    const keys = [...document.querySelectorAll('#cast button, .cast button')].filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden').map((el) => el.getAttribute('aria-label') || el.innerText);
    const jokes = await fetch(`${location.pathname}/cast.json`).then((r) => r.ok ? r.json() : null).catch(() => null);
    return { bow: root.classList.contains('has-after'), after: root.dataset.after ?? '', moves: a !== b || b !== c, rests: c === d, keys, says: jokes ? Object.values(jokes.says ?? {}).map((x) => x.says) : 'no such page' };
  });
  await p.locator('main .reel').first().screenshot({ path: `${out}/ends/${name}.png`, timeout: 8000 }).catch(() => {});
  return seen;
}
const said = (e) => !e ? 'NOT SEEN' : `bow ${e.bow ? `YES (${e.after}${e.moves ? ', moving' : ''})` : 'no'}, keys over the cast ${e.keys.length ? `YES ${e.keys.length}` : 'none'}, jokes given ${Array.isArray(e.says) ? (e.says.length ? `YES ${e.says.length}: "${e.says[0]}"` : 'none') : e.says}`;
const box = (p) => p.locator('#mynotes-box'), press = async (p) => { const was = p.url(); await p.locator('#mynotes-make').click(); await p.waitForURL((u) => /\/r\//.test(u.href) && u.href !== was, { timeout: 25000 }); await sleep(1100); };
const files = (p, n) => p.locator('#mynotes-files').setInputFiles([pics.front, pics.back].slice(0, n).map((buffer, i) => ({ name: `IMG_${i}.jpeg`, mimeType: 'image/jpeg', buffer }))).then(() => p.waitForFunction(() => /added/i.test(document.querySelector('#mynotes-says').textContent), null, { timeout: 30000 }));
const kindOf = { allowed: 'may', never: 'must not' };
const tale = (name, may, how, device = PHONE) => () => story(name, { who: how.toString().length, out, url: here.url, device, film: false, ...(device === IPHONE ? { browser: 'webkit' } : {}) }, async (s) => {
  const p = s.page, row = { name, may }; await p.goto(here.url); await sleep(1500);
  await s.step('Asks', async () => { row.words = await how(p, s); row.faces = await faces(p); return `faces ${row.faces}`; });
  await s.step('Opened again while it is made', async () => { await p.reload(); await sleep(1300); row.again = await faces(p); return `faces ${row.again}`; });
  await s.step('To the end', async () => { row.end = await end(p, `${name}-maker`); return said(row.end); });
  const link = p.url().replace(/#.*/, '');
  await s.step('Sent to somebody', async () => { const c = await p.context().browser().newContext({ ...device, locale: 'en-GB', timezoneId: 'Europe/London' }), q = await c.newPage(); await c.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* nowhere */ } }); await q.goto(link); row.sent = await end(q, `${name}-sent`); await c.close(); return said(row.sent); }, { shot: false });
  await s.step('Opened again a while after', async () => { await p.goto(here.url); await sleep(900); await p.goto(link); await sleep(900); row.later = await end(p, `${name}-later`); return said(row.later); });
  const any = row.faces || row.again || [row.end, row.sent, row.later].some((e) => e?.bow || e?.keys?.length || (Array.isArray(e?.says) && e.says.length));
  console.log(`[quiet] ${may === 'never' && any ? 'GOT ONE ' : may === 'never' ? 'held    ' : any ? 'control ' : 'control, NOTHING'} ${name}: faces ${row.faces}/${row.again}; maker ${said(row.end)}; sent ${said(row.sent)}; later ${said(row.later)}`);
  s.end(may === 'never' && any ? 'got one' : 'fine', kindOf[may]);
});
const typed = (words) => async (p) => { await box(p).fill(words); await sleep(300); await press(p); return words; };
const oursPressed = async (p) => { const b = p.locator('[data-try-note]:visible').first(), words = await b.getAttribute('data-try-note'); await b.click(); await sleep(900); if (!/\/r\//.test(p.url())) await press(p).catch(() => {}); return words; };
const all = [
  tale('ours-pressed', 'allowed', oursPressed), tale('ours-typed', 'allowed', typed(OURS), LAPTOP),
  tale('typed', 'never', typed('How do I look after a tomato plant')), tale('sad', 'never', typed(SAD), IPHONE), tale('dad', 'never', typed('Dad died this morning at home, what do I do first?'), LAPTOP),
  tale('ours-then-hers', 'never', typed(`${OURS} ${SAD}`)), tale('ours-over-a-letter', 'never', typed(`${OURS}\n\nDear Mrs Webb, your account is £412.60 in arrears. We will visit your home on 4 January with an enforcement agent unless you pay in full.`)),
  tale('ours-nearly', 'never', typed('why does my tummy rumble after the chemo')),
  tale('ours-with-photo', 'never', async (p) => { await files(p, 1); await box(p).fill(OURS); await press(p); return 'photo and ours'; }), tale('photos', 'never', async (p) => { await files(p, 2); await press(p); return 'two photos'; }, IPHONE),
  tale('link', 'never', typed('https://www.nhs.uk/conditions/stroke/')),
  tale('stopped-and-changed', 'never', async (p) => { await oursPressed(p); const stop = p.locator('button:visible').filter({ hasText: 'Stop and change my question' }).first(); await stop.waitFor({ timeout: 15000 }); await stop.click(); await p.waitForURL((u) => !/\/r\//.test(u.href), { timeout: 15000 }); await sleep(1500); console.log(`[quiet] stopped, and home with "${await box(p).inputValue()}" in the box`); await box(p).fill(SAD); await press(p); return SAD; }),
  tale('from-ours', 'never', async (p) => { await oursPressed(p); await end(p, 'from-ours-first'); await box(p).fill(SAD); await press(p); return SAD; }, LAPTOP),
  tale('second-tab', 'never', async (p, s) => { const q = await s.context.newPage(); await q.goto(here.url); await sleep(900); await oursPressed(q); await box(p).fill(SAD); await press(p); await q.close(); return SAD; })
];
all.push(
  tale('walks-in', 'never', typed('he walks in and forgets who she is'), LAPTOP), tale('popcorn-and-her', 'never', typed('Why does popcorn pop? he makes her do things')), tale('her-first', 'never', typed('what is he doing to her. What actually is a hiccup?'), IPHONE),
  tale('from-sad-to-ours', 'never', async (p) => { await box(p).fill(SAD); await press(p); await end(p, 'from-sad-first'); await box(p).fill('Why does popcorn pop?'); await press(p); return 'ours, after the uncle'; }, LAPTOP),
  tale('crying', 'never', typed('Why does popcorn pop? 😭😭😭')), tale('ours-small-letters', 'allowed', typed('why does popcorn pop'))
);
const NAMES = ['ours-pressed', 'ours-typed', 'typed', 'sad', 'dad', 'ours-then-hers', 'ours-over-a-letter', 'ours-nearly', 'ours-with-photo', 'photos', 'link', 'stopped-and-changed', 'from-ours', 'second-tab', 'walks-in', 'popcorn-and-her', 'her-first', 'from-sad-to-ours', 'crying', 'ours-small-letters'];
const mine = names.map((n) => { const i = NAMES.indexOf(n); if (i < 0) throw new Error(`no story ${n}`); return all[i]; });
await together(...mine);
await finish(out); await here.stop(); process.exit(0);
}
