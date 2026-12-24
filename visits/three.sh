# The wait three ways, each a stand of its own: 8791 today's, 8792 the sky, 8793 the board
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0
git fetch -q --deepen=1; base=$(git rev-parse HEAD^)
for v in today board; do mkdir -p ../$v; cp -r . ../$v/; done
(cd ../today && git checkout -q $base -- site service scripts src)
(cd ../board && sed -i 's/^export function paintMaking(/function paintSky(/' site/js/making.js && cat visits/board.js >> site/js/making.js)
(cd ../today && node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/t.log 2>&1 &)
(node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/s.log 2>&1 &)
(cd ../board && node scripts/flow-stand.mjs 8793 > $RUNNER_TEMP/b.log 2>&1 &)
for p in 8791 8792 8793; do for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
node visits/three.mjs "$VISIT_OUT"
cat $RUNNER_TEMP/s.log | tail -5
