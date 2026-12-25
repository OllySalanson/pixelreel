# The end of an ordinary typed question on main (8791) and on this branch (8792)
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=1 PIXELREEL_FLOW_PACE=0.25 STRICT=0
git fetch -q origin main
(node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/b.log 2>&1 &)
for p in 8792; do for i in $(seq 1 180); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
node visits/bow3.mjs "$VISIT_OUT"
grep -i "error\|fault" $RUNNER_TEMP/b.log | head -5 || true
