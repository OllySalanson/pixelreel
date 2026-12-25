npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=6 PIXELREEL_FLOW_DOOR=1 PIXELREEL_REELS_WITHOUT_ACCOUNT=60/day PIXELREEL_REELS_PER_CONNECTION=500 PIXELREEL_TRIES_PER_HOUR=500
git fetch -q origin fm/pixelreel-pages-making
mkdir -p ../today && cp -r . ../today/ && (cd ../today && git checkout -q dd549427b -- site service src scripts)
(cd ../today && node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/t.log 2>&1 &)
(node scripts/flow-stand.mjs 8801 > $RUNNER_TEMP/s.log 2>&1 &)
for p in 8791 8801; do for i in $(seq 1 90); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
node visits/recheck.mjs "$VISIT_OUT"
