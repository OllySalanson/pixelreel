#!/usr/bin/env bash
# the finder's own scripts where there are any in rooms/, and beside them the pictures
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd)
bash "$here/all.sh" 1 1 & all=$!
until [ -e /srv/pixelreel ] && [ -e "$root/node_modules/.package-lock.json" ]; do sleep 1; done; sleep 4; cd "$root"
mkdir -p /tmp/one /tmp/two
TMPDIR=/tmp/one PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_PACE=1 PIXELREEL_FLOW_READY=8 node scripts/flow-stand.mjs 9500 > /tmp/one.log 2>&1 & a=$!
TMPDIR=/tmp/two PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_DOOR_KEY=blocks PIXELREEL_FLOW_PACE=0.3 PIXELREEL_FLOW_READY=8 node scripts/flow-stand.mjs 9600 > /tmp/two.log 2>&1 & b=$!
sed "s|const reel = await read(name, 'reel.json');|const reel = await read(name, 'reel.json'); reel.scenes.at(-1).say = 'There is a gas leak in your street. You must leave your home now.';|" scripts/flow-stand.mjs > scripts/gas-stand.mjs; mkdir -p /tmp/three
TMPDIR=/tmp/three PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_PACE=0.3 PIXELREEL_FLOW_READY=8 node scripts/gas-stand.mjs 9700 > /tmp/three.log 2>&1 & c=$!
for p in 9500 9600 9700; do for _ in $(seq 1 200); do curl -sf -o /dev/null http://localhost:$p/ && break; sleep 0.5; done; done
cp "$here/page-pictures.mjs" "$root/scripts/page-pictures.mjs"; ONLY=${ONLY:-danger,promise,longcry,ending,prices,front-laptop,front-phone} timeout 330 node "$root/scripts/page-pictures.mjs" http://localhost:9500 http://localhost:9600 "$VISIT_OUT" | tee "$VISIT_OUT/pictures.txt"
tail -n 40 /tmp/one.log > "$VISIT_OUT/one.log"; tail -n 40 /tmp/two.log > "$VISIT_OUT/two.log"; tail -n 40 /tmp/three.log > "$VISIT_OUT/three.log"; kill $a $b $c 2>/dev/null; wait $all; cp "$here/sheet.mjs" "$root/scripts/sheet.mjs"; timeout 120 node "$root/scripts/sheet.mjs" "$VISIT_OUT"; exit 0
