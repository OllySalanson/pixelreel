npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=6 PIXELREEL_FLOW_PACE=0.1
git fetch -q origin main
mkdir -p ../today && cp -r . ../today/ && (cd ../today && git checkout -q origin/main -- site service src scripts index.html)
(cd ../today && node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/t.log 2>&1 &)
(node scripts/flow-stand.mjs 8801 > $RUNNER_TEMP/s.log 2>&1 &)
(cd ../today && PORT=8792 python3 -m http.server 8792 > /dev/null 2>&1 &)
(python3 -m http.server 8802 > /dev/null 2>&1 &)
for p in 8791 8801 8792 8802; do for i in $(seq 1 90); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
node visits/scroll.mjs "$VISIT_OUT"
