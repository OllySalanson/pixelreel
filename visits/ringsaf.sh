# Who to ring, typed in the box of either page that has one: what stands beside it
npm ci > /dev/null 2>&1
export KINDS=webkit PIXELREEL_FLOW_READY=3 STRICT=0
(PIXELREEL_FLOW_PACE=0.05 node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/s.log 2>&1 &)
for i in $(seq 1 150); do curl -fsS -o /dev/null http://localhost:8792/ 2>/dev/null && break; sleep 1; done
node visits/ring.mjs "$VISIT_OUT"
