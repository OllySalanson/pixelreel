// Inside an older Playwright box: a page of ours with one tiny script at its top falls over when it is opened again, if our styles are on it. Which of their rules is it? Rules are taken away by halves for as long as it still falls over.
import { createRequire } from 'node:module'; import { createServer, request } from 'node:http';
const { webkit, devices } = createRequire('/work/visit.mjs')('playwright'), tag = process.argv[2], nap = (ms) => new Promise((r) => setTimeout(r, ms)), site = 'http://localhost:8800', till = Date.now() + 190_000;
const whole = await (await fetch(site)).text(), href = /href="([^"]*site\.css)"/.exec(whole)[1], css = await (await fetch(site + href)).text();
const html = whole.replace(/<link rel="modulepreload"[^>]*>/g, '').replace(/<script[^>]*>[\s\S]*?<\/script>/g, '').replace(/<link[^>]*rel="(?:preload|manifest|icon|apple-touch-icon)"[^>]*>/g, '').replace(/<link[^>]*rel="stylesheet"[^>]*>/g, '');
function chunks(text) { const all = []; let depth = 0, from = 0, note = false; for (let i = 0; i < text.length; i++) { if (note) { if (text[i] === '*' && text[i + 1] === '/') { note = false; i++; } continue; } if (text[i] === '/' && text[i + 1] === '*') { note = true; i++; continue; } if (text[i] === '{') depth++; else if (text[i] === '}' && --depth === 0) { all.push(text.slice(from, i + 1).replace(/\/\*[\s\S]*?\*\//g, '').trim()); from = i + 1; } else if (text[i] === ';' && depth === 0) { all.push(text.slice(from, i + 1).trim()); from = i + 1; } } return all; }
const sheets = new Map(), port = 8990; let made = 0;
createServer((req, res) => {
  const at = /^\/p(\d+)$/.exec(req.url), sheet = /^\/s(\d+)\.css$/.exec(req.url);
  if (at) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' }).end(html.replace('</head>', `<link rel="stylesheet" href="/s${at[1]}.css"><script src="/tiny.js"></script></head>`)); return; }
  if (sheet) { res.writeHead(200, { 'content-type': 'text/css', 'cache-control': 'public, max-age=31536000, immutable' }).end(sheets.get(Number(sheet[1])).join('\n')); return; }
  if (req.url === '/tiny.js') { res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'public, max-age=31536000, immutable' }).end('window.tiny = 1;'); return; }
  req.pipe(request({ port: 8800, path: req.url, method: req.method, headers: { ...req.headers, host: 'localhost:8800' } }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); }).on('error', () => res.destroy()));
}).listen(port);
async function falls(rules) {
  const n = ++made; sheets.set(n, rules); const browser = await webkit.launch();
  try { const page = await (await browser.newContext({ ...devices['iPhone SE'], viewport: { width: 375, height: 553 } })).newPage(), url = `http://localhost:${port}/p${n}`; if (!await page.goto(url, { timeout: 5000 }).then(() => true, () => false)) return false; await nap(500); return !await page.goto(url, { timeout: 2500 }).then(() => true, () => false); } finally { await Promise.race([browser.close(), nap(2000)]); }
}
let rules = chunks(css); console.log(`[rules ${tag}] ${rules.length} rules; whole falls over: ${await falls(rules)}; none: ${await falls([])}`);
for (let parts = 2; rules.length > 1 && Date.now() < till;) {
  const size = Math.ceil(rules.length / parts), cuts = Array.from({ length: Math.ceil(rules.length / size) }, (_, i) => rules.filter((r, k) => k < i * size || k >= (i + 1) * size)); let took = false;
  for (let i = 0; i < cuts.length && !took && Date.now() < till; i += 3) { const got = await Promise.all(cuts.slice(i, i + 3).map((c) => falls(c).catch(() => false))), k = got.indexOf(true); if (k >= 0) { rules = cuts[i + k]; parts = Math.max(2, parts - 1); took = true; } }
  if (!took) { if (parts >= rules.length) break; parts = Math.min(rules.length, parts * 2); } else console.log(`[rules ${tag}] still falls over with ${rules.length}`);
}
console.log(`[rules ${tag}] LEFT ${rules.length}, again ${await falls(rules)} ${await falls(rules)}:\n${rules.map((r) => `[rules ${tag}]   ${r.replace(/\s+/g, ' ').slice(0, 500)}`).join('\n')}`); process.exit(0);
