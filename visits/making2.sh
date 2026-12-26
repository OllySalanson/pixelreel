#!/bin/bash
npm ci --no-audit --no-fund > /dev/null
PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=0 PIXELREEL_REELS_WITHOUT_ACCOUNT=200/day PIXELREEL_REELS_PER_CONNECTION=2000/day PIXELREEL_REELS_PLAN_FREE=300/month PIXELREEL_PLANS='more: More, 400, £3, $4; lots: Lots, 1000, £8, $10, own' node scripts/flow-stand.mjs 8792 > /tmp/stand.txt 2>&1 &
timeout 90 bash -c 'until curl -fsS -o /dev/null http://localhost:8792/plans; do sleep 1; done' || { tail -20 /tmp/stand.txt; exit 1; }
timeout 900 node visits/making2.mjs http://localhost:8792 "$VISIT_OUT" || true
grep -iE "error|limit" /tmp/stand.txt | tail -5
exit 0
