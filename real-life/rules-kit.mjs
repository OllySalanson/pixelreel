// The front page opened twice in an older Safari hangs, whichever of its scripts is away. Which part of the page is it? The page as it is on 8800, and beside it the same with more and more taken away, each on a port of its own.
import { createServer, request } from 'node:http'; import { spawn } from 'node:child_process'; import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { AS_LIVE, stand } from './kit.mjs';
const scripts = (b, put = '') => b.replace(/<link rel="modulepreload"[^>]*>/g, '').replace(/<script[^>]*>[\s\S]*?<\/script>/g, '').replace('</head>', `${put}</head>`), one = '<script src="/tiny.js"></script>', bodyOf = (b, make) => b.replace(/(<body[^>]*>)([\s\S]*)(<\/body>)/, (all, a, inner, z) => a + make(inner) + z);
const top = (inner) => inner.split(/(?=<(?:header|main|section|footer|dialog|aside)\b)/), part = (from, to) => (inner) => { const p = top(inner); return p.slice(Math.floor(p.length * from), Math.ceil(p.length * to)).join(''); };
const KINDS = {
  'whole': (b) => b, 'one tiny script, nothing else of ours': (b) => scripts(b, one), 'a tiny script that waits': (b) => scripts(b, '<script src="/tiny.js" defer></script>'),
  'tiny script, no styles': (b) => scripts(b, one).replace(/<link[^>]*rel="stylesheet"[^>]*>/g, ''), 'tiny script, empty body': (b) => bodyOf(scripts(b, one), () => '<main id="main">Hello</main>'), 'tiny script, no pictures drawn as svg': (b) => scripts(b, one).replace(/<svg[\s\S]*?<\/svg>/g, ''),
  'tiny script, no preloads': (b) => scripts(b, one).replace(/<link rel="preload"[^>]*>/g, ''), 'tiny script, no manifest or icons': (b) => scripts(b, one).replace(/<link[^>]*rel="(?:manifest|icon|apple-touch-icon)"[^>]*>/g, ''), 'tiny script, no dialogs': (b) => scripts(b, one).replace(/<dialog[\s\S]*?<\/dialog>/g, ''),
  'tiny script, first half of the body': (b) => bodyOf(scripts(b, one), part(0, 0.5)), 'tiny script, second half': (b) => bodyOf(scripts(b, one), part(0.5, 1)), 'tiny script, no forms or boxes': (b) => scripts(b, one).replace(/<textarea[\s\S]*?<\/textarea>|<input[^>]*>/g, ''), 'no scripts at all': (b) => scripts(b)
};
export async function run(box) {
  const here = await stand(8800, { ...AS_LIVE }), names = Object.keys(KINDS);
  names.forEach((name, k) => createServer((req, res) => {
    if (req.url === '/tiny.js') { res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'max-age=600' }).end('window.tiny = 1;'); return; }
    const headers = { ...req.headers, host: 'localhost:8800', 'accept-encoding': 'identity' }; if (req.url === '/') { delete headers['if-none-match']; delete headers['if-modified-since']; }
    req.pipe(request({ port: 8800, path: req.url, method: req.method, headers }, (r) => { const h = { ...r.headers }; if (!/text\/html/.test(h['content-type'] ?? '')) { res.writeHead(r.statusCode, h); r.pipe(res); return; }
      const parts = []; r.on('data', (d) => parts.push(d)).on('end', () => { delete h['content-length']; delete h['transfer-encoding']; delete h.etag; res.writeHead(r.statusCode, h); res.end(KINDS[name](Buffer.concat(parts).toString())); }); }).on('error', () => res.destroy()));
  }).listen(8920 + k));
  const work = `/tmp/rules-${box}`, image = `mcr.microsoft.com/playwright:v${box}`; mkdirSync(work, { recursive: true }); copyFileSync('real-life/rules-box.mjs', `${work}/visit.mjs`); writeFileSync(`${work}/names.json`, JSON.stringify(names));
  await new Promise((done) => { spawn('bash', ['-c', `chmod -R 777 ${work}; docker pull --quiet ${image} > /dev/null && timeout 230 docker run --rm --ipc=host --network host -v ${work}:/work -w /work ${image} sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@${box.split('-')[0]} > /dev/null 2>&1; node visit.mjs ${box}"; echo "[rules ${box}] ended $?"`], { stdio: 'inherit' }).on('exit', done); });
  await here.stop(); process.exit(0);
}
