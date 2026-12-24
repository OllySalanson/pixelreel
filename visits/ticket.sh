npm ci --silent & git fetch -q --depth 1 origin ${CLOSE_ON:-fm/plan-on-top} && git worktree add -q ../new FETCH_HEAD; wait; ln -s "$PWD/node_modules" ../new/node_modules
export PIXELREEL_PLANS='small: Small, 20, £2, $3; big: Big, 80, £6, $8, own' PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=6 PIXELREEL_FLOW_PACE=0.1
(cd ../new && exec node scripts/flow-stand.mjs 8890) > "$RUNNER_TEMP/new.log" 2>&1 &
timeout 150 bash -c 'until curl -fsS -o /dev/null http://localhost:8890/plans 2> /dev/null; do sleep 1; done' || { tail -20 "$RUNNER_TEMP"/new.log; exit 1; }
(cd ../new && git log -1 --format="visiting %h"); timeout 200 node visits/ticket.mjs "$VISIT_OUT" 8890 || echo "the visit stopped, $?"
grep -i "till\|error" "$RUNNER_TEMP/new.log" | tail -12 | cut -c1-200
kill $(jobs -p) 2> /dev/null || true
