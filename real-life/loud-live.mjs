// How loud is it, really? The sound that comes out of a real Chrome on the live site is recorded at the loudspeaker, and measured as broadcasters do (LUFS: ten more is about twice as loud).
// An example, then the voice that reads a visitor's own film. And is the first word whole? Looked at and listened to only.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
process.env.KIT_BRAKE_MS = '420000';
const { chromium, sleep } = await import('./kit.mjs');
const out = `${process.argv[3]}/loud`, site = 'https://pixelreel.pro'; mkdirSync(out, { recursive: true });
const sh = (cmd, ms = 60000) => { try { return execFileSync('bash', ['-c', cmd], { timeout: ms, maxBuffer: 5e7, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim(); } catch (e) { return `FAILED ${String(e.stderr ?? e.message).slice(0, 300)}`; } };
const say = (w) => console.log(`[loud] ${w}`);
say(sh('sudo apt-get install -y pulseaudio pulseaudio-utils ffmpeg > /tmp/apt.log 2>&1; pulseaudio --start --exit-idle-time=-1; sleep 1; pactl load-module module-null-sink sink_name=mouth; pactl set-default-sink mouth; pactl info | grep -i "default sink"', 120000).replace(/\n/g, ' '));
const b = await chromium.launch({ channel: 'chromium', headless: true, ignoreDefaultArgs: ['--mute-audio'], args: ['--autoplay-policy=no-user-gesture-required'] });
const c = await b.newContext({ viewport: { width: 1200, height: 800 }, locale: 'en-GB', timezoneId: 'Europe/London' }); await c.route(/google-analytics|googletagmanager/, (r) => r.abort()); await c.route((u) => u.hostname === 'pixelreel.pro', (r) => (['GET', 'HEAD'].includes(r.request().method()) ? r.continue() : r.abort()));
const measure = (f) => { const o = sh(`ffmpeg -hide_banner -nostats -i ${f} -af "silencedetect=n=-50dB:d=0.05,ebur128=peak=true" -f null - 2>&1`); return { lufs: Number(/I:\s+(-?[\d.]+) LUFS(?![\s\S]*I:\s)/.exec(o)?.[1]), peak: Number([...o.matchAll(/Peak:\s+(-?[\d.]+) dBFS/g)].at(-1)?.[1]) }; };
const hear = async (name, path, press, ms = 9000) => {
  const p = await c.newPage(), f = `${out}/${name}.wav`; await p.goto(site + path, { waitUntil: 'load' }); await sleep(3000);
  const rec = spawn('parec', ['--device=mouth.monitor', '--file-format=wav', f], { stdio: 'ignore' }); await sleep(700); const said = await press(p).catch((e) => `NOT PRESSED: ${e.message.split('\n')[0].slice(0, 90)}`); await sleep(ms); rec.kill('SIGTERM'); await sleep(400);
  const m = measure(f); say(`${name}: ${m.lufs} LUFS, highest ${m.peak} dB; ${said ?? ''}`); await p.close(); return m.lufs;
};
const play = async (p) => { const k = p.locator('main .reel button:visible').filter({ hasText: /^\s*Play/ }).first(); await k.click({ timeout: 8000 }); return 'played'; };
const got = {}; for (const x of ['offside-rule', 'gas-meter']) got[x] = await hear(x, `/watch/${x}`, play);
const FILES = {"harper": "7709c6129aaf7ffc.mp3", "imogen": "3eefaa1206cc12e8.mp3", "linda": "00b49b15e1734ea4.mp3", "stuart": "f50e3256d87b68bd.mp3", "catriona": "e29e35408925dd10.mp3", "mihika": "845c1f0b79b1285a.mp3"};
for (const [name, file] of Object.entries(FILES)) got[name] = await hear(`voice-${name}`, '/how', (p) => p.evaluate(async (u) => { const a = new Audio(u); await a.play(); return u; }, `/reels/voice-${name}/audio/${file}`), 7000);
say(`all of it: ${JSON.stringify(got)}`); await b.close(); process.exit(0);
