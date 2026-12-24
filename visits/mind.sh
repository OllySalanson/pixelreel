npm ci --silent & (git fetch -q --depth 1 origin fm/stop-signed-out && git worktree add -q ../was FETCH_HEAD && git fetch -q --depth 1 origin fm/started-again-email && git worktree add -q ../now FETCH_HEAD); wait; ln -s "$PWD/node_modules" ../was/node_modules; ln -s "$PWD/node_modules" ../now/node_modules
export PIXELREEL_PLANS='small: Small, 10, £1, $2; big: Big, 20, £2, $3, own' PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=8 PIXELREEL_FLOW_PACE=0.1
(export CLOCK_AT="$RUNNER_TEMP/was.days"; cd ../was && git log -1 --format="was is %h %s" && exec node --import="$OLDPWD/visits/clock.mjs" scripts/flow-stand.mjs 8890) > "$RUNNER_TEMP/was.log" 2>&1 &
(export CLOCK_AT="$RUNNER_TEMP/now.days"; cd ../now && git log -1 --format="now is %h %s" && exec node --import="$OLDPWD/visits/clock.mjs" scripts/flow-stand.mjs 8900) > "$RUNNER_TEMP/now.log" 2>&1 &
for P in 8890 8900; do timeout 150 bash -c "until curl -fsS -o /dev/null http://localhost:$P/plans 2> /dev/null; do sleep 1; done" || { tail -20 "$RUNNER_TEMP"/*.log; exit 1; }; done
timeout 300 node visits/mind.mjs "$VISIT_OUT" 8890 was "$RUNNER_TEMP/was.log" "$RUNNER_TEMP/was.days" & W=$!; timeout 300 node visits/mind.mjs "$VISIT_OUT" 8900 now "$RUNNER_TEMP/now.log" "$RUNNER_TEMP/now.days" & N=$!; wait $W $N
grep -h " is [0-9a-f]\{7,\} " "$RUNNER_TEMP"/*.log; kill $(jobs -p) 2> /dev/null || true
