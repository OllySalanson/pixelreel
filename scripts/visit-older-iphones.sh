# A visit (scripts/visit.mjs) every deploy ends with: does the site work on an iPhone that is not new? WebKit, which is
# Safari's engine, as it was in iOS 15.4 (an iPhone 6s or 7 can go no further than 15) and in 17.4, each in Playwright's own
# box of that time. From 12 to 23 December 2026 one pattern Safari only learned in 16.4 kept every script from starting on
# anything older, and every test and every newer browser was content. The older box is 1.18.1: 1.19.2 and 1.22.2 call themselves
# 15.4 too, but were built after some of what came in iOS 16 went in, so they knew more than any phone on 15 does.
tried=0
for box in 1.18.1 1.40.1; do
  mkdir -p "/tmp/iphone-$box" "$VISIT_OUT/$box"; cp scripts/visit-older-iphones.mjs "/tmp/iphone-$box/visit.mjs"; chmod -R 777 "/tmp/iphone-$box" "$VISIT_OUT/$box"
  docker pull --quiet "mcr.microsoft.com/playwright:v$box-focal" > /dev/null
  docker run --rm --ipc=host --network host -v "/tmp/iphone-$box:/work" -v "$VISIT_OUT/$box:/out" -w /work "mcr.microsoft.com/playwright:v$box-focal" \
    sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@$box > /dev/null 2>&1; node visit.mjs $VISIT_URL /out" || tried=1
done
exit $tried
