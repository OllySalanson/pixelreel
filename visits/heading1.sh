# a school's letter under a heading in capitals: main, then the branch
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0 PIXELREEL_FLOW_PACE=0.25 STRICT=0
git fetch -q --depth=1 origin main; git worktree add -q $RUNNER_TEMP/main FETCH_HEAD; ln -s $PWD/node_modules $RUNNER_TEMP/main/node_modules
(cd $RUNNER_TEMP/main && node scripts/flow-stand.mjs 8790 > $RUNNER_TEMP/a.log 2>&1 &)
(node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/b.log 2>&1 &)
for p in 8790 8791; do for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
timeout 400 node visits/heading1.mjs "$VISIT_OUT"
