# Three ways to fill a phone on its side
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0 PIXELREEL_FLOW_PACE=0.25 STRICT=0
(node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/a.log 2>&1 &)
for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:8791/ 2>/dev/null && break; sleep 1; done
node visits/wide3.mjs "$VISIT_OUT"
