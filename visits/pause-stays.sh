#!/bin/bash
npm ci --no-audit --no-fund > /dev/null
PIXELREEL_FLOW_READY=0 node scripts/flow-stand.mjs 8792 > /tmp/stand.txt 2>&1 &
timeout 90 bash -c 'until curl -fsS -o /dev/null http://localhost:8792/; do sleep 1; done' || { tail -20 /tmp/stand.txt; exit 1; }
timeout 400 node visits/pause-stays.mjs http://localhost:8792 "$VISIT_OUT" | tee "$VISIT_OUT/said.txt"
