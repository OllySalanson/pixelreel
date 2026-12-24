// The page Bea printed for the fridge, three months on. Its square code has had coffee on it, sun on it, a magnet over it, a crease through it. Does a phone still open the reel?
// Two readers of the kind phones carry (jsQR and ZXing) look at each picture; it reads if either does, and what it reads must open the reel.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { AS_LIVE, chromium, finish, madeReel, sleep, stand } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, AS_LIVE), made = await madeReel(here.url);
const box = mkdtempSync(join(tmpdir(), 'readers-')); execFileSync('npm', ['install', '--silent', '--no-audit', '--no-fund', '--prefix', box, 'jsqr', 'zxing-wasm', 'qrcode'], { stdio: 'ignore' });
const need = createRequire(join(box, 'x.js')), jsQR = need('jsqr'), zx = need('zxing-wasm/reader');
zx.prepareZXingModule({ overrides: { wasmBinary: readFileSync(join(box, 'node_modules/zxing-wasm/dist/reader/zxing_reader.wasm')) } });
const b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 4 })).newPage();
await page.goto(made.url); await sleep(1500); await page.emulateMedia({ media: 'print' }); await sleep(600); await page.screenshot({ path: join(out, 'the-page.jpg'), type: 'jpeg', quality: 60, fullPage: true, scale: 'css' });
const codes = await page.evaluate(() => [...document.querySelectorAll('.qr')].map((q) => { const r = q.getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height, near: q.parentElement.innerText.replace(/\s+/g, ' ').slice(0, 120) }; }).filter((r) => r.w > 5));
console.log(`[fridge] codes on the printed page: ${codes.map((c) => `${(c.w / 96 * 2.54).toFixed(1)} cm across, "${c.near}"`).join(' ; ') || 'none'}`);
const QR = need('qrcode'), draw = async (level) => `data:image/png;base64,${(await QR.toBuffer(made.url.replace(/http:\/\/localhost:\d+/, 'https://pixelreel.pro'), { errorCorrectionLevel: level, margin: 0, width: 1200 })).toString('base64')}`;
const ours = await page.locator('.qr').filter({ visible: true }).first().screenshot(); writeFileSync(join(out, 'code.png'), ours);
const lab = await (await b.newContext({ viewport: { width: 900, height: 900 } })).newPage(); await lab.setContent('<body style="margin:0;background:#777">');
const lab_setup = async (data) => {
  const img = new Image(); img.src = data; await img.decode(); let seed = 7; window.hard = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sheet = (size) => { const k = document.createElement('canvas'); k.width = k.height = size; const x = k.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, size, size); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fffcf0'; x.fillRect(size * 0.15, size * 0.15, size * 0.7, size * 0.7); x.drawImage(img, size * (0.35 / 1.7), size * (0.35 / 1.7), size / 1.7, size / 1.7); return [k, x]; };
  const dots = (k, x, f) => { const d = x.getImageData(0, 0, k.width, k.height); for (let i = 0; i < d.data.length; i += 4) { const p = f(d.data[i], d.data[i + 1], d.data[i + 2], (i / 4) % k.width, Math.floor(i / 4 / k.width)); d.data[i] = p[0]; d.data[i + 1] = p[1]; d.data[i + 2] = p[2]; } x.putImageData(d, 0, 0); };
  const redraw = (k, filter, dx = 0) => { const n = document.createElement('canvas'); n.width = k.width; n.height = k.height; const x = n.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, n.width, n.height); x.filter = filter; x.drawImage(k, dx, 0); x.filter = 'none'; return [n, x]; };
  const warp = (k, map) => { const n = document.createElement('canvas'); n.width = k.width; n.height = k.height; const x = n.getContext('2d', { willReadFrequently: true }), from = k.getContext('2d').getImageData(0, 0, k.width, k.height), to = x.createImageData(k.width, k.height), S = k.width; for (let y = 0; y < S; y++) for (let i = 0; i < S; i++) { const [u, v] = map(i / S, y / S), a = Math.round(u * S), q = Math.round(v * S), t = (y * S + i) * 4, inn = a >= 0 && q >= 0 && a < S && q < S, f = (q * S + a) * 4; for (let z = 0; z < 3; z++) to.data[t + z] = inn ? from.data[f + z] : 110; to.data[t + 3] = 255; } x.putImageData(to, 0, 0); return [n, x]; };
  const S = 480, at = 0.35 / 1.7, side = 1 / 1.7;   // where the code lies in the picture: from `at`, `side` wide
  window.looks = {
    'as printed': () => sheet(S), 'from arm\'s length, a little out of focus': () => redraw(sheet(200)[0], 'blur(0.8px)'), 'from across the kitchen': () => redraw(sheet(110)[0], 'blur(0.4px)'),
    'a coffee ring right over it': () => { const [k, x] = sheet(S); x.globalCompositeOperation = 'multiply'; for (let i = 0; i < 3; i++) { x.strokeStyle = `rgba(120, 70, 25, ${0.3 * window.hard})`; x.lineWidth = (8 - i * 2) * window.hard; x.beginPath(); x.arc(S / 2 + i * 3, S / 2 - i * 2, S * 0.2, 0, 7); x.stroke(); } return [k, x]; },
    'folded in four': () => { const [k, x] = sheet(S); x.fillStyle = 'rgba(255,255,255,0.95)'; const w = 4 * window.hard; x.fillRect(S * 0.46 - w / 2, 0, w, S); x.fillRect(0, S * 0.55 - w / 2, S, w); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(S * 0.46 + w / 2, 0, 3, S); x.fillRect(0, S * 0.55 + w / 2, S, 3); return [k, x]; },
    'three months of sun': () => { const [k, x] = sheet(S); dots(k, x, (r, g, z) => [205 + r * 0.17, 200 + g * 0.17, 180 + z * 0.17]); return [k, x]; },
    'a dim kitchen, yellow paper': () => { const [k, x] = sheet(S); dots(k, x, (r, g, z) => { const n = (rnd() - 0.5) * 26; return [12 + r * 0.24 + n, 10 + g * 0.21 + n, 8 + z * 0.1 + n]; }); return [k, x]; },
    'the ink running out': () => { const [k, x] = sheet(S); x.fillStyle = '#fff'; for (let y = 0; y < S; y += 14) x.fillRect(0, y, S, 2 * window.hard); return [k, x]; },
    'copied on the school copier, twice': () => { let r = redraw(sheet(S)[0], 'blur(1.6px)'); dots(...r, (a) => { const v = a + (rnd() - 0.5) * 90 > 120 ? 255 : 0; return [v, v, v]; }); r = redraw(r[0], 'blur(1.4px)'); dots(...r, (a) => { const v = a > 125 ? 255 : 0; return [v, v, v]; }); return r; },
    'a small magnet over the middle': () => { const [k, x] = sheet(S); x.fillStyle = '#c33'; x.beginPath(); x.arc(S / 2, S / 2, S * side * 0.1, 0, 7); x.fill(); return [k, x]; }, 'a big magnet over the middle': () => { const [k, x] = sheet(S); x.fillStyle = '#c33'; x.beginPath(); x.arc(S / 2, S / 2, S * side * 0.15 * (0.7 + window.hard * 0.3), 0, 7); x.fill(); return [k, x]; },
    'the bottom right corner torn off': () => { const [k, x] = sheet(S); x.fillStyle = '#777'; x.beginPath(); const e = S * (at + side); x.moveTo(e + 40, e - S * side * 0.24); x.lineTo(e + 40, e + 40); x.lineTo(e - S * side * 0.24, e + 40); x.fill(); return [k, x]; },
    'a flash in the plastic cover': () => { const [k, x] = sheet(S); const g = x.createRadialGradient(S * 0.62, S * 0.42, 0, S * 0.62, S * 0.42, S * 0.07 * window.hard); g.addColorStop(0, '#fff'); g.addColorStop(0.7, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); return [k, x]; },
    'from the side, half turned away': () => warp(sheet(S)[0], (u, v) => { const t = 1 / (1.7 - 0.9 * u), w = (u - 0.5) * 1.9 * t + 0.5; return [w, (v - 0.5) * 1.75 * t + 0.5]; }),
    'wrapped round a jam jar': () => warp(sheet(S)[0], (u, v) => { const w = (u - 0.5) / (0.6 - 0.1 * window.hard); return Math.abs(w) >= 1 ? [-1, -1] : [0.5 + Math.asin(w) * (0.6 - 0.1 * window.hard), v - 0.05 * Math.sqrt(1 - w * w) + 0.04]; }),
    'steamed and wavy': () => warp(sheet(S)[0], (u, v) => [u + 0.004 * window.hard * Math.sin(v * 22), v + 0.004 * window.hard * Math.sin(u * 19)]), 'upside down': () => warp(sheet(S)[0], (u, v) => [1 - u, 1 - v]), 'on a window, seen from behind': () => warp(sheet(S)[0], (u, v) => [1 - u, v]),
    'a hand that shakes': () => { const [k, x] = sheet(S), n = document.createElement('canvas'); n.width = n.height = S; const y = n.getContext('2d', { willReadFrequently: true }); y.fillStyle = '#fff'; y.fillRect(0, 0, S, S); for (let i = 0; i < 9; i++) { y.globalAlpha = 1 / (i + 1); y.drawImage(k, i - 4, (i - 4) / 2); } return [n, y]; },
    'a child coloured it in': () => { const [k, x] = sheet(S); x.globalAlpha = 0.8; x.strokeStyle = '#2a5bd7'; x.lineWidth = 2.5 * window.hard; x.beginPath(); for (let i = 0; i < 13 * window.hard; i++) x.lineTo(S * (at + side * rnd()), S * (at + side * rnd())); x.stroke(); return [k, x]; }
  };
};
const kinds = { 'as it is (M)': 'M', 'sturdier (Q)': 'Q', 'sturdiest (H)': 'H' }, tally = {}, setup = lab_setup;
for (const [kind, level] of Object.entries(kinds)) {
  await lab.evaluate(setup, await draw(level)); tally[kind] = [];
  for (const hard of [1, 2]) { await lab.evaluate((h) => { window.hard = h; }, hard); for (const name of await lab.evaluate(() => Object.keys(window.looks))) {
    const got = await lab.evaluate((n) => { const [k, x] = window.looks[n](); const d = x.getImageData(0, 0, k.width, k.height); let s = ''; for (let i = 0; i < d.data.length; i += 0x8000) s += String.fromCharCode(...d.data.subarray(i, i + 0x8000)); return { w: k.width, data: btoa(s), url: k.toDataURL('image/jpeg', 0.8) }; }, name);
    const data = new Uint8ClampedArray(Buffer.from(got.data, 'base64')), one = jsQR(data, got.w, got.w)?.data ?? '', two = (await zx.readBarcodes({ data, width: got.w, height: got.w }, { formats: ['QRCode'], tryHarder: true }))[0]?.text ?? '';
    if (level === 'M') writeFileSync(join(out, `code-${hard}-${name.replace(/\W+/g, '-')}.jpg`), Buffer.from(got.url.split(',')[1], 'base64')); tally[kind].push([`${name}${hard > 1 ? ', badly' : ''}`, Number(Boolean(one)) + Number(Boolean(two))]);
  } }
}
const all = Object.values(tally); for (let i = 0; i < all[0].length; i++) console.log(`[fridge] ${all[0][i][0]}: ${Object.keys(kinds).map((k, n) => `${k} ${['NO', 'one of two', 'both'][all[n][i][1]]}`).join(', ')}`);
for (const [k, list] of Object.entries(tally)) console.log(`[fridge] ${k}: ${list.filter(([, n]) => n).length} of ${list.length} read`);
await b.close(); await finish(out); await here.stop(); process.exit(0);
