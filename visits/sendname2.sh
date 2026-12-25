npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0
git fetch -q --depth 1 origin main && git worktree add -q $RUNNER_TEMP/main FETCH_HEAD && ln -s "$PWD/node_modules" $RUNNER_TEMP/main/node_modules
(PIXELREEL_FLOW_PACE=0.05 PIXELREEL_TRIES_PER_HOUR=1000 PIXELREEL_TRIES_PER_DAY=1000 node scripts/flow-stand.mjs 8793 > $RUNNER_TEMP/s.log 2>&1 &)
(cd $RUNNER_TEMP/main && PIXELREEL_FLOW_PACE=0.05 PIXELREEL_TRIES_PER_HOUR=1000 PIXELREEL_TRIES_PER_DAY=1000 node scripts/flow-stand.mjs 8794 > $RUNNER_TEMP/m.log 2>&1 &)
for p in 8793 8794; do for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
node visits/sendname2.mjs "$VISIT_OUT"
