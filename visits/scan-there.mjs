// scan.mjs <tree> <out.json> <from> <to>: every ready reel drawn as it plays, two moments a second, and what might be hard to see:
//  thing: how much of a thing's edge stands out from what is behind it;  words: how far words stand out from what they are on;
//  named: a thing stepped back just as the voice says its name;  jump: how much of the picture changes at once as one scene gives way to another in the same place
import { readFileSync, writeFileSync } from 'node:fs'; import { resolve } from 'node:path'; import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
GlobalFonts.registerFromPath('fonts/orange-kid.woff2', 'Orange Kid'); const ALL = JSON.parse(readFileSync('visits/ready-reels.json'));
const [, , tree, out, from0, to0] = process.argv, from = (p) => import(resolve(tree, p)), { createKit, W, H } = await from('src/kit.js'), { reelFromData } = await from('src/format.js'), { pacedForPeter, sceneSeconds } = await from('service/frames.mjs');
const lum = (r, g, b) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); }, ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const rows = [];
/** Lets go of every look at the canvas so far: node does not count them, and frees them only in a pause. Stops the whole hunt over 1.5 GB. */
const letGo = async () => { globalThis.gc(); await new Promise((r) => setImmediate(r)); const mb = process.memoryUsage().rss / 1e6; most = Math.max(most, mb); if (mb > 1500) { console.log('over 1.5 GB, so I stop'); process.exit(1); } }; let most = 0;
for (let n = Number(from0); n < Number(to0); n++) {
  const d = ALL[n], raw = pacedForPeter(d.reel), reel = reelFromData(raw), c = createCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true }), px = createKit(g), look = () => g.getImageData(0, 0, W, H).data;
  let seen = null, ids = null, text = null; const toned = px.toned, write = px.text;
  px.toned = (to, k, draw) => { if (!seen) return toned(to, k, draw); const was = look(); toned(to, k, draw); const now = look(); let edge = 0, clear = 0, x0 = W, y0 = H, x1 = 0, y1 = 0, area = 0; const hit = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) if (was[i * 4] !== now[i * 4] || was[i * 4 + 1] !== now[i * 4 + 1] || was[i * 4 + 2] !== now[i * 4 + 2]) { hit[i] = 1; area++; const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let i = W; i < W * (H - 1); i++) if (hit[i]) for (const j of [i - 1, i + 1, i - W, i + W]) if (!hit[j]) { edge++; if (Math.hypot(now[i * 4] - now[j * 4], now[i * 4 + 1] - now[j * 4 + 1], now[i * 4 + 2] - now[j * 4 + 2]) > 60) clear++; }
    if (area > 40) seen.push({ back: k, box: [x0, y0, x1, y1], clear: edge ? clear / edge : 1 }); };
  px.text = (str, x, y, size = 12, col = '#fdf6e3', align = 'left', shadow = null) => { if (text && String(str).trim()) { const w = px.textW(str, size), l = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x), t = Math.round(y), was = look(); write(str, x, y, size, col, align, shadow); const v = /^#[0-9a-f]{6}$/i.test(col) ? [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) : [0, 0, 0], L = lum(...v); let poor = 0, all = 0; for (let yy = Math.max(0, t); yy < Math.min(H, t + size); yy++) for (let xx = Math.max(0, l); xx < Math.min(W, l + w); xx++) { const i = (yy * W + xx) * 4; all++; if (ratio(L, lum(was[i], was[i + 1], was[i + 2])) < 3) poor++; } text.push({ str: String(str), poor: all ? poor / all : 0, off: l < 0 || l + w > W || t + size > H + 2 }); } else write(str, x, y, size, col, align, shadow); };
  let end = null;
  for (const [i, s] of reel.scenes.entries()) {
    const p = raw.scenes[i].picture, secs = sceneSeconds(raw.scenes[i]), say = String(raw.scenes[i].say ?? '').toLowerCase(), worst = {}, words = {}, named = [];
    for (let t = 0; t < secs; t += 0.5) { seen = p.type === 'stage' ? [] : null; text = []; s.draw(t, px, s); const now = look();
      if (t === 0) { const was = raw.scenes[i - 1]?.picture; if (end && p.type === 'stage' && was?.type === 'stage' && was.place === p.place) { let big = 0; for (let k = 0; k < W * H * 4; k += 4) if (Math.hypot(now[k] - end[k], now[k + 1] - end[k + 1], now[k + 2] - end[k + 2]) > 60) big++; rows.push({ kind: 'jump', n, i, t, much: big / (W * H), place: p.place }); } }
      if (t >= 2) { for (const th of seen ?? []) { const key = th.box.map((v) => Math.round(v / 24)).join(); if (!worst[key] || th.clear < worst[key].clear) worst[key] = { ...th, t }; } for (const w of text) if (!words[w.str] || w.poor > words[w.str].poor) words[w.str] = { ...w, t }; }
      end = now; }
    await letGo();
    for (const th of Object.values(worst)) rows.push({ kind: 'thing', n, i, place: p.place, ...th }); for (const w of Object.values(words)) if (w.poor > 0.3 || w.off) rows.push({ kind: 'words', n, i, place: p.place, ...w });
    // what the voice names: a thing's own words, said at about where they stand in the line
    if (p.type === 'stage') for (const th of p.things) for (const word of new Set([...String(th.label ?? '').toLowerCase().split(/[^a-z]+/), ...String(th.is ?? '').split('-')].filter((w) => w.length > 3))) for (const m of say.matchAll(new RegExp(`\\b${word}s?\\b`, 'g'))) { const at = (m.index / Math.max(1, say.length)) * (secs - 0.8) + 0.5; seen = []; text = null; const boxes = []; s.draw(at, px, s); boxes.push(...seen); const dim = boxes.filter((b) => b.back > 0.3).length; const mv = p.moves.filter((o) => (o.at ?? 0) <= at).sort((a, b) => (a.at ?? 0) - (b.at ?? 0)).at(-1); if (dim && mv && ![mv.who, mv.on, mv.from, mv.to, mv.what].includes(th.id)) rows.push({ kind: 'named', n, i, place: p.place, id: th.id, word, t: at, since: at - (mv.at ?? 0), move: mv.do, of: mv.who ?? mv.on ?? mv.from }); }
  }
  seen = text = null; await letGo(); if (n % 20 === 0) console.log(`rows reel ${n}, most memory ${Math.round(most)} MB`);
}
writeFileSync(out, JSON.stringify(rows)); console.log(rows.length, 'rows');
