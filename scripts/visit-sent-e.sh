# Older iPhones once more: the live site again, and this branch's own with the one line in site/js/sendit.js changed
ask() { curl -fsS -X POST "http://localhost:8790/try" -H 'content-type: application/json' -H 'origin: http://localhost:8790' -H 'x-reel-place: GB' -d '{"notes":["Why is the sky blue?"]}'; }
MADE=$(ask); echo "NOTE made: $MADE"; REEL=/r/$(echo "$MADE" | grep -oE '"id":"[A-Za-z0-9_-]{22}' | cut -c7-); echo "NOTE the stand's reel: $REEL"; sleep 60
for v in 1.22.2 1.27.1; do for where in live mended; do
  O="$VISIT_OUT/$where-$v"; W="/tmp/$where-$v"; mkdir -p "$O" "$W"; cp scripts/visit-sent-d.mjs "$W/visit.mjs"; chmod -R 777 "$O" "$W"
  if [ $where = live ]; then U=https://pixelreel.pro; R=/r/G8a0ZQ94uCg6uGhiqAwxiw; else U=$VISIT_URL; R=$REEL; fi
  echo "NOTE == $where, tool $v"
  docker run --rm --ipc=host --network host -e REEL="$R" -v "$W:/work" -v "$O:/out" -w /work "mcr.microsoft.com/playwright:v$v-focal" sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@$v > /dev/null 2>&1; node visit.mjs $U /out" 2>&1 | grep NOTE || true
done; done
