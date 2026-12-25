# The live walk rehearsed on this branch's own site, its prices as live's (a try-out, never merged).
npm ci > /dev/null 2>&1; mkdir -p "$VISIT_OUT"; export PW_FROM=..
PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_REELS_WITHOUT_ACCOUNT=1/month PIXELREEL_REELS_PLAN_FREE=3/month PIXELREEL_PLANS='small: Small, 40, £3, $4.99; big: Big, 100, £8, $9.99, own' node scripts/flow-stand.mjs 8793 > /tmp/stand.log 2>&1 &
timeout 120 bash -c 'until curl -fsS -o /dev/null http://localhost:8793/; do sleep 1; done' || { cat /tmp/stand.log; exit 1; }
SITE=http://localhost:8793 timeout 200 node scripts/walks/new-live.mjs - "$VISIT_OUT/new-live" > "$VISIT_OUT/new-live.txt" 2>&1; echo "exit $?" >> "$VISIT_OUT/new-live.txt"; cat "$VISIT_OUT/new-live.txt" | cut -c1-400; node scripts/shrink.mjs "$VISIT_OUT" || true
