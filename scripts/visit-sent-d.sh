# The live site on the Safari of older iPhones: WebKit as it was in iOS 15.4 and 16.0, from the browser-testing tool's own older boxes
for v in 1.22.2 1.27.1 1.40.1; do
  mkdir -p "$VISIT_OUT/w$v" "/tmp/w$v"; cp scripts/visit-sent-d.mjs "/tmp/w$v/visit.mjs"; chmod -R 777 "$VISIT_OUT/w$v" "/tmp/w$v"
  docker run --rm --ipc=host --network host -v "/tmp/w$v:/work" -v "$VISIT_OUT/w$v:/out" -w /work "mcr.microsoft.com/playwright:v$v-focal" sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@$v > /dev/null 2>&1; node visit.mjs $VISIT_URL /out" 2>&1 | grep -vE '^Unable to find|Pull|Digest|Status|Waiting|Verifying|Download' || true
done
