#!/bin/bash
npm ci --no-audit --no-fund > /dev/null
PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_REELS_PLAN_FREE=3/month PIXELREEL_FLOW_READY=8 PIXELREEL_PLANS='more: More, 40, £3, $4; lots: Lots, 100, £8, $10, own' node scripts/flow-stand.mjs 8792 > /tmp/stand.txt 2>&1 &
timeout 90 bash -c 'until curl -fsS -o /dev/null http://localhost:8792/; do sleep 1; done' || { tail -20 /tmp/stand.txt; exit 1; }
node visits/way-out.mjs http://localhost:8792 $VISIT_OUT
