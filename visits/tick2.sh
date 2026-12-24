npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0 PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_DOOR_KEY=asks
(node scripts/flow-stand.mjs 8803 > $RUNNER_TEMP/d.log 2>&1 &)
for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:8803/ 2>/dev/null && break; sleep 1; done
node visits/tick2.mjs "$VISIT_OUT"
