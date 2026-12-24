# Two copies of the site: 8790 with the front door on and the pretend till, 8890 quick and without them, for making many reels
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=${READY:-12}
PIXELREEL_PLANS="small: Small, 100, £3, \$4; big: Big, 300, £8, \$10, own" PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_REELS_WITHOUT_ACCOUNT=${ANON:-60/day} PIXELREEL_REELS_PLAN_FREE=${FREE:-60/month} PIXELREEL_REELS_PER_CONNECTION=${CONN:-200} node scripts/flow-stand.mjs 8790 > "$RUNNER_TEMP/door.log" 2>&1 &
door=$!
PIXELREEL_FLOW_PACE=${QUICK:-0.02} node scripts/flow-stand.mjs 8890 > "$RUNNER_TEMP/quick.log" 2>&1 &
quick=$!
for i in $(seq 1 90); do
  kill -0 $door && kill -0 $quick || { grep -v 'ready\|writing\|checks' "$RUNNER_TEMP/door.log" "$RUNNER_TEMP/quick.log"; exit 1; }
  curl -fsS -o /dev/null http://localhost:8790/ 2>/dev/null && curl -fsS -o /dev/null http://localhost:8890/ 2>/dev/null && break
  sleep 1
done
