#!/usr/bin/env bash
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd); cd "$root"; [ -e node_modules/playwright ] || npm ci > /tmp/ci.log 2>&1 || tail -5 /tmp/ci.log
mkdir -p /tmp/one; TMPDIR=/tmp/one PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_PACE=0.3 node scripts/flow-stand.mjs 9500 > /tmp/one.log 2>&1 & a=$!
for _ in $(seq 1 200); do curl -sf -o /dev/null http://localhost:9500/ && break; sleep 0.5; done
cp "$here/joined.mjs" scripts/joined.mjs; timeout 420 node scripts/joined.mjs http://localhost:9500 "$VISIT_OUT" || echo "it stopped, $?"; tail -20 /tmp/one.log > "$VISIT_OUT/one.log"; kill $a; exit 0
