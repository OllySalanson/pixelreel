#!/bin/bash
npm ci --no-audit --no-fund > /dev/null
PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=0 PIXELREEL_REELS_PLAN_FREE=3/month PIXELREEL_PLANS='more: More, 40, £3, $4; lots: Lots, 100, £8, $10, own' node scripts/flow-stand.mjs 8792 > /tmp/stand.txt 2>&1 &
timeout 90 bash -c 'until curl -fsS -o /dev/null http://localhost:8792/plans; do sleep 1; done' || { tail -20 /tmp/stand.txt; exit 1; }
old() { mkdir -p "/tmp/old-$1" "$VISIT_OUT/old"; cp visits/prices.mjs "/tmp/old-$1/visit.mjs"; chmod -R 777 "/tmp/old-$1" "$VISIT_OUT/old"
  docker run --rm --ipc=host --network host -e TAG="ios-$2" -v "/tmp/old-$1:/work" -v "$VISIT_OUT/old:/out" -w /work "mcr.microsoft.com/playwright:v$1" sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@${1%-*} > /dev/null 2>&1; node visit.mjs http://localhost:8792 /out webkit phone,small" 2>&1 | grep -v "^Unable\|Pulling\|Digest\|Status\|complete" ; }
node visits/prices.mjs http://localhost:8792 "$VISIT_OUT" chromium phone,small,side & node visits/prices.mjs http://localhost:8792 "$VISIT_OUT" chromium laptop,window,still,stilllap & node visits/prices.mjs http://localhost:8792 "$VISIT_OUT" webkit phone & wait $(jobs -p | tail -n +2) || true
old 1.22.2-focal 15.4 || true; old 1.40.1-focal 17.4 || true
