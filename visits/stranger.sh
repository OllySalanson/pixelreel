# a stranger in my part of the site
npm ci > /dev/null 2>&1
(node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/s.log 2>&1 &)
for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:8792/ 2>/dev/null && break; sleep 1; done
node visits/stranger.mjs "$VISIT_OUT"
