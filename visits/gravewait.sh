# The wait of a grave film as main has it (8791) and as pull request 1447 has it (8792)
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0 PIXELREEL_FLOW_PACE=1 STRICT=0
git fetch -q origin main
mkdir -p ../today && cp -r . ../today/ && (cd ../today && git checkout -q origin/main -- site service src scripts && node visits/grave-reels.mjs)
node visits/grave-reels.mjs
(cd ../today && node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/a.log 2>&1 &)
(node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/b.log 2>&1 &)
for p in 8791 8792; do for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
node visits/gravewait.mjs "$VISIT_OUT"
grep -i "holocaust\|henry" $RUNNER_TEMP/b.log | head -5
