# A visit (scripts/visit.mjs) of this branch's own site with its accounts and its pretend till switched on, which --stand leaves off.
npm ci --no-audit --no-fund > /dev/null
export STAND_LOG="$RUNNER_TEMP/batch.log"
NODE_OPTIONS= PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=8 PIXELREEL_FLOW_PACE=0.2 PIXELREEL_REELS_WITHOUT_ACCOUNT=9/day node scripts/flow-stand.mjs 8790 > "$STAND_LOG" 2>&1 &
timeout 120 bash -c 'until curl -fsS -o /dev/null http://localhost:8790/; do sleep 1; done'
node scripts/visit-batch.mjs http://localhost:8790 "$VISIT_OUT"
