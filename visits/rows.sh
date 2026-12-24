npm ci --silent & git fetch -q --depth 1 origin main && git worktree add -q ../today FETCH_HEAD && git fetch -q --depth 1 origin ${ROWS_ON:-fm/films-in-the-rows} && git worktree add -q ../rows FETCH_HEAD; wait
export PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=1 PIXELREEL_FLOW_PACE=0.1 PIXELREEL_PLANS='small: Small, 20, £2, $3; big: Big, 80, £6, $8, own'; port=8790
for v in today rows; do ln -s "$PWD/node_modules" ../$v/node_modules; (cd ../$v && exec node scripts/flow-stand.mjs $port) > "$RUNNER_TEMP/$v.log" 2>&1 & port=$((port + 10)); done
timeout 100 bash -c 'for p in 8790 8800; do until curl -fsS -o /dev/null http://localhost:$p/plans 2> /dev/null; do sleep 1; done; done' || { tail -20 "$RUNNER_TEMP"/{today,rows}.log; exit 1; }
timeout 200 node visits/rows.mjs "$VISIT_OUT" 8790 | sort || echo "the visit stopped, $?"
kill $(jobs -p) 2> /dev/null || true
