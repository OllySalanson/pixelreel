# The prices on an iPhone that is not new: Safari's engine as it was in iOS 15.4, 17.4 and 18.0, with what no such iPhone had taken away (visit-older-iphones.sh)
set +e
export PIXELREEL_REELS_PLAN_FREE=3/month PIXELREEL_PLANS='small: Small, 40, £3, $4.99; big: Big, 100, £8, $9.99, own' PIXELREEL_FLOW_READY=0 PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1
[ -d node_modules ] || npm ci --no-audit --no-fund > /dev/null 2>&1
node scripts/flow-stand.mjs 8951 > "$RUNNER_TEMP/now.log" 2>&1 &
timeout 150 bash -c "until curl -fsS -o /dev/null http://localhost:8951/plans; do sleep 1; done" || tail -20 "$RUNNER_TEMP/now.log"
for box in 1.22.2-focal 1.40.1-focal 1.48.2-jammy; do
  d="/tmp/iphone-$box"; mkdir -p "$d/out"; cp scripts/visit-old-prices.mjs "$d/visit.mjs"; cp scripts/iphone-lacks.mjs scripts/once.mjs "$d/"; chmod -R 777 "$d"
  docker pull --quiet "mcr.microsoft.com/playwright:v$box" > /dev/null
  docker run --rm --ipc=host --network host -v "$d:/work" -w /work "mcr.microsoft.com/playwright:v$box" \
    sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@${box%-*} @mdn/browser-compat-data@8.1.14 > /dev/null 2>&1; node visit.mjs http://localhost:8951 /work/out"
  for f in "$d"/out/*.png; do cp "$f" "$VISIT_OUT/${box%%-*}-$(basename "$f")"; done
done
exit 0
