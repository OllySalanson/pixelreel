# My looks at the live site after a release that need no secret of mine, side by side (a try-out, never merged). Nothing is sent and nothing made.
npm ci > /dev/null 2>&1
export PW_FROM=..
mkdir -p "$VISIT_OUT"
for w in new-live child-live sixteen-live; do (timeout 300 node "scripts/walks/$w.mjs" - "$VISIT_OUT/$w" > "$VISIT_OUT/$w.txt" 2>&1; echo "exit $?" >> "$VISIT_OUT/$w.txt") & done; wait
for f in "$VISIT_OUT"/*.txt; do echo "== $f"; cut -c1-420 "$f"; done
