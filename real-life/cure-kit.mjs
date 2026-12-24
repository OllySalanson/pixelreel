// The front page opened twice in an older Safari hangs, whichever of its scripts is away. Which part of the page is it? The page as it is on 8800, and beside it the same with more and more taken away, each on a port of its own.
import { createServer, request } from 'node:http'; import { spawn } from 'node:child_process'; import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { AS_LIVE, stand } from './kit.mjs';
const scripts = (b, put = '') => b.replace(/<link rel="modulepreload"[^>]*>/g, '').replace(/<script[^>]*>[\s\S]*?<\/script>/g, '').replace('</head>', `${put}</head>`), one = '<script src="/tiny.js"></script>', bodyOf = (b, make) => b.replace(/(<body[^>]*>)([\s\S]*)(<\/body>)/, (all, a, inner, z) => a + make(inner) + z);
const top = (inner) => inner.split(/(?=<(?:header|main|section|footer|dialog|aside)\b)/), part = (from, to) => (inner) => { const p = top(inner); return p.slice(Math.floor(p.length * from), Math.ceil(p.length * to)).join(''); };
const BOOT = /<script src="[^"]*boot\.js"><\/script>\s*/, SHEET = /<link rel="stylesheet" href="[^"]*site\.css">\s*/, move = (b, what, before) => { const got = what.exec(b)?.[0] ?? ''; return b.replace(what, '').replace(before, (m) => got + m); };
const KINDS = {
  'as it is': (b) => b, 'boot before the stylesheet': (b) => move(b, BOOT, SHEET), 'boot first in the body': (b) => b.replace(BOOT, '').replace(/<body[^>]*>/, (m) => `${m}${BOOT.exec(b)[0]}`), 'boot waits its turn (defer)': (b) => b.replace(/<script src="([^"]*boot\.js)">/, '<script defer src="$1">'),
  'boot last in the head': (b) => move(b, BOOT, /<\/head>/), 'the stylesheet told to hold the page (blocking=render), boot waits': (b) => b.replace(/<script src="([^"]*boot\.js)">/, '<script defer blocking="render" src="$1">')
};
export async function run(box) {
  const here = await stand(8800, { ...AS_LIVE }), names = Object.keys(KINDS);
  names.forEach((name, k) => createServer((req, res) => {
    if (req.url === '/tiny.js') { res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'max-age=600' }).end('window.tiny = 1;'); return; }
    const headers = { ...req.headers, host: 'localhost:8800', 'accept-encoding': 'identity' }; if (req.url === '/') { delete headers['if-none-match']; delete headers['if-modified-since']; }
    req.pipe(request({ port: 8800, path: req.url, method: req.method, headers }, (r) => { const h = { ...r.headers }; if (!/text\/html/.test(h['content-type'] ?? '')) { res.writeHead(r.statusCode, h); r.pipe(res); return; }
      const parts = []; r.on('data', (d) => parts.push(d)).on('end', () => { delete h['content-length']; delete h['transfer-encoding']; delete h.etag; res.writeHead(r.statusCode, h); res.end(KINDS[name](Buffer.concat(parts).toString())); }); }).on('error', () => res.destroy()));
  }).listen(8920 + k));
  const work = `/tmp/cure-${box}`, image = `mcr.microsoft.com/playwright:v${box}`; mkdirSync(work, { recursive: true }); copyFileSync('real-life/halve-box.mjs', `${work}/visit.mjs`); writeFileSync(`${work}/names.json`, JSON.stringify(names));
  await new Promise((done) => { spawn('bash', ['-c', `chmod -R 777 ${work}; docker pull --quiet ${image} > /dev/null && timeout 150 docker run --rm --ipc=host --network host -v ${work}:/work -w /work ${image} sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@${box.split('-')[0]} > /dev/null 2>&1; node visit.mjs ${box}"; echo "[halve ${box}] ended $?"`], { stdio: 'inherit' }).on('exit', done); });
  await here.stop(); process.exit(0);
}
