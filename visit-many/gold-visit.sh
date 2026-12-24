#!/usr/bin/env bash
# every ready answer's name over its own first picture, before and now: how light what is behind it is, and the worst drawn
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd); cd "$root"; [ -e node_modules/@napi-rs/canvas ] || npm ci > /tmp/ci.log 2>&1 || tail -5 /tmp/ci.log
rm -rf /tmp/before; mkdir /tmp/before; for d in src service site reels answers scripts package.json skill; do cp -r "$d" /tmp/before/; done; ln -s "$root/node_modules" /tmp/before/node_modules; cp "$here/pictures-before.js" /tmp/before/src/pictures.js
timeout 200 node "$here/gold.mjs" /tmp/before /tmp/was.png > "$VISIT_OUT/gold-was.txt" 2>&1 & timeout 200 node "$here/gold.mjs" "$root" /tmp/now.png > "$VISIT_OUT/gold-now.txt" 2>&1; wait
node -e "
import('$root/node_modules/@napi-rs/canvas/index.js').then(async ({ createCanvas, loadImage }) => { const fs = require('fs'), [was, now] = [await loadImage('/tmp/was.png'), await loadImage('/tmp/now.png')];
for (const [name, picks] of [['note', [0, 1, 5]], ['all', [...Array(12).keys()]]]) { const A = 3, rows = Math.ceil(picks.length / A), k = name === 'note' ? 0.75 : 0.6, w = 640 * k, h = 360 * k, top = 30, one = rows * (h + 8), c = createCanvas(A * (w + 10) + 10, 2 * (one + top) + 6), g = c.getContext('2d'); g.fillStyle = '#fff6e0'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#1b1b1b'; g.font = 'bold 19px sans-serif';
[['Before', was], ['Now', now]].forEach(([say, img], y) => { g.fillText(say, 12, y * (one + top) + 22); picks.forEach((p, i) => g.drawImage(img, 6 + (p % 3) * 646, 6 + Math.floor(p / 3) * 366, 640, 360, 10 + (i % A) * (w + 10), y * (one + top) + top + Math.floor(i / A) * (h + 8), w, h)); }); fs.writeFileSync(process.env.VISIT_OUT + '/' + name + '.jpg', c.toBuffer('image/jpeg', 86)); } });"
ls -la "$VISIT_OUT"; exit 0
