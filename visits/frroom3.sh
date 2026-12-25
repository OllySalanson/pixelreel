npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0
(PIXELREEL_FLOW_PACE=0.02 PIXELREEL_TRIES_PER_HOUR=1000 PIXELREEL_TRIES_PER_DAY=1000 node scripts/flow-stand.mjs 8793 > $RUNNER_TEMP/s.log 2>&1 &)
for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:8793/ 2>/dev/null && break; sleep 1; done
node visits/frroom3.mjs "$VISIT_OUT"
