npm ci --silent
export PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=6 PIXELREEL_FLOW_PACE=0.1
node scripts/flow-stand.mjs 8890 > "$RUNNER_TEMP/new.log" 2>&1 &
timeout 150 bash -c 'until curl -fsS -o /dev/null http://localhost:8890/plans 2> /dev/null; do sleep 1; done' || { tail -20 "$RUNNER_TEMP"/new.log; exit 1; }
git log -1 --format="visiting %h"; timeout 900 node visits/sofa.mjs "http://localhost:8890" "$VISIT_OUT" || echo "the visit stopped, $?"
kill $(jobs -p) 2> /dev/null || true
