# Leave now, beside who to ring: pressed on the front page and over a reel
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0 PIXELREEL_FLOW_PACE=0.25 STRICT=0
(node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/a.log 2>&1 &)
for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:8791/ 2>/dev/null && break; sleep 1; done
git fetch -q --depth=1 origin main && git worktree add -q ../wasmain FETCH_HEAD && ln -s "$PWD/node_modules" ../wasmain/node_modules && (cd ../wasmain && node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/b.log 2>&1 &)
for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:8792/ 2>/dev/null && break; sleep 1; done
node visits/leave.mjs "$VISIT_OUT"
