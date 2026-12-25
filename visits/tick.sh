# The robot check always wanting a tick (Cloudflare's own test key): 8793 as it is on main, 8803 as it is on this branch
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0 PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_DOOR_KEY=asks
git fetch -q origin main
mkdir -p ../today && cp -r . ../today/ && (cd ../today && git checkout -q origin/main -- site service src scripts)
(cd ../today && node scripts/flow-stand.mjs 8793 > $RUNNER_TEMP/c.log 2>&1 &)
(node scripts/flow-stand.mjs 8803 > $RUNNER_TEMP/d.log 2>&1 &)
for p in 8793 8803; do for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
node visits/tick.mjs "$VISIT_OUT"
