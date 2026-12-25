#!/usr/bin/env bash
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd); cd "$root"; [ -e node_modules/playwright ] || npm ci > /tmp/ci.log 2>&1 || tail -5 /tmp/ci.log
npm install --no-save --ignore-scripts axe-core@4 > /tmp/axe.log 2>&1 || tail -5 /tmp/axe.log; mkdir -p /tmp/one; TMPDIR=/tmp/one PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_PACE=0.3 PIXELREEL_FLOW_READY=2 node scripts/flow-stand.mjs 9500 > /tmp/one.log 2>&1 & a=$!
for _ in $(seq 1 200); do curl -sf -o /dev/null http://localhost:9500/ && break; sleep 0.5; done
cp "$here/axe.mjs" scripts/axe.mjs; ONLY="playing voices making easier" timeout 520 node scripts/axe.mjs http://localhost:9500 "$VISIT_OUT" 2>&1 | tail -150 | tee "$VISIT_OUT/looks.txt"; tail -20 /tmp/one.log > "$VISIT_OUT/one.log"; kill $a; exit 0
