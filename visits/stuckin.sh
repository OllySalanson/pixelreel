npm ci --silent & git fetch -q --depth 1 origin ${STUCK_ON:-fm/make-key-stays} && git worktree add -q ../new FETCH_HEAD; wait; ln -s "$PWD/node_modules" ../new/node_modules
export PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=3 PIXELREEL_FLOW_PACE=0.1
(cd ../new && exec node scripts/flow-stand.mjs 8890) > "$RUNNER_TEMP/new.log" 2>&1 &
timeout 150 bash -c 'until curl -fsS -o /dev/null http://localhost:8890/plans 2> /dev/null; do sleep 1; done' || { tail -20 "$RUNNER_TEMP"/new.log; exit 1; }
for e in webkit chromium; do for w in free pays; do WHO=$w timeout 230 node visits/stuck.mjs "$VISIT_OUT" 8890 $e > "$RUNNER_TEMP/$e-$w.txt" 2>&1 & done; done; wait %2 %3 %4 %5 2> /dev/null || true; cat "$RUNNER_TEMP"/{webkit,chromium}-{free,pays}.txt
kill $(jobs -p) 2> /dev/null || true
