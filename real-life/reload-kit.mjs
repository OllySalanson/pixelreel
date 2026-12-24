// The site as it is on 8800, and beside it the same with one thing taken away: 8901 nothing, 8902 no 304, 8903 no modulepreload, 8904 no security policy, 8905 no scripts, 8906 no styles, 8907 no pictures or fonts.
import { createServer, request } from 'node:http'; import { spawn } from 'node:child_process'; import { copyFileSync, mkdirSync } from 'node:fs';
import { AS_LIVE, stand } from './kit.mjs';
export async function run(box, parts = false) {
  const here = await stand(8800, { ...AS_LIVE });
  const whole = { 8901: {}, 8902: { fresh: true }, 8903: { body: (b) => b.replace(/<link rel="modulepreload"[^>]*>/g, '') }, 8904: { headers: ['content-security-policy'] }, 8905: { body: (b) => b.replace(/<script[^>]*>[\s\S]*?<\/script>|<link rel="modulepreload"[^>]*>/g, '') }, 8906: { body: (b) => b.replace(/<link[^>]*rel="stylesheet"[^>]*>/g, '') }, 8907: { body: (b) => b.replace(/<img[^>]*>|<link[^>]*(as="font"|as="image"|icon)[^>]*>/g, '') } };
  const no = (...names) => ({ body: (b) => names.reduce((s, n) => s.replace(new RegExp(`<script[^>]*${n}\\.js[^>]*></script>`, 'g'), ''), b) });
  // which part of the page it is: 8911 on, one script or one line of one taken away
  const some = { 8911: no('boot'), 8912: no('main'), 8913: no('bottle'), 8914: no('letter'), 8915: no('main', 'bottle', 'letter'), 8916: no('boot', 'bottle', 'letter'), 8917: { js: ['boot.js', (b) => b.replace('read.observe(root, { childList: true, subtree: true });', '')] }, 8918: { body: (b) => b.replace(/<link rel="preload"[^>]*>/g, '') }, 8919: { js: ['boot.js', (b) => b.replace(/root\.style\.setProperty\('--bar'[^;]*;/, '')] }, 8920: { js: ['main.js', (b) => b.replace(/wake\(startApp\);/, '')] }, 8921: { js: ['site.css', (b) => b.replace(/@media print/g, '@media none')] } }, take = parts ? some : whole;
  for (const [port, how] of Object.entries(take)) createServer((req, res) => {
    const headers = { ...req.headers, host: 'localhost:8800', 'accept-encoding': 'identity' }; if (how.fresh || how.body || how.js) { delete headers['if-none-match']; delete headers['if-modified-since']; }
    req.pipe(request({ port: 8800, path: req.url, method: req.method, headers }, (r) => { const h = { ...r.headers }; for (const n of how.headers ?? []) delete h[n]; if (how.fresh) { delete h.etag; delete h['last-modified']; }
      const change = how.js ? (req.url.endsWith(how.js[0]) ? how.js[1] : null) : /text\/html/.test(h['content-type'] ?? '') ? how.body : null;
      if (!change) { res.writeHead(r.statusCode, h); r.pipe(res); return; }
      const parts = []; r.on('data', (d) => parts.push(d)).on('end', () => { delete h['content-length']; delete h['transfer-encoding']; res.writeHead(r.statusCode, h); res.end(change(Buffer.concat(parts).toString())); }); }).on('error', () => res.destroy()));
  }).listen(Number(port));
  await new Promise((done) => { const work = `/tmp/reload-${box}`, image = `mcr.microsoft.com/playwright:v${box}`; mkdirSync(work, { recursive: true }); copyFileSync('real-life/reload-box.mjs', `${work}/visit.mjs`);
    spawn('bash', ['-c', `chmod -R 777 ${work}; docker pull --quiet ${image} > /dev/null && timeout 170 docker run --rm --ipc=host --network host -v ${work}:/work -w /work ${image} sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@${box.split('-')[0]} > /dev/null 2>&1; node visit.mjs ${box} ${parts ? 'parts' : ''}"; echo "[reload ${box}] ended $?"`], { stdio: 'inherit' }).on('exit', done); });
  await here.stop(); process.exit(0);
}
