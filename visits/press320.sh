# Watch the answer pressed on the smallest phone while who to ring is said: this branch, and main beside it
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0 PIXELREEL_FLOW_PACE=0.25 STRICT=0
(node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/a.log 2>&1 &)
git fetch -q --depth=1 origin main && git worktree add -q ../wasmain FETCH_HEAD && ln -s "$PWD/node_modules" ../wasmain/node_modules && (cd ../wasmain && node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/b.log 2>&1 &)
for p in 8791 8792; do for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
node visits/press320.mjs "$VISIT_OUT"
tail -n 20 $RUNNER_TEMP/a.log
