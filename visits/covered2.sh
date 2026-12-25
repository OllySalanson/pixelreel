# The end of the site's own reels: the pop-up player, a reel's own page and the first one on the home page
npm ci > /dev/null 2>&1
export SHORT=1 PIXELREEL_FLOW_READY=1 STRICT=0
(PIXELREEL_FLOW_PACE=0.02 node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/s.log 2>&1 &)
for i in $(seq 1 150); do curl -fsS -o /dev/null http://localhost:8792/ 2>/dev/null && break; sleep 1; done
node visits/covered.mjs "$VISIT_OUT"
