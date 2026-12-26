#!/bin/bash
npm ci --no-audit --no-fund > /dev/null
PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=0 PIXELREEL_REELS_PLAN_FREE=3/month PIXELREEL_PLANS='more: More, 40, £3, $4; lots: Lots, 100, £8, $10, own' node scripts/flow-stand.mjs 8792 > /tmp/stand.txt 2>&1 &
timeout 90 bash -c 'until curl -fsS -o /dev/null http://localhost:8792/plans; do sleep 1; done' || { tail -20 /tmp/stand.txt; exit 1; }
timeout 420 node visits/prices-numbers.mjs http://localhost:8792 | tee "$VISIT_OUT/numbers.txt" || true
