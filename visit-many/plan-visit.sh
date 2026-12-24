#!/usr/bin/env bash
# the biggest plan's home page, each size on a site of its own, as one connection may ask for only so many in an hour
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd); cd "$root"; npm ci > /dev/null 2>&1; cp "$here/page-pictures.mjs" scripts/
for one in laptop:9500 phone:9700; do size=${one%:*} port=${one#*:}; ( mkdir -p /tmp/$size; TMPDIR=/tmp/$size PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_PACE=0.3 PIXELREEL_FLOW_READY=8 node scripts/flow-stand.mjs $port > /tmp/$size.log 2>&1 & s=$!
  for _ in $(seq 1 200); do curl -sf -o /dev/null http://localhost:$port/ && break; sleep 0.5; done; ONLY=plan-$size timeout 150 node scripts/page-pictures.mjs http://localhost:$port http://localhost:$port "$VISIT_OUT" > "$VISIT_OUT/plan-$size.txt" 2>&1; tail -n 15 /tmp/$size.log > "$VISIT_OUT/$size.log"; kill $s ) & done; wait; cat "$VISIT_OUT"/plan-*.txt; exit 0
