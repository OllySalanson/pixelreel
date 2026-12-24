# A reel made from another, sent to somebody: 8793 as it is on main, 8803 as it is on this branch
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0
git fetch -q origin main
mkdir -p ../today && cp -r . ../today/ && (cd ../today && git checkout -q origin/main -- site service src scripts)
(cd ../today && node --import ./visits/told.mjs scripts/flow-stand.mjs 8793 > $RUNNER_TEMP/c.log 2>&1 &)
(node --import ./visits/told.mjs scripts/flow-stand.mjs 8803 > $RUNNER_TEMP/d.log 2>&1 &)
for p in 8793 8803; do for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
node visits/sent.mjs "$VISIT_OUT"
echo "--- main: what the writer was told"; grep CHAIN $RUNNER_TEMP/c.log
echo "--- now: what the writer was told"; grep CHAIN $RUNNER_TEMP/d.log
