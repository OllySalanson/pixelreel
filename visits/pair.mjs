// The same visit made twice, to main's site and to a branch's, on this machine at no cost, with each picture put beside its
// other half. A visit of its own: `import { pair } from './pair.mjs'`, then node scripts/visit.mjs visits/<name>.mjs <folder> --stand
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { chromium, devices } from 'playwright';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const root = resolve('.');

/** A stand of `ref`'s own site on `port`, its stand script changed by `patch` first. */
export async function standOf(ref, port, env, patch) {
  const dir = resolve(`../site-${port}`);
  git('fetch', '-q', '--depth', '1', 'https://github.com/OllySalanson/pixelreel.git', `refs/heads/${ref}`);
  git('worktree', 'add', '-q', '--detach', dir, 'FETCH_HEAD');
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'));
  const file = join(dir, 'scripts/flow-stand.mjs');
  if (patch) writeFileSync(file, patch(readFileSync(file, 'utf8')));
  const child = spawn(process.execPath, ['scripts/flow-stand.mjs', String(port)], { cwd: dir, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  let said = '';
  for (const from of [child.stdout, child.stderr]) from.on('data', (bit) => { said += bit; });
  const url = `http://localhost:${port}`;
  for (let i = 0; i < 120; i++) {
    if (await fetch(url).then((r) => r.ok, () => false)) return { url, dir, said: () => said, stop: () => child.kill() };
    if (child.exitCode !== null) break;
    await new Promise((ok) => setTimeout(ok, 1000));
  }
  throw new Error(`the stand of ${ref} did not open:\n${said}`);
}

/** Two pictures beside each other, or one over the other where they are wide, under Before and After. */
export async function beside(files, out) {
  const { createCanvas, GlobalFonts, loadImage } = createRequire(join(root, 'package.json'))('@napi-rs/canvas');
  GlobalFonts.registerFromPath(join(root, 'fonts/orange-kid.woff2'), 'Orange Kid');
  const [a, b] = await Promise.all(files.map((file) => loadImage(readFileSync(file)))), wide = a.width > a.height;
  const most = wide ? 1000 : 520, k = Math.min(1, most / a.width), w = Math.round(a.width * k), ha = Math.round(a.height * k), hb = Math.round(b.height * k), gap = 20, head = 48;
  const c = wide ? createCanvas(w + 2 * gap, ha + hb + 2 * head + 2 * gap) : createCanvas(2 * w + 3 * gap, Math.max(ha, hb) + head + gap), g = c.getContext('2d');
  g.fillStyle = '#13203a';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fdf6e3';
  g.font = '36px "Orange Kid"';
  const at = wide ? [[gap, head], [gap, 2 * head + ha + gap / 2]] : [[gap, head], [2 * gap + w, head]];
  [[a, 'Before', ha], [b, 'After', hb]].forEach(([picture, word, h], i) => { g.fillText(word, at[i][0], at[i][1] - 14); g.drawImage(picture, at[i][0], at[i][1], w, h); });
  writeFileSync(out, c.toBuffer('image/png'));
}

/**
 * Does `steps({ page, context, shot, url, side, say })` on main's site and on branch `after`'s, `before` being main unless said.
 * `look` is the browser's (a device's, a size, a locale); `film` keeps a film of each. `shot(name)` takes a picture for each side.
 */
export async function pair({ before = 'main', after, env = {}, patch = null, look = { ...devices['Pixel 7'], locale: 'en-GB' }, film = false, steps }) {
  const out = process.argv[3], names = [];
  for (const [side, ref, port] of [['before', before, 8801], ['after', after, 8802]]) {
    const stand = await standOf(ref, port, env, patch), browser = await chromium.launch();
    const context = await browser.newContext({ timezoneId: 'Europe/London', ...look, ...(film ? { recordVideo: { dir: join(out, side), size: look.viewport } } : {}) });
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const page = await context.newPage(), say = (line) => console.log(`${side}: ${line}`);
    page.on('pageerror', (err) => say(`the page said ${err.message}`));
    const shot = async (name, options = {}) => { await page.screenshot({ path: `${out}/${side}-${name}.png`, ...options }); if (!names.includes(name)) names.push(name); };
    try {
      await steps({ page, context, browser, shot, url: stand.url, side, say, stand });
    } catch (err) {
      say(`stopped: ${err.stack}`);
      await shot('stopped').catch(() => {});
      process.exitCode = 1;
    }
    await context.close();
    await browser.close();
    writeFileSync(`${out}/${side}-stand.txt`, stand.said());
    stand.stop();
  }
  for (const name of names) await beside(['before', 'after'].map((side) => `${out}/${side}-${name}.png`), `${out}/pair-${name}.png`).catch((err) => console.log(`${name}: no pair, ${err.message}`));
}
