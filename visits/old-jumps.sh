#!/bin/bash
npm ci --no-audit --no-fund > /dev/null
PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_REELS_PLAN_FREE=3/month PIXELREEL_FLOW_READY=8 PIXELREEL_PLANS='more: More, 40, £3, $4; lots: Lots, 100, £8, $10, own' node scripts/flow-stand.mjs 8792 > /tmp/stand.txt 2>&1 &
timeout 90 bash -c 'until curl -fsS -o /dev/null http://localhost:8792/; do sleep 1; done' || { tail -20 /tmp/stand.txt; exit 1; }
mkdir -p /tmp/old "$VISIT_OUT/old"; cp visits/old-main.mjs /tmp/old/visit.mjs; chmod -R 777 /tmp/old "$VISIT_OUT/old"
docker run --rm --ipc=host --network host -e TAG=ios-15.4 -v /tmp/old:/work -v "$VISIT_OUT/old:/out" -w /work mcr.microsoft.com/playwright:v1.22.2-focal sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@1.22.2 > /dev/null 2>&1; node visit.mjs http://localhost:8792 /out webkit" 2>&1 | grep "^ios" & node visits/old-main.mjs http://localhost:8792 "$VISIT_OUT" chromium & wait $(jobs -p | tail -n +2) || true
node visits/front-jumps.mjs http://localhost:8792
node visits/big-letters.mjs http://localhost:8792 "$VISIT_OUT"
