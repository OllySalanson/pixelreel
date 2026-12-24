// told.mjs <root with the hook> <out dir>: every thing the library has, in every place: how much of its outline is told from what is behind it
import { writeFileSync } from 'node:fs'; const [R, out] = process.argv.slice(2);
const { createKit } = await import(`${R}/src/kit.js`), { reelFromData } = await import(`${R}/src/format.js`), { drawScenes } = await import(`${R}/service/frames.mjs`), { createCanvas } = await import(`${R}/node_modules/@napi-rs/canvas/index.js`), { THINGS, PEOPLE } = await import(`${R}/src/library.js`), { PLACES } = await import(`${R}/src/stage.js`);
const W = 320, H = 180, M = 40, WW = W + 2 * M, make = (w, h) => { const c = createCanvas(w, h); return [c, c.getContext('2d', { willReadFrequently: true })]; }, [c, g] = make(W, H), [c2, g2] = make(WW, H + 2 * M);
const reelOf = (place, is) => ({ format: 'pixelreel/1', title: 'T', scenes: [{ title: 'T', caption: 'One of them is here.', picture: { type: 'stage', place, things: [{ id: 'a', is, spot: 'middle' }], moves: [{ do: 'arrive', who: 'a' }] } }] });
try { await drawScenes(reelOf('home', 'cat'), { parts: [0.5] }); } catch (err) { console.log('first', err.message); }
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, lab = (r, gg, b) => { const R = lin(r), G = lin(gg), B = lin(b), l = Math.cbrt(0.4122 * R + 0.5363 * G + 0.0515 * B), m = Math.cbrt(0.2119 * R + 0.6807 * G + 0.1074 * B), s = Math.cbrt(0.0883 * R + 0.2817 * G + 0.63 * B); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
const memo = new Map(), of = (d, i) => { const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; let v = memo.get(k); if (!v) memo.set(k, v = lab(d[i], d[i + 1], d[i + 2])); return v; }, far = (a, i, b, j) => { const p = of(a, i), q = of(b, j); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const all = [], errs = new Map(), names = [...Object.keys(THINGS), ...Object.keys(PEOPLE)], begun = Date.now(); let n = 0;
for (const place of Object.keys(PLACES)) for (const is of names) {
  if (Date.now() - begun > 1500000) break;
  await new Promise((ok) => setImmediate(ok));
  let seen = null; globalThis.__before = (th, px, draw) => { const m = g.getTransform(), before = g.getImageData(0, 0, W, H).data; g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, WW, H + 2 * M); g2.setTransform(m.a, m.b, m.c, m.d, m.e + M, m.f + M); draw(Object.assign(createKit(g2), { still: true })); seen = { before, own: g2.getImageData(0, 0, WW, H + 2 * M).data }; };
  try { const scene = reelFromData(reelOf(place, is)).scenes[0]; g.setTransform(1, 0, 0, 1, 0, 0); scene.draw(60, Object.assign(createKit(g), { still: true }), scene); } catch (err) { errs.set(err.message.slice(0, 90), (errs.get(err.message.slice(0, 90)) ?? 0) + 1); continue; }
  if (!seen) { errs.set('no hook', (errs.get('no hook') ?? 0) + 1); continue; } n++;
  const a = seen.own, solid = (x, y) => a[(y * WW + x) * 4 + 3] >= 200; let edge = 0, edgeTold = 0, body = 0, bodyTold = 0;
  for (let y = M; y < H + M; y++) for (let x = M; x < W + M; x++) { if (!solid(x, y)) continue; const k = (y * WW + x) * 4, q = ((y - M) * W + x - M) * 4, told = far(a, k, seen.before, q) > 0.1; body++; bodyTold += told; if (!solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1)) { edge++; edgeTold += told; } }
  if (body > 20) all.push([place, is, body, edgeTold / edge, bodyTold / body]);
}
globalThis.__before = null; all.sort((p, q) => p[3] + p[4] - q[3] - q[4]); const pc = (v) => Math.round(v * 100) + '%';
const lines = [`${n} pictures, ${names.length} things in ${Object.keys(PLACES).length} places, ${Math.round((Date.now() - begun) / 1000)} s`, ...[...errs].map(([m, k]) => `ERR ${k}: ${m}`)];
for (const [e, b] of [[0.3, 0.3], [0.4, 0.4], [0.5, 0.5], [0.5, 1.1]]) lines.push(`outline told under ${pc(e)} and body under ${pc(b)}: ${all.filter((r) => r[3] < e && r[4] < b).length}`);
const by = new Map(), placed = new Map(); for (const r of all.filter((r) => r[3] < 0.5 && r[4] < 0.5)) { by.set(r[1], [...(by.get(r[1]) ?? []), r[0]]); placed.set(r[0], (placed.get(r[0]) ?? 0) + 1); }
lines.push('', 'places: ' + [...placed].sort((p, q) => q[1] - p[1]).map(([p, k]) => `${p} ${k}`).join(', '), '', 'things: ' + [...by].sort((p, q) => q[1].length - p[1].length).slice(0, 50).map(([t, p]) => `${t} (${p.join(' ')})`).join('; '), '');
for (const r of all.slice(0, 90)) lines.push(`${pc(r[3])} outline, ${pc(r[4])} body, ${r[2]}px: ${r[1]} in ${r[0]}`); writeFileSync(`${out}/told.txt`, lines.join('\n') + '\n');
const picks = []; for (const r of all) { if (picks.filter((p) => p[1] === r[1]).length > 0 || picks.filter((p) => p[0] === r[0]).length > 4) continue; picks.push(r); if (picks.length === 30) break; }
const [sc, s] = make(5 * 326 + 6, 6 * 206 + 6); s.fillStyle = '#fff'; s.fillRect(0, 0, sc.width, sc.height); for (const [i, r] of picks.entries()) { const scene = reelFromData(reelOf(r[0], r[1])).scenes[0]; g.setTransform(1, 0, 0, 1, 0, 0); scene.draw(60, Object.assign(createKit(g), { still: true }), scene); const X = 6 + (i % 5) * 326, Y = 6 + Math.floor(i / 5) * 206; s.drawImage(c, X, Y); s.fillStyle = '#111'; s.font = '14px sans-serif'; s.fillText(`${r[1]} in ${r[0]}: ${pc(r[3])}, ${pc(r[4])}`, X, Y + 196); }
writeFileSync(`${out}/told.jpg`, sc.toBuffer('image/jpeg', 85));
