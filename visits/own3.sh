# The end of a reel as it is on main (8791) and on this branch (8792), before and now
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=1 PIXELREEL_FLOW_PACE=0.02 STRICT=0
git fetch -q origin main
mkdir -p ../today && cp -r . ../today/ && (cd ../today && git checkout -q origin/main -- site service src scripts)
(cd ../today && node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/a.log 2>&1 &)
(node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/b.log 2>&1 &)
for p in 8791 8792; do for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
FEW=1 node visits/own.mjs "$VISIT_OUT"
