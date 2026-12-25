# Every page at a phone's width and a laptop's, on this branch's own site with its front door and till open (a try-out, never merged).
npm ci > /dev/null 2>&1
PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 node scripts/flow-stand.mjs 8792 > /tmp/stand.log 2>&1 &
timeout 120 bash -c 'until curl -fsS -o /dev/null http://localhost:8792/; do sleep 1; done' || { cat /tmp/stand.log; exit 1; }
PAGES=" examples how plans privacy terms bank app claude credits press yours watch/dracula-letter watch/blue-sky" node scripts/visit-release.mjs http://localhost:8792/ "$VISIT_OUT"

node scripts/shrink.mjs "$VISIT_OUT" || true
