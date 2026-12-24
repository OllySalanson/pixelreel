. visits/states.env
npm ci --silent & git fetch -q --depth 1 origin "$BRANCH" && git worktree add -q ../now FETCH_HEAD; wait; ln -s "$PWD/node_modules" ../now/node_modules
export PIXELREEL_PLANS='small: Small, 30, £2, $4.49; big: Big, 120, £6, $8.99, own' PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=8 PIXELREEL_FLOW_PACE=0.1
(cd ../now && git log -1 --format="now is %h %s" && exec node scripts/flow-stand.mjs 8890) > "$RUNNER_TEMP/now.log" 2>&1 &
timeout 150 bash -c "until curl -fsS -o /dev/null http://localhost:8890/plans 2> /dev/null; do sleep 1; done" || { tail -20 "$RUNNER_TEMP"/now.log; exit 1; }
timeout 420 node visits/accountall.mjs "$VISIT_OUT" 8890 "$NAME" || echo "the walk stopped, $?"
grep -h " is [0-9a-f]\{7,\} " "$RUNNER_TEMP"/now.log; grep -i "TypeError\|unhandled" "$RUNNER_TEMP/now.log" | head -5; kill $(jobs -p) 2> /dev/null || true
