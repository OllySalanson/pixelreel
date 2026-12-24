# A reel's page over somebody's own trouble, and over ordinary questions, on one stand
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=${READY:-3} STRICT=0
(PIXELREEL_FLOW_PACE=0.25 node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/s.log 2>&1 &)
for i in $(seq 1 150); do curl -fsS -o /dev/null http://localhost:8792/ 2>/dev/null && break; sleep 1; done
NAMES=uncle,dad node visits/hush.mjs "$VISIT_OUT"
