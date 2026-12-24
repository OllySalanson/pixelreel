npm ci --silent & git fetch -q --depth 1 origin fm/account-settles && git worktree add -q ../before FETCH_HEAD && git fetch -q --depth 1 origin mend/batch-eight && git worktree add -q ../after FETCH_HEAD; wait; git -C ../after log -1 --format='walking %h %s'
export PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=1 PIXELREEL_FLOW_PACE=0.1; port=8790
for v in before after; do ln -s "$PWD/node_modules" ../$v/node_modules; (cd ../$v && exec node scripts/flow-stand.mjs $port) > "$RUNNER_TEMP/$v.log" 2>&1 & port=$((port + 10)); done
timeout 100 bash -c 'for p in 8790 8800; do until curl -fsS -o /dev/null http://localhost:$p/plans 2> /dev/null; do sleep 1; done; done' || { tail -20 "$RUNNER_TEMP"/{before,after}.log; exit 1; }
timeout 170 node visits/joined.mjs "$VISIT_OUT" 8800 | sort || echo "the visit stopped, $?"
timeout 150 node visits/number.mjs "$VISIT_OUT" | sort || echo "the number's visit stopped, $?"
kill $(jobs -p) 2> /dev/null || true
