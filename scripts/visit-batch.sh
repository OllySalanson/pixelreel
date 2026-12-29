# A visit (scripts/visit.mjs) of this branch's own site, with its accounts and its pretend till switched on.
npm ci --no-audit --no-fund > /dev/null
export NEW_LOG="$RUNNER_TEMP/new.log"
export PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=8 PIXELREEL_FLOW_PACE=0.2 PIXELREEL_REELS_WITHOUT_ACCOUNT=9/day
NODE_OPTIONS= node scripts/flow-stand.mjs 8790 > "$NEW_LOG" 2>&1 &
timeout 150 bash -c 'until curl -fsS -o /dev/null http://localhost:8790/; do sleep 1; done' || { tail -5 "$NEW_LOG"; exit 1; }
node scripts/visit-batch.mjs "$VISIT_OUT"
