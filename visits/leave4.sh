# Leave now, beside who to ring: pressed on the front page and over a reel
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0 PIXELREEL_FLOW_PACE=0.25 STRICT=0
(node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/a.log 2>&1 &)
for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:8791/ 2>/dev/null && break; sleep 1; done
git fetch -q --depth=1 origin main && git worktree add -q ../wasmain FETCH_HEAD && ln -s "$PWD/node_modules" ../wasmain/node_modules && (cd ../wasmain && node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/b.log 2>&1 &)
for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:8792/ 2>/dev/null && break; sleep 1; done
node visits/leave4.mjs "$VISIT_OUT"
xvfb-run -a node visits/leavehist.mjs
for way in leave shut; do echo "HISTORY $way"; find $RUNNER_TEMP/hist-$way -name History | head -1 | xargs -I{} python3 -c "import sqlite3,sys; [print(\"  \", *row) for row in sqlite3.connect(sys.argv[1]).execute(\"select url, title, visit_count from urls\")]" {}; done
