# Three ways to ask for the number, side by side, each on a site of its own (never merged: a visit).
npm ci --silent
export PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=1 PIXELREEL_FLOW_PACE=0.1
i=0; for v in '' words gap; do PIXELREEL_TRY_NUMBER=$v node scripts/flow-stand.mjs $((8790 + i)) > "$RUNNER_TEMP/$i.log" 2>&1 & i=$((i + 10)); done
timeout 150 bash -c 'for p in 8790 8800 8810; do until curl -fsS -o /dev/null http://localhost:$p/plans 2> /dev/null; do sleep 1; done; done' || { tail -20 "$RUNNER_TEMP"/*.log; exit 1; }
timeout 600 node visits/number.mjs "$VISIT_OUT" || echo "the visit stopped, $?"
kill $(jobs -p) 2> /dev/null || true
