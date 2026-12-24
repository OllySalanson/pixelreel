// Could a reel's flashing hurt somebody with photosensitive epilepsy? The rule everywhere (WCAG 2.3.1, from the television one): no more than three flashes in any one
// second over more than a quarter of the ten degrees the eye takes in. A flash is a pair of opposite changes in brightness of a tenth or more, the darker side under 0.8;
// or a pair to and from a full red. Every movement a picture can make is drawn here thirty times a second, as the player draws it, and each of its dots is counted.
// A view is an eye's ten degrees; it has flashed when a quarter of it went one way (more than went the other: something that only moves darkens as much as it lightens) and then the other, each within a tenth of a second.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const FPS = 30, W = 320, H = 180, N = W * H;
// ten degrees is 341 by 256 dots of a screen; in dots of the reel, where it fills a laptop's screen, and where it stands in its page there
const EYE = { full: [80, 60], page: [213, 160] };
if (!isMainThread) {
  const { createCanvas, GlobalFonts } = await import('@napi-rs/canvas'); GlobalFonts.registerFromPath('fonts/orange-kid.woff2', 'Orange Kid');
  const { createKit } = await import('../src/kit.js'), { drawPicture } = await import('../src/pictures.js');
  const lin = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  parentPort.on('message', ({ name, scenes, seconds, every, how }) => {
    const c = createCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true }), px = createKit(g); g.imageSmoothingEnabled = false;
    const track = () => ({ hi: new Float32Array(N).fill(-1), lo: new Float32Array(N).fill(9), dir: new Int8Array(N), up: new Int32Array(N).fill(-99), down: new Int32Array(N).fill(-99) });
    const views = Object.entries(EYE).map(([kind, [w, h]]) => { const at = []; for (let y = 0; y + h <= H; y += kind === 'full' ? 10 : 20) for (let x = 0; x + w <= W; x += kind === 'full' ? 10 : 20) at.push([x, y]); return { kind, w, h, at, last: new Int8Array(at.length), turns: at.map(() => []) }; });
    const all = [track(), track()], worst = { full: 0, page: 0, red: 0, share: 0, t: 0 }; let bad = null; const tables = [0, 1, 2, 3].map(() => new Int32Array((W + 1) * (H + 1)));
    const table = (sum, when, f) => { for (let y = 0; y < H; y++) { let row = 0; for (let x = 0; x < W; x++) { if (f - when[y * W + x] < 3) row++; sum[(y + 1) * (W + 1) + x + 1] = sum[y * (W + 1) + x + 1] + row; } } return sum; };
    const share = (sum, x, y, w, h) => (sum[(y + h) * (W + 1) + x + w] - sum[y * (W + 1) + x + w] - sum[(y + h) * (W + 1) + x] + sum[y * (W + 1) + x]) / (w * h);
    try {
      for (let f = 0; f < seconds * FPS; f++) {
        const t = f / FPS; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
        if (every) { const k = Math.floor(t / every); drawPicture(scenes[k % scenes.length].picture, how === 'still' ? 6 : t % every, px, scenes[k % scenes.length].drawn ?? {}); } else drawPicture(scenes[0].picture, t, px, scenes[0].drawn ?? {});
        const d = g.getImageData(0, 0, W, H).data;
        for (let i = 0, j = 0; i < N; i++, j += 4) {
          const R = lin[d[j]], G = lin[d[j + 1]], B = lin[d[j + 2]], L = 0.2126 * R + 0.7152 * G + 0.0722 * B, red = Math.max(0, R - G - B), full = R / (R + G + B + 1e-6) >= 0.8;
          for (let k = 0; k < 2; k++) {
            const T = all[k], v = k ? red : L, step = k ? 20 / 320 : 0.1; if (v > T.hi[i]) T.hi[i] = v; if (v < T.lo[i]) T.lo[i] = v;
            let turn = 0; if (T.dir[i] !== -1 && T.hi[i] - v >= step && (k ? true : v < 0.8)) turn = -1; else if (T.dir[i] !== 1 && v - T.lo[i] >= step && (k ? full : T.lo[i] < 0.8)) turn = 1;
            if (turn) { T.dir[i] = turn; T.hi[i] = T.lo[i] = v; (turn > 0 ? T.up : T.down)[i] = f; }
          }
        }
        for (let k = 0; k < 2; k++) { const up = table(tables[k * 2], all[k].up, f), down = table(tables[k * 2 + 1], all[k].down, f);
          for (const v of views) { if (k && v.kind === 'page') continue; const last = k ? (v.redLast ??= new Int8Array(v.at.length)) : v.last, turns = k ? (v.redTurns ??= v.at.map(() => [])) : v.turns;
            v.at.forEach(([x, y], n) => { const u = share(up, x, y, v.w, v.h), d = share(down, x, y, v.w, v.h); if (v.kind === 'full' && !k) worst.share = Math.max(worst.share, Math.abs(u - d)); let turn = 0; if (u - d >= 0.25 && last[n] !== 1) turn = 1; else if (d - u >= 0.25 && last[n] !== -1) turn = -1; if (!turn) return; last[n] = turn; const q = turns[n]; q.push(f); while (f - q[0] >= FPS) q.shift(); const key = k ? 'red' : v.kind; if (q.length / 2 > worst[key]) { worst[key] = q.length / 2; if (key !== 'page') worst.t = t; } }); } }
      }
    } catch (e) { bad = e.message.split('\n')[0]; }
    parentPort.postMessage({ name, ...worst, bad });
  });
} else {
  const out = process.argv[3], jobs = [], one = (name, picture, seconds = 9, drawn) => jobs.push({ name, scenes: [{ picture, drawn }], seconds });
  // a control: a square that flashes five times a second must be caught, and one that flashes twice must not. (A card's cursor blinks; here a picture is swapped)
  const [light, dark] = ['kitchen', 'night'].map((place) => ({ picture: { type: 'stage', place, things: [], moves: [] } }));
  jobs.push({ name: 'CONTROL five flashes a second, must be caught', scenes: [light, dark], every: 0.1, seconds: 4 }, { name: 'CONTROL two flashes a second, must not be', scenes: [light, dark], every: 0.25, seconds: 4 });
  const { MOVE_LOOKS } = await import('../scripts/library.mjs'), { createBank, fill } = await import('../service/bank.mjs'), bank = createBank();
  const banked = (name, picture, seconds = 9) => { const { raw } = fill({ scenes: [{ picture: structuredClone(picture) }] }, bank); one(name, raw.scenes[0].picture, seconds, raw.drawings ?? {}); };
  for (const l of MOVE_LOOKS) banked(`move: ${l.use ?? l.name ?? l.stage.moves.map((m) => m.do).join('+')}`, { type: 'stage', ...l.stage }, 9);
  // the most a writer could ask for at once, and by day and by night
  for (const place of ['night', 'outside', 'plain', 'kitchen']) {
    const three = ['left', 'middle', 'right'].map((spot, i) => ({ id: `t${i}`, is: ['volcano', 'rocket', 'house'][i], spot, size: 'big' }));
    banked(`three bursting again and again, ${place}`, { type: 'stage', place, things: three, moves: three.map((x, i) => ({ do: 'burst', on: x.id, again: true, at: 0.5 + i * 0.2 })) }, 9);
    banked(`bursts, burning, shaking and glowing at once, ${place}`, { type: 'stage', place, things: three, moves: [{ do: 'burst', on: 't0', again: true, at: 0.5 }, { do: 'burn', on: 't2', at: 0.6 }, { do: 'shake', who: 't1', again: true, at: 0.7 }, { do: 'glow', on: 't1', at: 0.8 }, { do: 'fall', what: 'confetti', at: 0.9 }] }, 9);
    banked(`two fighting, big, ${place}`, { type: 'stage', place, things: [{ id: 'a', is: 'man', spot: 'left', size: 'big' }, { id: 'b', is: 'woman', spot: 'right', size: 'big' }], moves: [{ do: 'fight', who: 'a', to: 'b', at: 0.5 }] }, 9);
    banked(`everybody cheers, ${place}`, { type: 'stage', place, things: ['far-left', 'left', 'middle', 'right', 'far-right'].map((spot, i) => ({ id: `p${i}`, is: ['man', 'woman', 'girl', 'boy', 'people'][i], spot })), moves: [{ do: 'cheer', at: 0.5 }] }, 9);
    banked(`spin and beat, big, ${place}`, { type: 'stage', place, things: [{ id: 'a', is: 'gear', spot: 'left', size: 'big' }, { id: 'b', is: 'heart', spot: 'right', size: 'big' }], moves: [{ do: 'spin', who: 'a', at: 0.5 }, { do: 'beat', who: 'b', at: 0.6 }] }, 9);
  }
  // every scene of every reel that is in the repository; and each reel with a scene shown for a tenth, and for a third, of a second (Next held down, or pressed fast)
  const reels = readdirSync('reels').filter((n) => existsSync(join('reels', n, 'reel.json'))).map((n) => [n, JSON.parse(readFileSync(join('reels', n, 'reel.json'), 'utf8'))]);
  for (const [n, r] of reels) if (!/^voice-/.test(n)) { r.scenes.forEach((s, i) => { if (s.picture) one(`reel ${n}, scene ${i + 1}`, s.picture, 8, r.drawings ?? {}); }); const scenes = r.scenes.filter((s) => s.picture).map((s) => ({ picture: s.picture, drawn: r.drawings ?? {} })); if (scenes.length > 1 && !/-door|-till|-here/.test(n)) for (const every of [1 / 30, 0.1, 0.25]) jobs.push({ name: `NEXT every ${every.toFixed(2)} s through ${n}`, scenes, every, seconds: 4, how: 'still' }); }
  if (process.env.SMOKE) jobs.splice(6);
  const rows = [], total = jobs.length, began = Date.now();
  await Promise.all(Array.from({ length: process.env.SMOKE ? 2 : 4 }, () => new Promise((done) => { const w = new Worker(new URL(import.meta.url)); const next = () => { const j = jobs.shift(); if (!j) { w.terminate(); done(); return; } w.postMessage(j); }; w.on('message', (r) => { rows.push(r); next(); }); w.on('error', (e) => { console.log(`[flashes] !! ${e.message}`); done(); }); next(); })));
  const line = (r) => `[flashes] ${r.full > 3 || r.red > 3 ? 'TOO MUCH' : r.full > 2 || r.red > 2 ? 'near' : 'fine'} ${r.name}: most flashes in a second, filling the screen ${r.full}, in its page ${r.page}, red ${r.red}; most of a view changing at once ${Math.round(100 * r.share)}%, at ${r.t.toFixed(1)} s${r.bad ? ` !! ${r.bad}` : ''}`;
  rows.sort((a, b) => Math.max(b.full, b.red) - Math.max(a.full, a.red) || b.share - a.share); console.log(`[flashes] ${total} looked at in ${Math.round((Date.now() - began) / 1000)} s; ${rows.filter((r) => r.full > 3 || r.red > 3).length} over the line`);
  for (const r of rows.filter((r, i) => i < 45 || /CONTROL/.test(r.name) || r.bad)) console.log(line(r));
  writeFileSync(join(out, 'flashes.json'), JSON.stringify(rows, null, 1)); process.exit(0);
}
