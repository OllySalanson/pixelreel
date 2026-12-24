npm ci --silent & git fetch -q --depth 1 origin ${LESS_ON:-fm/receipts-after-it-ends} && git worktree add -q ../now FETCH_HEAD; wait; ln -s "$PWD/node_modules" ../now/node_modules
export PIXELREEL_PLANS='small: Small, 10, £1, $2; big: Big, 20, £2, $3, own' PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=8 PIXELREEL_FLOW_PACE=0.1
(cd ../now && exec node scripts/flow-stand.mjs 8900) > "$RUNNER_TEMP/now.log" 2>&1 &
timeout 150 bash -c "until curl -fsS -o /dev/null http://localhost:8900/plans 2> /dev/null; do sleep 1; done" || { tail -20 "$RUNNER_TEMP"/*.log; exit 1; }
timeout 100 node visits/less.mjs "$VISIT_OUT" 8900 was || echo "stopped, $?"
kill $(jobs -p) 2> /dev/null || true
