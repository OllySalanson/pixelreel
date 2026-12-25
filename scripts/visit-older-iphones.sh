# A visit (scripts/visit.mjs) every deploy ends with: does the site work on an iPhone that is not new? WebKit, which is
# Safari's engine, as it was in iOS 15.4 (an iPhone 6s or 7 can go no further than 15), in 17.4 and in 18.0, each in Playwright's
# own box of that time. From 12 to 23 December 2026 one pattern Safari only learned in 16.4 kept every script from starting on
# anything older, and every test and every newer browser was content. What each knows that no iPhone of its version did is taken
# away from it first (iphone-lacks.mjs), by the table named here.
table=@mdn/browser-compat-data@8.1.14
tried=0
for box in 1.22.2-focal 1.40.1-focal 1.48.2-jammy; do
  mkdir -p "/tmp/iphone-$box" "$VISIT_OUT/$box"; cp scripts/visit-older-iphones.mjs "/tmp/iphone-$box/visit.mjs"; cp scripts/iphone-lacks.mjs scripts/once.mjs scripts/left-out.mjs "/tmp/iphone-$box/"; chmod -R 777 "/tmp/iphone-$box" "$VISIT_OUT/$box"
  docker pull --quiet "mcr.microsoft.com/playwright:v$box" > /dev/null
  docker run --rm --ipc=host --network host -v "/tmp/iphone-$box:/work" -v "$VISIT_OUT/$box:/out" -w /work "mcr.microsoft.com/playwright:v$box" \
    sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@${box%-*} $table > /dev/null 2>&1; node visit.mjs $VISIT_URL /out" || tried=1
done
exit $tried
