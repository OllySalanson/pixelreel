# The wait at every size: 8791 as it is on main, 8792 as it is on this branch
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0
git fetch -q origin main
mkdir -p ../today && cp -r . ../today/ && (cd ../today && git checkout -q origin/main -- site service src && git checkout -q HEAD -- scripts)
(cd ../today && node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/t.log 2>&1 &)
(node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/s.log 2>&1 &)
for p in 8791 8792; do for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
tail -3 $RUNNER_TEMP/t.log
node visits/wait.mjs "$VISIT_OUT"
grep -v "ready\|writing\|checks" $RUNNER_TEMP/s.log | tail -5
