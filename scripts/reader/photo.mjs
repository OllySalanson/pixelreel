// Draws a letter from its layout (specs), and makes a phone photo of it: { photo: ImageData-like, truth: [{ kind, line, quad }] }, all in the photo's own pixels
import { createRequire } from 'node:module';
const { createCanvas, GlobalFonts } = createRequire(process.cwd() + '/package.json')('@napi-rs/canvas');
export { createCanvas };
const has = (name) => GlobalFonts.families.some(({ family }) => family === name);
export const FONTS = { sans: ['Liberation Sans', 'DejaVu Sans', 'Lexend', 'Noto Sans'].filter(has), serif: ['Liberation Serif', 'DejaVu Serif', 'Noto Serif'].filter(has) };
export const K = 2;   // the page is drawn at twice its size
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function drawPage(spec, font) {
  const page = createCanvas(794 * K, 1123 * K), g = page.getContext('2d'), truth = [];
  g.fillStyle = '#fdfdfb'; g.fillRect(0, 0, page.width, page.height); g.scale(K, K); g.textBaseline = 'top';
  for (const item of spec.items) {
    if (item.is === 'box') {
      if (item.fill) { g.fillStyle = item.fill; g.fillRect(item.x, item.y, item.w, item.h); }
      if (item.edge) { g.strokeStyle = item.edge; g.lineWidth = 1; g.strokeRect(item.x, item.y, item.w, item.h); }
      continue;
    }
    g.font = `${item.bold ? 'bold ' : ''}${item.size}px "${font}"`; g.textAlign = item.right ? 'right' : 'left';
    // white words on a dark panel, black on anything else
    const under = spec.items.filter((one) => one.is === 'box' && one.fill && item.x >= one.x && item.x <= one.x + one.w && item.y >= one.y && item.y <= one.y + one.h).at(-1);
    const light = under && /^#[0-9a-f]{6}$/i.test(under.fill) && ['1', '3', '5'].reduce((sum, i) => sum + parseInt(under.fill.slice(Number(i), Number(i) + 2), 16), 0) < 330;
    g.fillStyle = light ? '#ffffff' : '#1a1a1a';
    item.lines.forEach((line, i) => {
      const y = item.y + i * item.size * (item.gap ?? 1.3), w = g.measureText(line).width, x = item.right ? item.x - w : item.x;
      g.fillText(line, item.x, y);
      if (item.kind === 'theirs' && line.trim()) truth.push({ kind: 'theirs', line, x, y, w, h: item.size });
      if (item.kind === 'dear') { const first = g.measureText(`${line.split(' ')[0]} `).width; if (w > first) truth.push({ kind: 'dear', line, x: x + first, y, w: w - first, h: item.size }); }
      if (item.kind === 'body') truth.push({ kind: 'body', line, x, y, w, h: item.size });
    });
  }
  return { page, truth };
}
/** Photographs it: on a table, a little turned, from an angle, in uneven light, a little soft and grainy. */
export function photograph({ page, truth }, seed, { width = 1500, height = 2000, scan = false } = {}) {
  const r = rng(seed), src = page.getContext('2d').getImageData(0, 0, page.width, page.height).data, W = page.width, H = page.height;
  if (scan) { width = 1414; height = 2000; }
  const turn = scan ? (r() - 0.5) * 0.02 : (r() - 0.5) * 0.12, size = scan ? 1 : 0.8 + r() * 0.17, lean = scan ? 0 : (r() - 0.5) * 0.12, tip = scan ? 0 : (r() - 0.5) * 0.12;
  const cx = width / 2 + (scan ? 0 : (r() - 0.5) * 50), cy = height / 2 + (scan ? 0 : (r() - 0.5) * 50), k = (size * Math.min(width / 794, height / 1123));
  // page point (in its own units, from its middle) to the photo
  const to = (x, y) => { const u = (x - 397) * k, v = (y - 561.5) * k, d = 1 + (lean * u) / width + (tip * v) / height, a = u / d, b = v / d; return [cx + a * Math.cos(turn) - b * Math.sin(turn), cy + a * Math.sin(turn) + b * Math.cos(turn)]; };
  const back = (px, py) => { const p = px - cx, q = py - cy, a = p * Math.cos(turn) + q * Math.sin(turn), b = -p * Math.sin(turn) + q * Math.cos(turn), d = 1 / (1 - (lean * a) / width - (tip * b) / height); return [(a * d) / k + 397, (b * d) / k + 561.5]; };
  const data = new Uint8ClampedArray(width * height * 4), sx = r() * 6, dim = 0.62 + r() * 0.38, side = (r() - 0.5) * 0.5, over = (r() - 0.5) * 0.4, soft = scan ? 0.4 : 0.5 + r() * 1.1, grainy = 6 + r() * 22;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const sum = [0, 0, 0];
    let n = 0;
    for (const [ox, oy] of [[-soft, -soft], [soft, -soft], [0, 0], [-soft, soft], [soft, soft]]) {
      const [u, v] = back(x + ox * 0.95, y + oy * 0.95); n++;
      if (u >= 0 && v >= 0 && u < 794 && v < 1123) { const i = (Math.min(H - 1, Math.floor(v * K)) * W + Math.min(W - 1, Math.floor(u * K))) * 4; sum[0] += src[i]; sum[1] += src[i + 1]; sum[2] += src[i + 2]; }
      else { const grain = 12 * Math.sin((y + 9 * Math.sin(x / 120 + sx)) / 6); sum[0] += scan ? 250 : 122 + grain; sum[1] += scan ? 250 : 88 + grain; sum[2] += scan ? 250 : 58 + grain; }
    }
    const light = scan ? 1 : dim * (1 + side * (x / width - 0.5) + over * (y / height - 0.5)), noise = scan ? 0 : (r() - 0.5) * grainy, i = (y * width + x) * 4;
    data[i] = (sum[0] / n) * light * 1.02 + noise; data[i + 1] = (sum[1] / n) * light + noise; data[i + 2] = (sum[2] / n) * light * 0.93 + noise; data[i + 3] = 255;
  }
  return { photo: { data, width, height }, truth: truth.map((one) => ({ ...one, quad: [to(one.x, one.y + one.h * 0.05), to(one.x + one.w, one.y + one.h * 0.05), to(one.x + one.w, one.y + one.h * 0.95), to(one.x, one.y + one.h * 0.95)] })) };
}
