# A visit (scripts/visit.mjs) of two stands side by side, both with their accounts and their pretend till switched on: this branch's own site, and the one it would follow.
npm ci --no-audit --no-fund > /dev/null
git fetch -q --depth 1 origin 1db14387eea447d82b4e414b44b3b444dc62fa1d && git worktree add -q --detach "$RUNNER_TEMP/before" FETCH_HEAD && ln -s "$PWD/node_modules" "$RUNNER_TEMP/before/node_modules"
export NEW_LOG="$RUNNER_TEMP/new.log" OLD_LOG="$RUNNER_TEMP/old.log"
export PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=8 PIXELREEL_FLOW_PACE=0.2 PIXELREEL_REELS_WITHOUT_ACCOUNT=9/day
NODE_OPTIONS= node scripts/flow-stand.mjs 8790 > "$NEW_LOG" 2>&1 &
(cd "$RUNNER_TEMP/before" && NODE_OPTIONS= exec node scripts/flow-stand.mjs 8890 > "$OLD_LOG" 2>&1) &
timeout 150 bash -c 'until curl -fsS -o /dev/null http://localhost:8790/ && curl -fsS -o /dev/null http://localhost:8890/; do sleep 1; done' || { tail -5 "$NEW_LOG" "$OLD_LOG"; exit 1; }
node scripts/visit-batch.mjs "$VISIT_OUT"
