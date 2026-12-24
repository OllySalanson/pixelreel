# The prices on a slow phone, as they are on main and as they are here: when the prices can be read, when the sofa is drawn, and what came to the phone. Then every state, looked at.
set +e
export PIXELREEL_REELS_PLAN_FREE=3/month PIXELREEL_PLANS='small: Small, 40, £3, $4.99; big: Big, 100, £8, $9.99, own' PIXELREEL_FLOW_READY=0 PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1
npm ci --no-audit --no-fund > /dev/null 2>&1
git fetch -q --depth=1 origin main && git worktree add -q ../was FETCH_HEAD && ln -s "$PWD/node_modules" ../was/node_modules
(cd ../was && node scripts/flow-stand.mjs 8901 > "$RUNNER_TEMP/was.log" 2>&1 &)
node scripts/flow-stand.mjs 8951 > "$RUNNER_TEMP/now.log" 2>&1 &
for p in 8901 8951; do timeout 150 bash -c "until curl -fsS -o /dev/null http://localhost:$p/plans; do sleep 1; done" || { tail -20 "$RUNNER_TEMP"/*.log; }; done
timeout 1300 node scripts/visit-prices.mjs "$VISIT_OUT"
