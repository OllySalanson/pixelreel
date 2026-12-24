npm ci --silent & git fetch -q --depth 1 origin fm/early-press && git worktree add -q ../new FETCH_HEAD; wait; ln -s "$PWD/node_modules" ../new/node_modules
export PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=3 PIXELREEL_FLOW_PACE=0.1
node scripts/flow-stand.mjs 8790 > "$RUNNER_TEMP/old.log" 2>&1 &
(cd ../new && exec node scripts/flow-stand.mjs 8890) > "$RUNNER_TEMP/new.log" 2>&1 &
timeout 150 bash -c 'until curl -fsS -o /dev/null http://localhost:8790/plans 2> /dev/null && curl -fsS -o /dev/null http://localhost:8890/plans 2> /dev/null; do sleep 1; done' || { tail -20 "$RUNNER_TEMP"/old.log; exit 1; }
timeout 60 node visits/fit.mjs "$VISIT_OUT" 8890 | sort || echo "the visit stopped, $?"
timeout 200 node visits/early.mjs "$VISIT_OUT" main=8790 now=8890 | sort || echo "the visit stopped, $?"
kill $(jobs -p) 2> /dev/null || true
