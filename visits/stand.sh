# Two copies of the site: 8790 with the front door on and the pretend till, 8890 quick, for making many reels
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=${READY:-12}
PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_REELS_WITHOUT_ACCOUNT=50/day PIXELREEL_REELS_PLAN_FREE=${FREE:-60/month} node scripts/flow-stand.mjs 8790 > "$RUNNER_TEMP/door.log" 2>&1 &
PIXELREEL_FLOW_PACE=${QUICK:-0.02} node scripts/flow-stand.mjs 8890 > "$RUNNER_TEMP/quick.log" 2>&1 &
timeout 180 bash -c 'until curl -fsS -o /dev/null http://localhost:8790/ && curl -fsS -o /dev/null http://localhost:8890/; do sleep 1; done' || { cat "$RUNNER_TEMP/door.log" "$RUNNER_TEMP/quick.log"; exit 1; }
