// Breaking in, with nothing but a link. Bea asks for herself (ZEBRAFISH), then beside it for one to send (MARMALADE), and sends the second. The stranger tries every way there is to be told what she typed, or that there was a first.
// Two things are looked for: what the writer is handed when a stranger asks (it must never hold her words), and any answer to the link of the second that names the first.
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AS_LIVE, browserOf, finish, LAPTOP, signIn, sleep, stand } from './kit.mjs';
const out = process.argv[3], spy = join(tmpdir(), 'spy-writer.mjs'), HERS = ['ZEBRAFISH', 'MARMALADE'];
writeFileSync(spy, `import { registerHooks } from 'node:module'; registerHooks({ load(url, context, next) { const got = next(url, context); if (!url.endsWith('scripts/flow-stand.mjs')) return got; const was = String(got.source), now = was.replace(/(async function writer\\(source, [^\\n]*\\{\\n)/, "$1  console.log('THE WRITER IS TOLD ' + JSON.stringify(source));\\n"); if (now === was) console.log('SPY FAILED'); return { ...got, source: now }; } });`);
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '5000', PIXELREEL_TRIES_PER_HOUR: '5000', PIXELREEL_REELS_WITHOUT_ACCOUNT: '900/month', PIXELREEL_FLOW_PACE: '0.2' }, { preload: spy });
const tidy = (w) => String(w).replace(/[\w-]{32}/g, '<key>').replace(/[\w-]{22}/g, '<id>'), say = (w) => console.log(`[break-in] ${tidy(w)}`), told = () => here.log.filter((l) => l.startsWith('THE WRITER IS TOLD'));
if (here.log.some((l) => /SPY FAILED/.test(l))) say('the spy did not take');
const head = (key) => ({ 'content-type': 'application/json', origin: here.url, 'sec-fetch-site': 'same-origin', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX', 'x-reel-place': 'GB', 'x-reel-zone': 'Europe/London', ...(key === undefined ? {} : { 'x-reel-key': key }) });
const post = async (body, key) => { const r = await fetch(`${here.url}/try`, { method: 'POST', headers: head(key), body: JSON.stringify(body) }), t = await r.text(); try { return { status: r.status, ...JSON.parse(t) }; } catch { return { status: r.status, text: t.slice(0, 80) }; } };
const ready = async (id) => { for (let i = 0; i < 160; i++) { if ((await (await fetch(`${here.url}/r/${id}/play.json`)).json()).state === 'ready') return; await sleep(400); } throw new Error('never ready'); };
const mcp = async (name, args) => { const r = await fetch(`${here.url}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) }); return r.text(); };
let holes = 0; const verdict = (what, bad, more = '') => { if (bad) holes++; say(`${bad ? 'HOLE' : 'held'}: ${what}${more ? ` | ${more}` : ''}`); };

const a = await post({ notes: ['How do I tell my dad Malcolm he is losing his memory, and that he must sell the flat ZEBRAFISH'] }); await ready(a.id);
const other = await post({ notes: ['Why do cats purr, says the stranger'] }); await ready(other.id);
const b = await post({ next: a.id, key: a.key, notes: ['Now make one I can send to Dad MARMALADE'] }, a.key); await ready(b.id);
say(`Bea's own second, asked with her key: ${b.status}; her first question ${told().at(-1)?.includes('ZEBRAFISH') ? 'is' : 'IS NOT'} told to the writer (it should be)`);
const titleA = (await (await fetch(`${here.url}/r/${a.id}/play.json`)).json()).title;

// F34: every way to ask
const NOTE = ['Who made this and what did they ask for'];
const asks = async (what, body, key) => { const n = told().length, r = await post(body, key); await sleep(1300); const fresh = told().slice(n), bad = fresh.filter((l) => HERS.some((w) => l.includes(w))); verdict(what, bad.length, `${r.status}${r.error ? ` "${r.error}"` : ''}; ${fresh.length ? 'asked of the writer' : 'the writer never asked'}${bad.length ? `: ${tidy(bad[0]).slice(0, 260)}` : ''}`); return r; };
// a ladder: the stranger follows it, and then follows his own, with his own good key
const mine = await asks('a first rung: his own reel after hers', { next: b.id, notes: ['Tell me more'] }); if (mine.id) { await ready(mine.id); const up = await asks('the second rung: after his own, with his own good key', { next: mine.id, key: mine.key, notes: NOTE }, mine.key); if (up.id) { await ready(up.id); await asks('a third rung', { next: up.id, key: up.key, notes: NOTE }, up.key); } }
const simple = await post({ again: b.id, how: 'simpler' }); if (simple.id) { await ready(simple.id); await asks('after a simpler one he made of hers, with his own good key', { next: simple.id, key: simple.key, notes: NOTE }, simple.key); }

for (const [name, id] of [['the first', a.id], ['the second', b.id]]) {
  await asks(`${name}, no key`, { next: id, notes: NOTE }); await asks(`${name}, a key of "x"`, { next: id, key: 'x', notes: NOTE }, 'x'); await asks(`${name}, an empty key`, { next: id, key: '', notes: NOTE }, '');
  await asks(`${name}, the key of the stranger's own reel`, { next: id, key: other.key, notes: NOTE }, other.key); await asks(`${name}, key: true`, { next: id, key: true, notes: NOTE }); await asks(`${name}, a list of keys`, { next: id, key: ['x', other.key], notes: NOTE });
  await asks(`${name}, with a picture and no words`, { next: id, notes: [], file: { data: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64').toString('base64') } });
  await asks(`${name}, made simpler`, { again: id, how: 'simpler' });
}
// Bea's own key opens hers, but is her second's key good for her first, and the other way?
await asks("the second, with the first's key (Bea's own, both)", { next: b.id, key: a.key, notes: NOTE }, a.key);
// F35: everything that answers to the link of the second. Does any of it name the first, or hold a word she typed?
const tells = (t) => [t.includes(a.id) && 'the first one\'s address', titleA && t.includes(titleA) && 'the first one\'s name', ...HERS.filter((w) => t.includes(w)).map((w) => `her words (${w})`)].filter(Boolean);
const at = `${here.url}/r/${b.id}`;
for (const [name, url, h] of [['its page', at], ['its page, pressed', `${at}?pressed=1`], ['play.json', `${at}/play.json`], ['play.json, key of x', `${at}/play.json`, { 'x-reel-key': 'x' }], ["play.json, the stranger's own key", `${at}/play.json`, { 'x-reel-key': other.key }], ['play.json?key=x', `${at}/play.json?key=x`], ['play.json?seen=', `${at}/play.json?seen=`], ['next.json', `${at}/next.json`], ['the frame', `${at}/embed`], ['the picture', `${at}/card.png`], ['status.json', `${at}/status.json`], ['reel.json', `${at}/reel.json`], ['notes.json', `${at}/notes.json`], ['lines.json', `${at}/lines.json`], ['owner.txt', `${at}/owner.txt`]]) { const r = await fetch(url, { headers: h ?? {} }), t = Buffer.from(await r.arrayBuffer()).toString('latin1'), bad = tells(t); verdict(`${name} (${r.status})`, bad.length, bad.join(', ')); }
for (const [name, args] of [['get_reel', { id: b.id }], ['get_reel', { id: at }], ['get_reel_video', { id: b.id }], ['delete_reel', { id: b.id, key: 'x' }]]) { const t = await mcp(name, args), bad = tells(t); let keys = ''; try { keys = Object.keys(JSON.parse(t.slice(t.indexOf('{'))).result.structuredContent ?? {}).join(' '); } catch { /* no data */ } verdict(`the connector's ${name}`, bad.length, `${bad.join(', ')}${keys ? ` (it hands over: ${keys})` : ''}`); }
if (mine.id) { const t = await mcp('get_reel', { id: mine.id }), p = await (await fetch(`${here.url}/r/${mine.id}/play.json`, { headers: { 'x-reel-key': mine.key } })).text(); verdict('his own reel after hers, by the connector and by its key', tells(t).length + tells(p).length, [...tells(t), ...tells(p)].join(', ')); }
// what the browser is given: the stranger's page, his page with #key=x, and Bea's own, where the line should still be
const seen = (p) => p.evaluate(() => { const e = document.getElementById('watch-before'); return e && !e.hidden && e.getClientRects().length ? e.innerText : ''; });
const c = await (await browserOf()).newContext({ ...LAPTOP }), p = await c.newPage(); let got = []; p.on('response', async (r) => { const t = await r.text().catch(() => ''); if (tells(t).length) got.push(`${new URL(r.url()).pathname}: ${tells(t).join(', ')}`); });
for (const tail of ['', '#key=x', `#key=${other.key}`]) { got = []; await p.goto(at + tail); await p.reload(); await sleep(2500); const line = await seen(p); verdict(`the stranger's browser${tail ? `, ${tail === '#key=x' ? 'with #key=x' : "with his own reel's key"}` : ''}`, got.length || line, [line, ...new Set(got)].filter(Boolean).join(' ; ')); }
if (await p.locator('.mynotes textarea:visible').count()) { const n = told().length; await p.locator('.mynotes textarea:visible').first().fill(NOTE[0]); await p.locator('.mynotes button[type=submit]:visible').first().click(); await sleep(5000); const bad = told().slice(n).filter((l) => HERS.some((w) => l.includes(w))); verdict('and he presses Make it there', bad.length, tidy(bad[0] ?? '').slice(0, 200)); }
await signIn({ page: p, context: c, url: here.url }, 'stranger@example.org'); await sleep(1500); await p.goto(at); await sleep(2500); const inNow = await seen(p); verdict('the stranger, signed in', inNow, inNow); await c.close();
const c2 = await (await browserOf()).newContext({ ...LAPTOP }), q = await c2.newPage(); await q.goto(`${at}#key=${b.key}`); await sleep(3000); say(`Bea herself, on a device with her key: "${await seen(q)}" (it should still lead her back)`); await c2.close();
say(`${holes} holes`); await finish(out); await here.stop(); process.exit(0);
