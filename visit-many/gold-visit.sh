#!/usr/bin/env bash
# every ready answer's name over its own first picture, before and now: how light what is behind it is, and the worst drawn
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd); cd "$root"; [ -e node_modules/@napi-rs/canvas ] || npm ci > /tmp/ci.log 2>&1 || tail -5 /tmp/ci.log
for v in was brown; do rm -rf /tmp/$v; mkdir /tmp/$v; tar --exclude=./node_modules --exclude=./.git --exclude=./docs --exclude=./visit-many -cf - . | tar -xf - -C /tmp/$v; ln -s "$root/node_modules" /tmp/$v/node_modules; done
cp "$here/pictures-before.js" /tmp/was/src/pictures.js; sed -i "s/px.ringed(name, W \/ 2, y, size, GOLD, 'center', INK)/px.ringed(name, W \/ 2, y, size, GOLD, 'center', '#5a3216')/" /tmp/brown/src/pictures.js; grep -c "5a3216" /tmp/brown/src/pictures.js
timeout 250 node "$here/gold.mjs" /tmp/was /tmp/was.png > "$VISIT_OUT/gold-was.txt" 2>&1 & timeout 250 node "$here/gold.mjs" /tmp/brown /tmp/brown.png > /tmp/brown.txt 2>&1 & timeout 250 node "$here/gold.mjs" "$root" /tmp/now.png > "$VISIT_OUT/gold-now.txt" 2>&1; wait
node -e "
import('$root/node_modules/@napi-rs/canvas/index.js').then(async ({ createCanvas, loadImage }) => { const fs = require('fs'), sets = { was: await loadImage('/tmp/was.png'), now: await loadImage('/tmp/now.png'), brown: await loadImage('/tmp/brown.png') };
const sheet = (name, picks, k, of, tall = 360) => { const A = 3, rows = Math.ceil(picks.length / A), w = 640 * k, h = tall * k, top = 30, one = rows * (h + 8), c = createCanvas(A * (w + 10) + 10, of.length * (one + top) + 6), g = c.getContext('2d'); g.fillStyle = '#fff6e0'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#1b1b1b'; g.font = 'bold 19px sans-serif';
of.forEach(([say, set], y) => { g.fillText(say, 12, y * (one + top) + 22); picks.forEach((p, i) => g.drawImage(sets[set], 6 + (p % 3) * 646, 6 + Math.floor(p / 3) * 366, 640, tall, 10 + (i % A) * (w + 10), y * (one + top) + top + Math.floor(i / A) * (h + 8), w, h)); }); fs.writeFileSync(process.env.VISIT_OUT + '/' + name + '.jpg', c.toBuffer('image/jpeg', 88)); };
sheet('note', [0, 1, 5], 0.75, [['Before', 'was'], ['Now', 'now']]); sheet('note-brown', [0, 1, 5], 0.75, [['Before', 'was'], ['Now', 'brown']]); sheet('close', [0, 1, 2, 5, 8, 11], 1, [['Before', 'was'], ['Black', 'now'], ['Brown', 'brown']], 120); });"
ls -la "$VISIT_OUT"; exit 0
