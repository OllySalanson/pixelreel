WAS=fm/prices-whos-asking NOW=fm/diary-step
npm ci --silent & (git fetch -q --depth 1 origin "$WAS" && git worktree add -q ../was FETCH_HEAD; [ -z "$NOW" ] || { git fetch -q --depth 1 origin "$NOW" && git worktree add -q ../now FETCH_HEAD; }); wait
export PIXELREEL_PLANS='small: Small, 10, £1, $2; big: Big, 20, £2, $3, own' PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=8 PIXELREEL_FLOW_PACE=0.1
for T in was now; do [ -d ../$T ] || continue; ln -s "$PWD/node_modules" ../$T/node_modules; P=$([ $T = was ] && echo 8890 || echo 8900); (cd ../$T && git log -1 --format="$T is %h %s" && exec node scripts/flow-stand.mjs $P) > "$RUNNER_TEMP/$T.log" 2>&1 & done
for T in was now; do [ -d ../$T ] || continue; P=$([ $T = was ] && echo 8890 || echo 8900); timeout 150 bash -c "until curl -fsS -o /dev/null http://localhost:$P/ 2> /dev/null; do sleep 1; done" || { tail -20 "$RUNNER_TEMP"/*.log; exit 1; }; done
for T in was now; do [ -d ../$T ] || continue; P=$([ $T = was ] && echo 8890 || echo 8900); timeout 400 node visits/diary.mjs "$VISIT_OUT" $P $([ $T = was ] && echo today || echo leaf) & W="$W $!"; done; wait $W || true
grep -h " is [0-9a-f]\{7,\} " "$RUNNER_TEMP"/*.log; grep -hi "TypeError\|unhandled" "$RUNNER_TEMP"/*.log | head -5; kill $(jobs -p) 2> /dev/null || true
