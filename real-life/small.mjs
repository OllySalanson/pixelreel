// Runs one story, then hands back one small sheet of its pictures and its words as a text, under 3 MB, and nothing else: what comes down comes over a phone.
// A story may say how: "// sheet: 300 wide, 24 of them, /plans|front/" in its first lines; "// keep: all" keeps everything (only when something is wrong).
import { spawn } from 'node:child_process'; import { readFileSync, readdirSync, rmSync, statSync, writeFileSync, mkdirSync } from 'node:fs'; import { join, relative } from 'node:path'; import { createCanvas, loadImage } from '@napi-rs/canvas';
export async function small(story) {
  const [url, out] = process.argv.slice(2), file = new URL(`./${story}.mjs`, import.meta.url).pathname, head = readFileSync(file, 'utf8').slice(0, 900); mkdirSync(out, { recursive: true }); let words = '';
  const code = await new Promise((done) => { const c = spawn(process.execPath, [file, url, out], { stdio: ['ignore', 'pipe', 'pipe'] }); c.stdout.on('data', (d) => { process.stdout.write(d); words += d; }); c.stderr.on('data', (d) => process.stderr.write(d)); c.on('close', (n) => done(n ?? 1)); });
  if (/\/\/ keep: all/.test(head)) process.exit(code);
  const all = []; const walk = (d) => { for (const f of readdirSync(d, { withFileTypes: true })) f.isDirectory() ? walk(join(d, f.name)) : all.push(join(d, f.name)); }; walk(out);
  const said = /\/\/ sheet: (\d+) wide(?:, (\d+) of them)?(?:, \/(.+)\/)?/.exec(head), wide = Number(said?.[1] ?? 300), most = Number(said?.[2] ?? 24), only = said?.[3] ? new RegExp(said[3]) : null;
  const pics = all.filter((f) => /\.(png|jpe?g|webp)$/i.test(f) && (!only || only.test(f))).sort().slice(0, most), made = [];
  for (const f of pics) { try { const m = await loadImage(readFileSync(f)); made.push([relative(out, f), m, Math.min(Math.round(m.height * wide / m.width), wide * 4)]); } catch { /* a picture cut short */ } }
  if (made.length) { const across = Math.max(1, Math.min(made.length, Math.floor(2400 / (wide + 8)))), rows = []; for (let i = 0; i < made.length; i += across) rows.push(made.slice(i, i + across));
    const tall = rows.reduce((a, r) => a + Math.max(...r.map((x) => x[2])) + 24, 0), c = createCanvas(across * (wide + 8), Math.min(tall, 12000)), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.font = '13px sans-serif'; let y = 0;
    for (const r of rows) { for (const [i, [name, m, h]] of r.entries()) { x.fillStyle = '#000'; x.fillText(name.slice(-44), i * (wide + 8) + 2, y + 14); x.drawImage(m, 0, 0, m.width, h * m.width / wide, i * (wide + 8), y + 20, wide, h); } y += Math.max(...r.map((q) => q[2])) + 24; }
    let q = 82, b; do { b = c.toBuffer('image/jpeg', q); q -= 12; } while (b.length > 2_300_000 && q > 20); for (const f of all) rmSync(f, { force: true }); if (b.length < 2_800_000) writeFileSync(join(out, 'sheet.jpg'), b); console.log(`[small] one sheet of ${made.length} of ${all.length} pictures, ${Math.round(b.length / 1000)} KB`); }
  else for (const f of all) if (statSync(f).size > 200_000 || !/\.(txt|json)$/.test(f)) rmSync(f, { force: true });
  writeFileSync(join(out, 'numbers.txt'), words.slice(-400_000)); process.exit(code);
}
