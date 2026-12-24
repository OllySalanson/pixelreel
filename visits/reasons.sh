# When Make it cannot be done, and a file changed after it was chosen: 8793 as it is on main, 8803 as it is on this branch
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=1
git fetch -q origin main
mkdir -p ../today && cp -r . ../today/ && (cd ../today && git checkout -q origin/main -- site service src scripts)
(cd ../today && node scripts/flow-stand.mjs 8793 > $RUNNER_TEMP/c.log 2>&1 &)
(node scripts/flow-stand.mjs 8803 > $RUNNER_TEMP/d.log 2>&1 &)
for p in 8793 8803; do for i in $(seq 1 150); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
node visits/safari.mjs
node visits/reasons.mjs "$VISIT_OUT"
node visits/changed.mjs "$VISIT_OUT"
