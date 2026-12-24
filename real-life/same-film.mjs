// The film somebody sends on is drawn in half the time now. Is it the same film? Made the old way and the new, of eleven reels, flat and upright, with every ending,
// and opened again picture by picture: the same pictures, the same length, and nothing worse to look at.
// sheet: 460 wide, 12 of them, /./
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { mkdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const out = process.argv[3];
mkdirSync(out, { recursive: true });
const say = (w) => console.log(`[film] ${w}`);
if (spawnSync('ffmpeg', ['-version']).status !== 0) spawnSync('bash', ['-c', 'sudo apt-get update -qq; sudo apt-get install -y -qq ffmpeg'], { timeout: 200000 });
say(`the film maker: ${String(spawnSync('ffmpeg', ['-version']).stdout ?? 'NONE').split('\n')[0].slice(0, 60)}`);
const old = await import('./old-video.mjs'), now = await import('../scripts/video.mjs');
const tmp = '/tmp/films';
mkdirSync(tmp, { recursive: true });
const { createCanvas, ImageData } = await import('@napi-rs/canvas');

/** Every picture of a film, small enough to hold two at once. */
const pictures = async function* (file, w, h) {
  const p = spawn('ffmpeg', ['-loglevel', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { stdio: ['ignore', 'pipe', 'ignore'] });
  const size = w * h * 3;
  let have = [], n = 0;
  for await (const piece of p.stdout) {
    have.push(piece); n += piece.length;
    while (n >= size) { const all = Buffer.concat(have); yield all.subarray(0, size); const rest = all.subarray(size); have = [rest]; n = rest.length; }
  }
};
const about = (file) => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).toString());
const save = (buf, w, h, name) => { const c = createCanvas(w, h), g = c.getContext('2d'), d = new ImageData(w, h); for (let i = 0, j = 0; i < buf.length; i += 3, j += 4) { d.data[j] = buf[i]; d.data[j + 1] = buf[i + 1]; d.data[j + 2] = buf[i + 2]; d.data[j + 3] = 255; } g.putImageData(d, 0, 0); return import('node:fs').then((fs) => fs.writeFileSync(join(out, name), c.toBuffer('image/png'))); };

const theirs = { name: 'The Corner Bakery', web: 'cornerbakery.example' };
const JOBS = [
  ['cup-of-tea', { upright: false, wound: true }], ['cup-of-tea', { upright: true, wound: true }], ['pension-letter', { upright: true }], ['volcano', { upright: false, wound: true }],
  ['the-big-bang', { upright: true, wound: true }], ['electric-wire', { upright: false }], ['dracula-letter', { upright: false, end: theirs }], ['gas-meter', { upright: true, end: theirs }],
  ['offside-rule', { upright: false, still: true }], ['showreel', { upright: false }], ['site-phone', { upright: true, named: false }], ['blue-sky', { upright: false, fps: 12, scale: 3 }]
];
let bad = 0;
const lot = JOBS.filter((_, i) => i % 2 === 0), other = JOBS.filter((_, i) => i % 2 === 1);
const one = async ([name, how]) => {
  const dir = join(process.cwd(), 'reels', name), tag = `${name}-${Object.keys(how).filter((k) => how[k]).join('-') || 'flat'}`;
  if (!existsSync(dir)) { say(`${name}: no such reel`); return; }
  const a = `${tmp}/${tag}-old.mp4`, b = `${tmp}/${tag}-new.mp4`;
  try {
    let t = Date.now();
    await old.renderVideo(dir, a, how);
    const was = Date.now() - t; t = Date.now();
    await now.renderVideo(dir, b, how);
    const is = Date.now() - t;
    const A = about(a), B = about(b), va = A.streams.find((s) => s.codec_type === 'video'), vb = B.streams.find((s) => s.codec_type === 'video'), w = va.width, h = va.height;
    const same = ['width', 'height', 'r_frame_rate', 'nb_frames', 'pix_fmt', 'profile', 'color_range', 'color_space', 'level'].filter((k) => va[k] !== vb[k]).map((k) => `${k} ${va[k]} -> ${vb[k]}`);
    const ia = pictures(a, w, h), ib = pictures(b, w, h);
    let n = 0, worst = { off: 0, at: 0 }, sum = 0, spots = 0, wa, wb;
    for (;;) {
      const [x, y] = await Promise.all([ia.next(), ib.next()]);
      if (x.done || y.done) { if (x.done !== y.done) say(`${tag}: one of them ends sooner, at picture ${n}`); break; }
      let d = 0, big = 0;
      for (let i = 0; i < x.value.length; i += 3) { const e = Math.abs(x.value[i] - y.value[i]) + Math.abs(x.value[i + 1] - y.value[i + 1]) + Math.abs(x.value[i + 2] - y.value[i + 2]); d += e; if (e > 150) big++; }
      const share = big / (w * h);
      sum += d / x.value.length; spots = Math.max(spots, share);
      if (share > worst.off) { worst = { off: share, at: n }; wa = Buffer.from(x.value); wb = Buffer.from(y.value); }
      n++;
    }
    const wrong = same.length || spots > 0.004;
    if (wrong) bad++;
    say(`${wrong ? '!! ' : ''}${tag}: ${(was / 1000).toFixed(1)}s -> ${(is / 1000).toFixed(1)}s to make; ${(statSync(a).size / 1e6).toFixed(2)} -> ${(statSync(b).size / 1e6).toFixed(2)} MB; ${n} pictures of ${w}x${h}; each point off by ${(sum / n).toFixed(2)} of 255 on average; worst picture ${worst.at} (${(worst.at / 20).toFixed(1)}s): ${(worst.off * 100).toFixed(3)}% of it plainly another colour${same.length ? `; CHANGED: ${same.join(', ')}` : ''}; sound ${A.streams.find((s) => s.codec_type === 'audio')?.duration} -> ${B.streams.find((s) => s.codec_type === 'audio')?.duration}`);
    if (wa) { await save(wa, w, h, `${tag}-old.png`); await save(wb, w, h, `${tag}-new.png`); }
  } catch (e) { bad++; say(`!! ${tag}: ${e.message.slice(0, 300)}`); }
};
await Promise.all([lot, other].map(async (jobs) => { for (const j of jobs) await one(j); }));
say(`== done: ${bad} to look at`);
process.exit(0);
