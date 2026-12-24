# The end of a reel three ways, on one quick stand
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=${READY:-1} STRICT=0
(PIXELREEL_FLOW_PACE=0.02 node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/s.log 2>&1 &)
for i in $(seq 1 150); do curl -fsS -o /dev/null http://localhost:8792/ 2>/dev/null && break; sleep 1; done
node visits/joined.mjs "$VISIT_OUT"
