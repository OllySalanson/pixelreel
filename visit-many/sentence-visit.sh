#!/usr/bin/env bash
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd); cd "$root"; [ -e node_modules/playwright ] || npm ci > /tmp/ci.log 2>&1 || tail -5 /tmp/ci.log
{ for s in tables joins long-owed whole-or-dots already-paid-1 already-paid-2; do echo "== $s"; timeout 200 node "$here/$s.mjs" "$root" 2>&1 | tail -14 | cut -c1-400; done; echo "== traps"; timeout 600 node "$here/traps.mjs" "$here/live" "$root" 2>&1 | cut -c1-420; } > "$VISIT_OUT/sentences.txt" &
w=$!
mkdir -p /tmp/one; TMPDIR=/tmp/one PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_PACE=0.3 PIXELREEL_FLOW_READY=2 node scripts/flow-stand.mjs 9500 > /tmp/one.log 2>&1 & a=$!
for _ in $(seq 1 200); do curl -sf -o /dev/null http://localhost:9500/ && break; sleep 0.5; done
cp "$here/longslip.mjs" scripts/longslip.mjs; timeout 700 node scripts/longslip.mjs http://localhost:9500 "$VISIT_OUT" 2>&1 | tail -150 | tee "$VISIT_OUT/looks.txt"; kill $a; wait $w; exit 0
