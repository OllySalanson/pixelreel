# The black pen, second by second, before and now
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0 PIXELREEL_FLOW_PACE=0.05 STRICT=0
git fetch -q origin fm/pixelreel-pages-making-pen2
mkdir -p ../today && cp -r . ../today/ && (cd ../today && git checkout -q FETCH_HEAD -- site service src)
(cd ../today && node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/t.log 2>&1 &)
(node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/s.log 2>&1 &)
for p in 8791 8792; do for i in $(seq 1 90); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
curl -s http://localhost:8791/ | grep -c beside.js; curl -s http://localhost:8792/ | grep -c beside.js
node visits/pen10.mjs "$VISIT_OUT"
