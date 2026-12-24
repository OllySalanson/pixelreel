#!/usr/bin/env bash
# what the page of a reel says of the language it was asked for in, where only its writer named it
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd); cd "$root"
npm ci > /tmp/ci.log 2>&1 || { tail -5 /tmp/ci.log; exit 1; }
sed "s#asks.test(askedIn(source)))?.\[0\];#asks.test(askedIn(source)))?.[0] ?? (/only reads Polish/i.test(askedIn(source)) ? 'in Polish' : /only speaks French/i.test(askedIn(source)) ? 'in French' : undefined);#" scripts/flow-stand.mjs > scripts/language-stand.mjs
if cmp -s scripts/flow-stand.mjs scripts/language-stand.mjs; then echo "the stand's line was not found" | tee "$VISIT_OUT/walk.txt"; exit 0; fi
PIXELREEL_FLOW_READY=0 PIXELREEL_FLOW_PACE=0.3 node scripts/language-stand.mjs 9500 > /tmp/9500.log 2>&1 & pid=$!
for _ in $(seq 1 200); do curl -sf -o /dev/null http://localhost:9500/ && break; sleep 0.5; done
cp "$here/language-walk.mjs" scripts/language-walk.mjs; timeout 400 node scripts/language-walk.mjs http://localhost:9500 "$VISIT_OUT" > "$VISIT_OUT/walk.txt" 2>&1 || echo "ended $?" >> "$VISIT_OUT/walk.txt"
tail -n 30 /tmp/9500.log > "$VISIT_OUT/9500.log"; kill $pid 2>/dev/null || true; exit 0
