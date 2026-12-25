set -e
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0
(PIXELREEL_PLANS="small: Small, 100, £3, \$4; big: Big, 300, £8, \$10, own" PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_REELS_WITHOUT_ACCOUNT=1/month PIXELREEL_FLOW_PACE=0.5 node scripts/flow-stand.mjs 8790 > $RUNNER_TEMP/s.log 2>&1 &)
for i in $(seq 1 90); do curl -fsS -o /dev/null http://localhost:8790/ 2>/dev/null && break; sleep 1; done
node visits/sendthis.mjs "$VISIT_OUT"
