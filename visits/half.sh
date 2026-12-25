# Half a phone's screen, and a browser's own larger letters: 8791 and 8793 as it is on main, 8792 and 8803 as it is on this branch; 8793 and 8803 with the front door on
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0
git fetch -q origin main
mkdir -p ../today && cp -r . ../today/ && (cd ../today && git checkout -q origin/main -- site service src scripts)
(cd ../today && node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/a.log 2>&1 &)
(node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/b.log 2>&1 &)
(cd ../today && PIXELREEL_FLOW_DOOR=1 node scripts/flow-stand.mjs 8793 > $RUNNER_TEMP/c.log 2>&1 &)
(PIXELREEL_FLOW_DOOR=1 node scripts/flow-stand.mjs 8803 > $RUNNER_TEMP/d.log 2>&1 &)
for p in 8791 8792 8793 8803; do for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
tail -2 $RUNNER_TEMP/d.log
node visits/half.mjs "$VISIT_OUT"
