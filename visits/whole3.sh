# A letter, whole, in three browsers, on main
npm ci > /dev/null 2>&1
(node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/s.log 2>&1 &)
for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:8792/ 2>/dev/null && break; sleep 1; done
node visits/whole3.mjs "$VISIT_OUT"
