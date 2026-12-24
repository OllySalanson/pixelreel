// Old Safaris fall over when one of our pages is opened a second time, over boxes that measure themselves (container) one inside another. Which one change to the styles cures the whole page, scripts and all?
import { createServer, request } from 'node:http'; import { spawn } from 'node:child_process'; import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { AS_LIVE, stand } from './kit.mjs';
const off = (css, sel) => css.replace(new RegExp(`(${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{[^}]*?)container(?:-type)?:[^;}]*;?`, 'g'), '$1');
const CSS = {
  'as it is': (c) => c, 'no box measures itself': (c) => c.replace(/container(?:-type|-name)?:[^;}]*;?/g, ''), 'not .hero': (c) => off(c, '.hero'), 'not the posters': (c) => off(c, '.poster:has(> .shot[data-reel])'), 'not .reel-screen': (c) => off(c, '.reel-screen'),
  'boxes measure themselves only once the page is read': (c) => `${c}\nhtml:not([data-read]) * { container-type: normal !important; }`
};
const BOOT = "\n;(() => { const on = () => { document.documentElement.dataset.read = ''; }; if (document.readyState === 'loading') addEventListener('DOMContentLoaded', on); else on(); })();";
export async function run(box) {
  const here = await stand(8800, { ...AS_LIVE }), names = Object.keys(CSS);
  names.forEach((name, k) => createServer((req, res) => {
    const headers = { ...req.headers, host: 'localhost:8800', 'accept-encoding': 'identity' }, change = /\/site\.css$/.test(req.url) ? CSS[name] : /\/boot\.js$/.test(req.url) ? (b) => b + BOOT : null; if (change) { delete headers['if-none-match']; delete headers['if-modified-since']; }
    req.pipe(request({ port: 8800, path: req.url, method: req.method, headers }, (r) => { const h = { ...r.headers }; if (!change) { res.writeHead(r.statusCode, h); r.pipe(res); return; }
      const parts = []; r.on('data', (d) => parts.push(d)).on('end', () => { delete h['content-length']; delete h['transfer-encoding']; res.writeHead(r.statusCode, h); res.end(change(Buffer.concat(parts).toString())); }); }).on('error', () => res.destroy()));
  }).listen(8920 + k));
  const work = `/tmp/box-${box}`, image = `mcr.microsoft.com/playwright:v${box}`; mkdirSync(work, { recursive: true }); copyFileSync('real-life/box-box.mjs', `${work}/visit.mjs`); writeFileSync(`${work}/names.json`, JSON.stringify(names));
  await new Promise((done) => { spawn('bash', ['-c', `chmod -R 777 ${work}; docker pull --quiet ${image} > /dev/null && timeout 170 docker run --rm --ipc=host --network host -v ${work}:/work -w /work ${image} sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@${box.split('-')[0]} > /dev/null 2>&1; node visit.mjs ${box}"; echo "[box ${box}] ended $?"`], { stdio: 'inherit' }).on('exit', done); });
  await here.stop(); process.exit(0);
}
