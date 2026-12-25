# The whole of it, on the newest site
npm ci > /dev/null 2>&1
(node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/s.log 2>&1 &)
for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:8792/ 2>/dev/null && break; sleep 1; done
node visits/whole2.mjs "$VISIT_OUT"
