# A visit, on a stand only (it makes reels): on older iPhones, make a reel from the front page, watch it to its end, and press whoever stands there.
#   node scripts/visit.mjs scripts/visit-older-end.sh <an empty folder> --stand
tried=0
for box in 1.22.2 1.40.1 1.44.0; do
  mkdir -p "/tmp/iphone-$box" "$VISIT_OUT/$box"; cp scripts/visit-older-end.mjs "/tmp/iphone-$box/visit.mjs"; chmod -R 777 "/tmp/iphone-$box" "$VISIT_OUT/$box"
  docker pull --quiet "mcr.microsoft.com/playwright:v$box-focal" > /dev/null
  timeout 240 docker run --rm --ipc=host --network host -v "/tmp/iphone-$box:/work" -v "$VISIT_OUT/$box:/out" -w /work "mcr.microsoft.com/playwright:v$box-focal" \
    sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@$box > /dev/null 2>&1; node visit.mjs $VISIT_URL /out" || tried=1
done
exit $tried
