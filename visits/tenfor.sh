npm ci --silent & git fetch -q --depth 1 origin main && git worktree add -q ../was FETCH_HEAD; git fetch -q --depth 1 origin fm/ten-for-a-pound-a-month && git worktree add -q ../new FETCH_HEAD; wait; ln -s "$PWD/node_modules" ../new/node_modules; ln -s "$PWD/node_modules" ../was/node_modules
export PIXELREEL_PLANS='small: Small, 10, £1, $2; big: Big, 20, £2, $3, own' PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=8 PIXELREEL_FLOW_PACE=0.1
(cd ../was && git log -1 --format="was is %h %s" && exec node scripts/flow-stand.mjs 8890) > "$RUNNER_TEMP/was.log" 2>&1 &
(cd ../new && git log -1 --format="new is %h %s" && exec node scripts/flow-stand.mjs 8900) > "$RUNNER_TEMP/new.log" 2>&1 &
for p in 8890 8900; do timeout 150 bash -c "until curl -fsS -o /dev/null http://localhost:$p/plans 2> /dev/null; do sleep 1; done" || { tail -20 "$RUNNER_TEMP"/*.log; exit 1; }; done
timeout 200 node visits/tenfor.mjs "$VISIT_OUT" 8890 8900 || echo "stopped, $?"
grep -h "is [0-9a-f]\{7\}" "$RUNNER_TEMP"/new.log "$RUNNER_TEMP"/was.log | head -3; kill $(jobs -p) 2> /dev/null || true
